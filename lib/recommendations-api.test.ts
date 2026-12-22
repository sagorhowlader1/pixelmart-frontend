import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getApiJwtMock = vi.hoisted(() => vi.fn(async () => "test-jwt"));

vi.mock("./auth-client", () => ({
  getApiJwt: getApiJwtMock,
}));

import {
  friendlyRecommendationsError,
  getRecommendations,
  RecommendationsApiError,
} from "./recommendations-api";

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

describe("recommendations API", () => {
  it("posts the query with a bearer token and returns the recommendations", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          recommendations: [
            {
              product: {
                id: "507f1f77bcf86cd799439011",
                categoryId: "507f1f77bcf86cd799439014",
                name: "Pro Creator Bundle",
                slug: "pro-creator-bundle",
                shortDescription: "A compact description for creators.",
                thumbnail: { url: "https://example.com/thumb.png", alt: "Bundle cover" },
                regularPrice: 29,
                discountPrice: 19,
                tags: ["templates", "bundle"],
                fileType: "ZIP archive",
                createdAt: "2026-01-01T00:00:00.000Z",
              },
              explanation: "Great for modern portfolio projects.",
            },
          ],
        },
      }),
    );

    const result = await getRecommendations(API_BASE, "portfolio template");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/recommendations`);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ query: "portfolio template" }));
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-jwt");
    expect(init.cache).toBe("no-store");
    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]?.product.id).toBe("507f1f77bcf86cd799439011");
  });

  it("surfaces API errors with the existing error convention", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "VALIDATION_ERROR", message: "Query is required." } }, 400),
    );

    const error = await getRecommendations(API_BASE, "  ").catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(RecommendationsApiError);
    expect(error).toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    expect(friendlyRecommendationsError(error)).toBe("Please enter a valid search term.");
  });

  it("maps AI_RECOMMENDATION_RATE_LIMITED to a friendly message", () => {
    expect(
      friendlyRecommendationsError(
        new RecommendationsApiError(503, "AI_RECOMMENDATION_RATE_LIMITED", "busy"),
      ),
    ).toBe("The AI recommendation service is busy. Please wait a moment before trying again.");
  });

  it("maps AI_RECOMMENDATION_UNAVAILABLE to a friendly message", () => {
    expect(
      friendlyRecommendationsError(
        new RecommendationsApiError(503, "AI_RECOMMENDATION_UNAVAILABLE", "unavailable"),
      ),
    ).toBe("AI recommendations are temporarily unavailable. Please try again shortly.");
  });

  it("maps AI_RECOMMENDATION_TIMEOUT to a friendly message", () => {
    expect(
      friendlyRecommendationsError(
        new RecommendationsApiError(504, "AI_RECOMMENDATION_TIMEOUT", "timeout"),
      ),
    ).toBe("Your recommendation request took too long. Please try again.");
  });

  it("preserves existing friendly mappings", () => {
    expect(
      friendlyRecommendationsError(new RecommendationsApiError(401, "UNAUTHENTICATED", "expired")),
    ).toBe("Your session expired. Sign in again to see recommendations.");
    expect(
      friendlyRecommendationsError(
        new RecommendationsApiError(503, "AI_NOT_CONFIGURED", "missing key"),
      ),
    ).toBe("AI recommendations are not configured yet. Try again later.");
    expect(
      friendlyRecommendationsError(
        new RecommendationsApiError(502, "AI_RECOMMENDATION_FAILED", "failed"),
      ),
    ).toBe("The recommendation service is temporarily unavailable.");
  });

  it("falls back to the error message for unmapped codes", () => {
    expect(
      friendlyRecommendationsError(
        new RecommendationsApiError(418, "SOME_UNMAPPED_CODE", "teapot"),
      ),
    ).toBe("teapot");
  });

  it("falls back to a generic message for non-RecommendationsApiError values", () => {
    expect(friendlyRecommendationsError(new Error("unexpected"))).toBe(
      "We couldn't complete that recommendation request. Try again.",
    );
    expect(friendlyRecommendationsError(undefined)).toBe(
      "We couldn't complete that recommendation request. Try again.",
    );
  });
});
