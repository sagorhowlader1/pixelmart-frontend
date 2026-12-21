import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getApiJwtMock = vi.hoisted(() => vi.fn(async () => "test-jwt"));

vi.mock("./auth-client", () => ({
  getApiJwt: getApiJwtMock,
}));

import {
  createReview,
  deleteReview,
  listAdminReviews,
  listBuyerReviews,
  listPublicProductReviews,
  removeAdminReview,
  updateReview,
  ReviewsApiError,
  friendlyReviewsError,
} from "./reviews-api";

const fetchMock = vi.fn();
const API_BASE = "http://api.test";
const PRODUCT_ID = "507f1f77bcf86cd799439020";
const REVIEW_ID = "507f1f77bcf86cd799439099";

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

describe("reviews API", () => {
  it("lists public active product reviews without a JWT", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: { reviews: [], total: 0, page: 1, limit: 12, totalPages: 0, averageRating: null },
      }),
    );

    await listPublicProductReviews(API_BASE, PRODUCT_ID, { page: 1, limit: 12 });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/reviews/products/${PRODUCT_ID}?page=1&limit=12`);
    expect(init).not.toHaveProperty("headers.Authorization");
    expect(getApiJwtMock).not.toHaveBeenCalled();
  });

  it("creates a Buyer review with only review content and Bearer authentication", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          review: {
            id: REVIEW_ID,
            productId: PRODUCT_ID,
            buyerName: "Ava Maker",
            productName: "Pro Creator Bundle",
            rating: 5,
            comment: "Excellent digital product.",
            status: "ACTIVE",
            createdAt: "2026-01-03T00:00:00.000Z",
            updatedAt: "2026-01-03T00:00:00.000Z",
          },
        },
      }),
    );

    await createReview(API_BASE, {
      productId: PRODUCT_ID,
      rating: 5,
      comment: "Excellent digital product.",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/reviews`);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(
      JSON.stringify({
        productId: PRODUCT_ID,
        rating: 5,
        comment: "Excellent digital product.",
      }),
    );
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-jwt");
  });

  it("lists Buyer and Admin reviews with role-specific endpoints", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { reviews: [], total: 0, page: 1, limit: 12, totalPages: 0, averageRating: null },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { reviews: [], total: 0, page: 1, limit: 12, totalPages: 0, averageRating: null },
        }),
      );

    await listBuyerReviews(API_BASE, { page: 1, limit: 12 });
    await listAdminReviews(API_BASE, { page: 1, limit: 12, status: "REMOVED" });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/api/reviews/buyer/me?page=1&limit=12`);
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      `${API_BASE}/api/reviews/admin?page=1&limit=12&status=REMOVED`,
    );
  });

  it("accepts string and null buyerName/productName response fixtures", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          reviews: [
            {
              id: REVIEW_ID,
              productId: PRODUCT_ID,
              buyerName: "Ava Maker",
              productName: "Pro Creator Bundle",
              rating: 5,
              comment: "Named review",
              status: "ACTIVE",
              createdAt: "2026-01-03T00:00:00.000Z",
              updatedAt: "2026-01-03T00:00:00.000Z",
            },
            {
              id: "507f1f77bcf86cd799439098",
              productId: "507f1f77bcf86cd799439022",
              buyerName: null,
              productName: null,
              rating: 4,
              comment: "Fallback review",
              status: "ACTIVE",
              createdAt: "2026-01-03T00:00:00.000Z",
              updatedAt: "2026-01-03T00:00:00.000Z",
            },
          ],
          total: 2,
          page: 1,
          limit: 12,
          totalPages: 1,
          averageRating: 4.5,
        },
      }),
    );

    const result = await listBuyerReviews(API_BASE);

    expect(result.reviews[0]?.buyerName).toBe("Ava Maker");
    expect(result.reviews[0]?.productName).toBe("Pro Creator Bundle");
    expect(result.reviews[1]?.buyerName).toBeNull();
    expect(result.reviews[1]?.productName).toBeNull();
  });

  it("updates a review and accepts hydrated singular names", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          review: {
            id: REVIEW_ID,
            productId: PRODUCT_ID,
            buyerName: "Ava Maker",
            productName: "Pro Creator Bundle",
            rating: 4,
            comment: "Updated review",
            status: "ACTIVE",
            createdAt: "2026-01-03T00:00:00.000Z",
            updatedAt: "2026-01-04T00:00:00.000Z",
          },
        },
      }),
    );

    const result = await updateReview(API_BASE, REVIEW_ID, {
      rating: 4,
      comment: "Updated review",
    });

    expect(result.review.buyerName).toBe("Ava Maker");
    expect(result.review.productName).toBe("Pro Creator Bundle");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/api/reviews/${REVIEW_ID}`);
  });

  it("removes an Admin review with a moderation reason", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          review: {
            id: REVIEW_ID,
            productId: PRODUCT_ID,
            rating: 5,
            comment: "Test",
            status: "REMOVED",
            moderationReason: "Prohibited content.",
            createdAt: "2026-01-03T00:00:00.000Z",
            updatedAt: "2026-01-03T00:00:00.000Z",
          },
        },
      }),
    );

    await removeAdminReview(API_BASE, REVIEW_ID, {
      reason: "Prohibited content.",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/reviews/admin/${REVIEW_ID}/remove`);
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ reason: "Prohibited content." }));
  });

  it("maps review API errors to friendly messages", async () => {
    expect(
      friendlyReviewsError(
        new ReviewsApiError(409, "PURCHASE_NOT_VERIFIED", "Purchase not verified."),
      ),
    ).toBe("Only verified purchasers can review this product.");
  });

  it("deletes an owned review by review ID", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { deleted: true } }));

    await deleteReview(API_BASE, REVIEW_ID);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/reviews/${REVIEW_ID}`);
    expect(init.method).toBe("DELETE");
  });
});
