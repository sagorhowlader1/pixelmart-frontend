import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminProductSummary, AdminProductView } from "@pixelmart/shared";

vi.mock("./auth-client", () => ({
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

import {
  AdminProductApiError,
  approveAdminProduct,
  buildAdminProductListQuery,
  friendlyAdminProductError,
  getAdminProduct,
  listPendingAdminProducts,
  rejectAdminProduct,
} from "./admin-products-api";

const API_BASE = "http://api.test";

const summary: AdminProductSummary = {
  id: "507f1f77bcf86cd799439011",
  sellerId: "507f1f77bcf86cd799439012",
  seller: { id: "507f1f77bcf86cd799439012", name: "Ava Seller", email: "seller@example.com" },
  categoryId: "507f1f77bcf86cd799439013",
  category: { id: "507f1f77bcf86cd799439013", name: "Templates", slug: "templates", active: true },
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  thumbnail: {
    url: "https://example.com/thumb.png",
    storageKey: "imgbb/thumb",
    mimeType: "image/png",
    size: 1024,
  },
  regularPrice: 29,
  discountPrice: 19,
  status: "PENDING_REVIEW",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const detail: AdminProductView = {
  ...summary,
  shortDescription: "A compact description.",
  fullDescription: "A longer description of the bundle.",
  previewImages: [],
  digitalFile: { originalName: "bundle.zip", mimeType: "application/zip", size: 2048 },
  tags: ["templates"],
  fileType: "ZIP archive",
  fileSize: 2048,
  reviewedBy: null,
  reviewedAt: null,
};

const pagination = {
  page: 2,
  limit: 10,
  total: 12,
  totalPages: 2,
  hasNextPage: false,
  hasPreviousPage: true,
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

describe("admin products api", () => {
  it("lists pending products with pagination and auth headers", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ success: true, data: { products: [summary], pagination } }),
    );

    const result = await listPendingAdminProducts(API_BASE, { page: 2, limit: 10 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/admin/products?page=2&limit=10`);
    expect(init.method).toBeUndefined();
    expect(init.cache).toBe("no-store");
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer test-jwt",
    });
    expect(result).toEqual({ products: [summary], pagination });
  });

  it("builds list query strings", () => {
    expect(buildAdminProductListQuery()).toBe("");
    expect(buildAdminProductListQuery({ page: 1 })).toBe("?page=1");
    expect(buildAdminProductListQuery({ page: 2, limit: 5 })).toBe("?page=2&limit=5");
  });

  it("gets admin product details with an encoded product id", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { product: detail } }));

    const result = await getAdminProduct(API_BASE, "abc/123");

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`${API_BASE}/api/admin/products/abc%2F123`);
    expect(result.product).toEqual(detail);
  });

  it("approves a product with POST", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ success: true, data: { product: { ...detail, status: "PUBLISHED" } } }),
    );

    const result = await approveAdminProduct(API_BASE, detail.id);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/admin/products/${detail.id}/approve`);
    expect(init.method).toBe("POST");
    expect(init.body).toBeUndefined();
    expect(result.product.status).toBe("PUBLISHED");
  });

  it("rejects a product with a reason payload", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: { product: { ...detail, status: "REJECTED", rejectionReason: "Missing license." } },
      }),
    );

    const result = await rejectAdminProduct(API_BASE, detail.id, "Missing license.");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/admin/products/${detail.id}/reject`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ reason: "Missing license." });
    expect(result.product.status).toBe("REJECTED");
  });

  it("surfaces API error codes and friendly messages", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: { code: "PRODUCT_NOT_PENDING_REVIEW", message: "Not pending." },
        },
        409,
      ),
    );

    const error = await approveAdminProduct(API_BASE, detail.id).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AdminProductApiError);
    expect(error).toMatchObject({ status: 409, code: "PRODUCT_NOT_PENDING_REVIEW" });
    expect(friendlyAdminProductError(error)).toBe("Only products pending review can be moderated.");
  });

  it("maps forbidden and fallback errors to friendly text", () => {
    expect(
      friendlyAdminProductError(new AdminProductApiError(403, "FORBIDDEN", "No access.")),
    ).toBe("Only Admin accounts can moderate products.");
    expect(friendlyAdminProductError(new Error("boom"))).toBe(
      "We couldn't complete that request. Please try again.",
    );
  });
});
