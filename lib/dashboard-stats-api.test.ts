import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getApiJwtMock = vi.hoisted(() => vi.fn(async () => "test-jwt"));

vi.mock("./auth-client", () => ({
  getApiJwt: getApiJwtMock,
}));

import {
  DashboardStatsApiError,
  friendlyDashboardStatsError,
  getAdminStats,
  getBuyerStats,
  getSellerStats,
} from "./dashboard-stats-api";

const fetchMock = vi.fn();
const API_BASE = "http://api.test";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  getApiJwtMock.mockReset();
  getApiJwtMock.mockResolvedValue("test-jwt");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("dashboard stats API", () => {
  it("fetches admin stats with a bearer token and returns the payload", async () => {
    const data = {
      totalUsers: 10,
      totalSellers: 3,
      pendingSellerApplications: 5,
      productsByStatus: [{ status: "PUBLISHED", count: 4 }],
      ordersByStatus: [{ status: "COMPLETED", count: 8 }],
      totalRevenue: 12500,
      reviewStats: { totalActive: 6, totalRemoved: 1, averageRating: 4.5 },
    };
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data }));

    const result = await getAdminStats(API_BASE);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/admin/dashboard/stats`);
    expect(init.method).toBe("GET");
    expect(init.cache).toBe("no-store");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-jwt");
    expect(result).toEqual(data);
  });

  it("fetches seller stats", async () => {
    const data = {
      totalProducts: 4,
      publishedProducts: 1,
      pendingProducts: 1,
      rejectedProducts: 1,
      archivedProducts: 1,
      totalOrders: 3,
      completedOrders: 2,
      salesRevenue: 5000,
      reviewStats: { totalActive: 3, totalRemoved: 0, averageRating: 4.0 },
    };
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data }));

    const result = await getSellerStats(API_BASE);

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/api/dashboard/seller/stats`);
    expect(result).toEqual(data);
  });

  it("fetches buyer stats", async () => {
    const data = {
      totalOrders: 8,
      completedOrders: 5,
      pendingOrders: 2,
      cancelledOrders: 1,
      totalReviews: 4,
    };
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data }));

    const result = await getBuyerStats(API_BASE);

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/api/dashboard/buyer/stats`);
    expect(result).toEqual(data);
  });

  it("preserves 401 and code when the session is missing", async () => {
    getApiJwtMock.mockRejectedValueOnce(new Error("no token"));

    const error = await getAdminStats(API_BASE).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(DashboardStatsApiError);
    expect(error).toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
  });

  it("preserves 403 and code for a cross-role denial", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "FORBIDDEN", message: "admin only" } }, 403),
    );

    const error = await getAdminStats(API_BASE).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(DashboardStatsApiError);
    expect(error).toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("preserves server error status and code", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "DATABASE_UNAVAILABLE", message: "db down" } }, 503),
    );

    const error = await getSellerStats(API_BASE).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(DashboardStatsApiError);
    expect(error).toMatchObject({ status: 503, code: "DATABASE_UNAVAILABLE" });
  });

  it("rethrows the abort error instead of reporting API_UNREACHABLE when aborted", async () => {
    const controller = new AbortController();

    fetchMock.mockImplementation((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal;
        const rejectWithAbort = () =>
          reject(new DOMException("The operation was aborted.", "AbortError"));
        if (signal?.aborted) {
          rejectWithAbort();
          return;
        }
        signal?.addEventListener("abort", rejectWithAbort);
      });
    });

    const promise = getBuyerStats(API_BASE, { signal: controller.signal });

    // Abort after the request is in flight.
    controller.abort();

    const error = await promise.catch((caught: unknown) => caught);

    expect(error).not.toBeInstanceOf(DashboardStatsApiError);
    expect((error as { name?: string })?.name).toBe("AbortError");
    expect((error as { code?: string })?.code).not.toBe("API_UNREACHABLE");
  });

  it("maps API errors to friendly messages", () => {
    expect(
      friendlyDashboardStatsError(new DashboardStatsApiError(401, "UNAUTHENTICATED", "expired")),
    ).toBe("Your session expired. Sign in again to view dashboard statistics.");
    expect(friendlyDashboardStatsError(new DashboardStatsApiError(403, "FORBIDDEN", "no"))).toBe(
      "You do not have permission to view these dashboard statistics.",
    );
    expect(
      friendlyDashboardStatsError(new DashboardStatsApiError(503, "DATABASE_UNAVAILABLE", "db")),
    ).toBe("Dashboard statistics are temporarily unavailable. Try again shortly.");
  });

  it("falls back to the error message for unmapped codes", () => {
    expect(
      friendlyDashboardStatsError(new DashboardStatsApiError(418, "SOME_CODE", "teapot")),
    ).toBe("teapot");
  });

  it("falls back to a generic message for non-API errors", () => {
    expect(friendlyDashboardStatsError(new Error("boom"))).toBe(
      "We couldn't load that dashboard statistic. Try again.",
    );
    expect(friendlyDashboardStatsError(undefined)).toBe(
      "We couldn't load that dashboard statistic. Try again.",
    );
  });
});
