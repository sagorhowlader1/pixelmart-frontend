import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ProductCreateInput, ProductView } from "@pixelmart/shared";

vi.mock("./auth-client", () => ({
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

import {
  archiveProduct,
  buildProductListQuery,
  createProduct,
  friendlyProductError,
  getMyProduct,
  listMyProducts,
  ProductApiError,
  updateProduct,
} from "./products-api";

const API_BASE = "http://api.test";

const sampleProduct: ProductView = {
  id: "507f1f77bcf86cd799439011",
  sellerId: "507f1f77bcf86cd799439012",
  categoryId: "507f1f77bcf86cd799439013",
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  thumbnail: {
    url: "https://example.com/thumb.png",
    storageKey: "public-thumb",
    mimeType: "image/png",
    size: 1024,
  },
  previewImages: [],
  digitalFile: {
    originalName: "bundle.zip",
    mimeType: "application/zip",
    size: 2048,
  },
  regularPrice: 29,
  discountPrice: 19,
  tags: ["templates"],
  fileType: "ZIP archive",
  fileSize: 2048,
  status: "PENDING_REVIEW",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const pagination = {
  page: 2,
  limit: 10,
  total: 12,
  totalPages: 2,
  hasNextPage: false,
  hasPreviousPage: true,
};

const createPayload: ProductCreateInput = {
  name: "Pro Creator Bundle",
  categoryId: "507f1f77bcf86cd799439013",
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  thumbnail: {
    url: "https://example.com/thumb.png",
    storageKey: "public-thumb",
    mimeType: "image/png",
    size: 1024,
  },
  previewImages: [],
  digitalFile: {
    storageKey: "private/products/bundle.zip",
    originalName: "bundle.zip",
    mimeType: "application/zip",
    size: 2048,
  },
  regularPrice: 29,
  discountPrice: 19,
  tags: ["templates"],
  fileType: "ZIP archive",
  fileSize: 2048,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("products-api request construction", () => {
  it("lists seller products with pagination and status filters", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: { products: [sampleProduct], pagination },
      }),
    );

    const result = await listMyProducts(API_BASE, {
      page: 2,
      limit: 10,
      status: "PENDING_REVIEW",
      sort: "oldest",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      `${API_BASE}/api/products/mine?page=2&limit=10&status=PENDING_REVIEW&sort=oldest`,
    );
    expect(init.method).toBeUndefined();
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer test-jwt",
    });
    expect(result).toEqual({ products: [sampleProduct], pagination });
  });

  it("builds an empty query string when no filters are provided", () => {
    expect(buildProductListQuery()).toBe("");
    expect(buildProductListQuery({ status: "PUBLISHED" })).toBe("?status=PUBLISHED");
  });

  it("gets a single seller-owned product", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { product: sampleProduct } }));

    const result = await getMyProduct(API_BASE, "abc/123");

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`${API_BASE}/api/products/mine/abc%2F123`);
    expect(result.product).toEqual(sampleProduct);
  });

  it("creates a product with POST and JSON payload", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ success: true, data: { product: sampleProduct } }, 201),
    );

    const result = await createProduct(API_BASE, createPayload);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/products`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual(createPayload);
    expect(JSON.parse(String(init.body))).not.toHaveProperty("sellerId");
    expect(JSON.parse(String(init.body))).not.toHaveProperty("status");
    expect(result.product).toEqual(sampleProduct);
  });

  it("updates a product with PATCH and only the supplied fields", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { product: sampleProduct } }));

    await updateProduct(API_BASE, "507f1f77bcf86cd799439011", {
      name: "Updated bundle",
      discountPrice: null,
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/products/mine/507f1f77bcf86cd799439011`);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({
      name: "Updated bundle",
      discountPrice: null,
    });
  });

  it("archives a product with DELETE", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { product: sampleProduct } }));

    await archiveProduct(API_BASE, "507f1f77bcf86cd799439011");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/products/mine/507f1f77bcf86cd799439011`);
    expect(init.method).toBe("DELETE");
    expect(init.body).toBeUndefined();
  });
});

describe("products-api error handling", () => {
  it("throws a ProductApiError with the API code and message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: { code: "PRODUCT_ARCHIVED", message: "Archived products cannot be modified." },
        },
        409,
      ),
    );

    const promise = updateProduct(API_BASE, "507f1f77bcf86cd799439011", { name: "Nope" });
    await expect(promise).rejects.toMatchObject({
      name: "ProductApiError",
      status: 409,
      code: "PRODUCT_ARCHIVED",
      message: "Archived products cannot be modified.",
    });
  });

  it("surfaces failed creation and update responses", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid product." } },
        400,
      ),
    );
    await expect(createProduct(API_BASE, createPayload)).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { success: false, error: { code: "PRODUCT_NOT_FOUND", message: "Product not found." } },
        404,
      ),
    );
    await expect(
      updateProduct(API_BASE, "507f1f77bcf86cd799439011", { name: "Updated" }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PRODUCT_NOT_FOUND",
    });
  });

  it("falls back to REQUEST_FAILED when the response has no JSON error payload", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 500 }));

    const promise = listMyProducts(API_BASE);
    await expect(promise).rejects.toMatchObject({
      name: "ProductApiError",
      status: 500,
      code: "REQUEST_FAILED",
    });
  });

  it("maps friendly errors for product API codes", () => {
    expect(friendlyProductError(new ProductApiError(403, "FORBIDDEN", "Nope"))).toBe(
      "Only Seller accounts can manage products.",
    );
    expect(friendlyProductError(new ProductApiError(404, "PRODUCT_NOT_FOUND", "Nope"))).toBe(
      "That product could not be found.",
    );
    expect(friendlyProductError(new Error("network"))).toBe(
      "We couldn't complete that request. Please try again.",
    );
  });
});
