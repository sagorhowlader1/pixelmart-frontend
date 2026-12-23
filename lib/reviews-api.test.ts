import type {
  PublicProductSummary,
  RecentReviewListData,
  RecentReviewView,
} from "@pixelmart/shared";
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
  listRecentPublicReviews,
  removeAdminReview,
  updateReview,
  upsertSellerReviewReply,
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

  describe("recent public reviews", () => {
    const product: PublicProductSummary = {
      id: PRODUCT_ID,
      categoryId: "507f1f77bcf86cd799439030",
      name: "Pro Creator Bundle",
      slug: "pro-creator-bundle",
      shortDescription: "A creator bundle",
      thumbnail: { url: "https://example.com/thumb.png", alt: "Bundle thumbnail" },
      regularPrice: 49,
      discountPrice: 39,
      tags: ["bundle"],
      fileType: "ZIP",
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    const recentReview: RecentReviewView = {
      id: REVIEW_ID,
      productId: PRODUCT_ID,
      buyerName: "Ava Maker",
      productName: "Pro Creator Bundle",
      rating: 5,
      comment: "Excellent digital product.",
      status: "ACTIVE",
      createdAt: "2026-01-03T00:00:00.000Z",
      updatedAt: "2026-01-03T00:00:00.000Z",
      product,
    };

    it("requests the exact recent endpoint with the default limit and no JWT", async () => {
      const data: RecentReviewListData = { reviews: [], limit: 4 };
      fetchMock.mockResolvedValue(jsonResponse({ success: true, data }));

      const result = await listRecentPublicReviews(API_BASE);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`${API_BASE}/api/reviews/recent?limit=4`);
      expect(init.headers).toEqual({ Accept: "application/json" });
      expect(init.cache).toBe("no-store");
      expect(init).not.toHaveProperty("headers.Authorization");
      expect(getApiJwtMock).not.toHaveBeenCalled();
      expect(result).toEqual(data);
    });

    it("passes a custom limit through to the endpoint", async () => {
      fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { reviews: [], limit: 2 } }));

      const result = await listRecentPublicReviews(API_BASE, 2);

      expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/api/reviews/recent?limit=2`);
      expect(result.limit).toBe(2);
      expect(getApiJwtMock).not.toHaveBeenCalled();
    });

    it("returns the reviews and nested safe public product summary", async () => {
      const data: RecentReviewListData = { reviews: [recentReview], limit: 4 };
      fetchMock.mockResolvedValue(jsonResponse({ success: true, data }));

      const result = await listRecentPublicReviews(API_BASE);

      expect(result).toEqual(data);
      expect(result.reviews[0]?.product).toEqual(product);
      expect(result.reviews[0]?.product.thumbnail).toEqual({
        url: "https://example.com/thumb.png",
        alt: "Bundle thumbnail",
      });
      const serialized = JSON.stringify(result);
      expect(serialized).not.toContain("storageKey");
      expect(serialized).not.toContain("digitalFile");
      expect(serialized).not.toContain("sellerId");
      expect(serialized).not.toContain("buyerId");
    });

    it("surfaces API errors with the existing error convention", async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ error: { code: "VALIDATION_ERROR", message: "Invalid limit." } }, 400),
      );

      const error = await listRecentPublicReviews(API_BASE).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ReviewsApiError);
      expect(error).toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
      expect(friendlyReviewsError(error)).toBe("Check the review fields and try again.");
    });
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

  it("submits a seller reply via PUT and returns the updated review", async () => {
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
            sellerReply: {
              text: "Thanks for your purchase!",
              createdAt: "2026-01-05T00:00:00.000Z",
              updatedAt: "2026-01-05T00:00:00.000Z",
            },
            createdAt: "2026-01-03T00:00:00.000Z",
            updatedAt: "2026-01-05T00:00:00.000Z",
          },
        },
      }),
    );

    const result = await upsertSellerReviewReply(API_BASE, REVIEW_ID, {
      text: "Thanks for your purchase!",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/reviews/${REVIEW_ID}/reply`);
    expect(init.method).toBe("PUT");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-jwt");
    expect(init.body).toBe(JSON.stringify({ text: "Thanks for your purchase!" }));
    expect(result.review.sellerReply?.text).toBe("Thanks for your purchase!");
  });

  it("maps reply errors through friendlyReviewsError", () => {
    expect(friendlyReviewsError(new ReviewsApiError(403, "FORBIDDEN", "not owner"))).toBe(
      "You do not have permission to manage reviews.",
    );
    expect(
      friendlyReviewsError(new ReviewsApiError(409, "REVIEW_REPLY_CONFLICT", "conflict")),
    ).toBe("This reply could not be updated. Please try again.");
  });
});
