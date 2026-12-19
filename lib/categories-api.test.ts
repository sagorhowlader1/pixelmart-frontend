import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CategoryView } from "@pixelmart/shared";

vi.mock("./auth-client", () => ({
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

import { getApiJwt } from "./auth-client";
import {
  CategoryApiError,
  friendlyCategoryError,
  listActiveCategories,
  listAdminCategories,
} from "./categories-api";

const API_BASE = "http://api.test";

const category: CategoryView = {
  id: "507f1f77bcf86cd799439013",
  name: "Templates",
  slug: "templates",
  description: "Reusable templates.",
  active: true,
  productCount: 2,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();
const getApiJwtMock = vi.mocked(getApiJwt);

beforeEach(() => {
  fetchMock.mockReset();
  getApiJwtMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("categories-api", () => {
  it("loads active categories from the public endpoint without an auth token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { categories: [category] } }));

    const result = await listActiveCategories(API_BASE);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/categories`);
    expect(init.method).toBeUndefined();
    expect(init.cache).toBe("no-store");
    expect(init.headers).toEqual({ Accept: "application/json" });
    expect(init.headers).not.toHaveProperty("Authorization");
    expect(getApiJwtMock).not.toHaveBeenCalled();
    expect(result.categories).toEqual([category]);
  });

  it("retries transient database-unavailable responses before failing", async () => {
    vi.useFakeTimers();
    try {
      fetchMock
        .mockResolvedValueOnce(
          jsonResponse(
            {
              success: false,
              error: { code: "DATABASE_UNAVAILABLE", message: "Database is unavailable." },
            },
            503,
          ),
        )
        .mockResolvedValueOnce(
          jsonResponse({ success: true, data: { categories: [category] } }),
        );

      const promise = listActiveCategories(API_BASE);
      await vi.runAllTimersAsync();

      await expect(promise).resolves.toEqual({ categories: [category] });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("retries transient network failures before loading categories", async () => {
    vi.useFakeTimers();
    try {
      fetchMock
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(
          jsonResponse({ success: true, data: { categories: [category] } }),
        );

      const promise = listActiveCategories(API_BASE);
      await vi.runAllTimersAsync();

      await expect(promise).resolves.toEqual({ categories: [category] });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops retrying after the transient-failure attempts are exhausted", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementation(async () =>
        jsonResponse(
          {
            success: false,
            error: { code: "DATABASE_UNAVAILABLE", message: "Database is unavailable." },
          },
          503,
        ),
      );

      const outcome = listActiveCategories(API_BASE).catch((error: unknown) => error);
      await vi.runAllTimersAsync();

      await expect(outcome).resolves.toMatchObject({
        status: 503,
        code: "DATABASE_UNAVAILABLE",
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps admin category requests authenticated", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ success: true, data: { categories: [{ ...category, active: false }] } }),
    );

    await listAdminCategories(API_BASE);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/admin/categories`);
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer test-jwt",
    });
    expect(getApiJwtMock).toHaveBeenCalledTimes(1);
  });

  it("throws a CategoryApiError with the API error details", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: { code: "CATEGORY_IN_USE", message: "Category is referenced by products." },
        },
        409,
      ),
    );

    const promise = listActiveCategories(API_BASE);
    await expect(promise).rejects.toBeInstanceOf(CategoryApiError);
    await expect(promise).rejects.toMatchObject({
      status: 409,
      code: "CATEGORY_IN_USE",
    });
    expect(friendlyCategoryError(new CategoryApiError(409, "CATEGORY_IN_USE", "x"))).toBe(
      "This category is referenced by products and cannot be deactivated.",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
