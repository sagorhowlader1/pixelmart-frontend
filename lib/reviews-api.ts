import {
  API_ROUTES,
  RECENT_REVIEW_DEFAULT_LIMIT,
  type RecentReviewListData,
  type ReviewCreateInput,
  type ReviewModerationInput,
  type ReviewUpdateInput,
  type ReviewStatus,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export interface SellerReply {
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewApiRecord {
  id: string;
  productId: string;
  buyerName: string | null;
  productName: string | null;
  rating: number;
  comment: string;
  status: ReviewStatus;
  moderationReason?: string | null;
  moderatedAt?: string | null;
  sellerReply?: SellerReply | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewPageResult {
  reviews: ReviewApiRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  averageRating: number | null;
}

export interface ReviewSummary {
  averageRating: number | null;
  total: number;
}

export interface ReviewListQuery {
  page?: number;
  limit?: number;
  rating?: number;
  status?: ReviewStatus;
  productId?: string;
}

export class ReviewsApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ReviewsApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiResponse<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

async function publicRequest<TData>(apiBaseUrl: string, path: string): Promise<TData> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;
  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new ReviewsApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }
  return payload.data;
}

async function authenticatedRequest<TData>(
  apiBaseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<TData> {
  let token: string;
  try {
    token = await getApiJwt();
  } catch {
    throw new ReviewsApiError(
      401,
      "UNAUTHENTICATED",
      "Your session expired. Sign in again to continue.",
    );
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new ReviewsApiError(0, "API_UNREACHABLE", "The reviews API could not be reached.");
  }

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;
  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new ReviewsApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }
  return payload.data;
}

function queryString(query: ReviewListQuery = {}): string {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.rating !== undefined) params.set("rating", String(query.rating));
  if (query.status !== undefined) params.set("status", query.status);
  if (query.productId !== undefined) params.set("productId", query.productId);
  const value = params.toString();
  return value ? `?${value}` : "";
}

export function listPublicProductReviews(
  apiBaseUrl: string,
  productId: string,
  query: ReviewListQuery = {},
): Promise<ReviewPageResult> {
  return publicRequest(
    apiBaseUrl,
    `/api/reviews/products/${encodeURIComponent(productId)}${queryString(query)}`,
  );
}

export function getPublicReviewSummary(
  apiBaseUrl: string,
  productId: string,
): Promise<ReviewSummary> {
  return publicRequest(
    apiBaseUrl,
    `/api/reviews/products/${encodeURIComponent(productId)}/summary`,
  );
}

/** Public homepage feed of recent ACTIVE reviews on PUBLISHED products. No JWT is sent. */
export function listRecentPublicReviews(
  apiBaseUrl: string,
  limit: number = RECENT_REVIEW_DEFAULT_LIMIT,
): Promise<RecentReviewListData> {
  return publicRequest<RecentReviewListData>(
    apiBaseUrl,
    `${API_ROUTES.REVIEWS.RECENT}${queryString({ limit })}`,
  );
}

export function createReview(
  apiBaseUrl: string,
  data: ReviewCreateInput,
): Promise<{ review: ReviewApiRecord }> {
  return authenticatedRequest(apiBaseUrl, "/api/reviews", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateReview(
  apiBaseUrl: string,
  reviewId: string,
  data: ReviewUpdateInput,
): Promise<{ review: ReviewApiRecord }> {
  return authenticatedRequest(apiBaseUrl, `/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteReview(apiBaseUrl: string, reviewId: string): Promise<{ deleted: true }> {
  return authenticatedRequest(apiBaseUrl, `/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: "DELETE",
  });
}

export function listBuyerReviews(
  apiBaseUrl: string,
  query: ReviewListQuery = {},
): Promise<ReviewPageResult> {
  return authenticatedRequest(apiBaseUrl, `/api/reviews/buyer/me${queryString(query)}`);
}

export function listSellerReviews(
  apiBaseUrl: string,
  query: ReviewListQuery = {},
): Promise<ReviewPageResult> {
  return authenticatedRequest(apiBaseUrl, `/api/reviews/seller/me${queryString(query)}`);
}

export function listAdminReviews(
  apiBaseUrl: string,
  query: ReviewListQuery = {},
): Promise<ReviewPageResult> {
  return authenticatedRequest(apiBaseUrl, `/api/reviews/admin${queryString(query)}`);
}

export function removeAdminReview(
  apiBaseUrl: string,
  reviewId: string,
  data: ReviewModerationInput,
): Promise<{ review: ReviewApiRecord }> {
  return authenticatedRequest(
    apiBaseUrl,
    `/api/reviews/admin/${encodeURIComponent(reviewId)}/remove`,
    { method: "PATCH", body: JSON.stringify(data) },
  );
}

export function upsertSellerReviewReply(
  apiBaseUrl: string,
  reviewId: string,
  data: { text: string },
): Promise<{ review: ReviewApiRecord }> {
  return authenticatedRequest(apiBaseUrl, `/api/reviews/${encodeURIComponent(reviewId)}/reply`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function friendlyReviewsError(error: unknown): string {
  if (error instanceof ReviewsApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to continue.",
      FORBIDDEN: "You do not have permission to manage reviews.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      PURCHASE_NOT_VERIFIED: "Only verified purchasers can review this product.",
      REVIEW_ALREADY_EXISTS: "You have already reviewed this product.",
      SELLER_CANNOT_REVIEW_OWN_PRODUCT: "Sellers cannot review their own products.",
      REVIEW_NOT_FOUND: "That review could not be found.",
      REVIEW_REMOVED: "Removed reviews cannot be changed.",
      REVIEW_ALREADY_REMOVED: "This review is already removed.",
      REVIEW_REPLY_CONFLICT: "This reply could not be updated. Please try again.",
      PRODUCT_NOT_FOUND: "That product could not be found.",
      INVALID_ID: "That review or product ID is invalid.",
      VALIDATION_ERROR: "Check the review fields and try again.",
      API_UNREACHABLE: "The reviews API could not be reached.",
      REQUEST_FAILED: "The request could not be completed.",
    };
    return messages[error.code] ?? error.message;
  }
  return "We couldn't complete that review request. Try again.";
}
