import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CatalogApiError,
  buildCatalogQuery,
  friendlyCatalogError,
  listPublicProducts,
} from "./catalog-api";

const API_BASE = "http://api.test";
const CATEGORY_ID = "507f1f77bcf86cd799439014";

const result = {
  products: [
    {
      id: "507f1f77bcf86cd799439011",
      categoryId: CATEGORY_ID,
      name: "Pro Creator Bundle",
      slug: "pro-creator-bundle",
      shortDescription: "A compact description.",
      thumbnail: { url: "https://example.com/thumb.png" },
      regularPrice: 29,
      discountPrice: 19,
      tags: ["templates"],
      fileType: "ZIP archive",
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  limit: 12,
  totalPages: 1,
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

describe("catalog-api request construction", () => {
  it("builds public catalog query strings and omits blank values", () => {
    expect(buildCatalogQuery()).toBe("");
    expect(buildCatalogQuery({ search: "   ", categoryId: "" })).toBe("");
    expect(buildCatalogQuery({ search: "  creator bundle  " })).toBe("?search=creator+bundle");
    expect(
      buildCatalogQuery({
        search: "bundle",
        categoryId: CATEGORY_ID,
        minPrice: 10,
        maxPrice: 50,
        sort: "price-desc",
        page: 2,
        limit: 12,
      }),
    ).toBe(
      `?search=bundle&categoryId=${CATEGORY_ID}&minPrice=10&maxPrice=50&sort=price-desc&page=2&limit=12`,
    );
  });

  it("lists public products without an auth header and returns the result", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: result }));

    const response = await listPublicProducts(API_BASE, {
      search: "bundle",
      categoryId: CATEGORY_ID,
      minPrice: 10,
      maxPrice: 50,
      sort: "price-asc",
      page: 2,
      limit: 12,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      `${API_BASE}/api/products?search=bundle&categoryId=${CATEGORY_ID}&minPrice=10&maxPrice=50&sort=price-asc&page=2&limit=12`,
    );
    expect(init.cache).toBe("no-store");
    expect(init.headers).toEqual({ Accept: "application/json" });
    expect(response).toEqual(result);
  });
});

describe("catalog-api error handling", () => {
  it("throws a CatalogApiError with the API code and message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Request validation failed" },
        },
        400,
      ),
    );

    await expect(listPublicProducts(API_BASE, { page: 0 })).rejects.toMatchObject({
      name: "CatalogApiError",
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Request validation failed",
    });
  });

  it("falls back to REQUEST_FAILED when the response has no JSON error payload", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 500 }));

    await expect(listPublicProducts(API_BASE)).rejects.toMatchObject({
      name: "CatalogApiError",
      status: 500,
      code: "REQUEST_FAILED",
    });
  });

  it("maps friendly catalog errors and network failures", () => {
    expect(
      friendlyCatalogError(
        new CatalogApiError(400, "VALIDATION_ERROR", "Request validation failed"),
      ),
    ).toBe("Some catalog filters are invalid. Adjust them and try again.");
    expect(friendlyCatalogError(new CatalogApiError(404, "CUSTOM", "Custom catalog message"))).toBe(
      "Custom catalog message",
    );
    expect(friendlyCatalogError(new TypeError("network"))).toBe(
      "We couldn't reach the catalog. Check your connection and try again.",
    );
  });
});
