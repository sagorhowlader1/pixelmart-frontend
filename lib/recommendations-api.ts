import { API_ROUTES, type PublicProductSummary } from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export interface RecommendationItem {
  product: PublicProductSummary;
  explanation: string;
}

export interface RecommendationsResult {
  recommendations: RecommendationItem[];
}

export class RecommendationsApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "RecommendationsApiError";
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

async function authenticatedRequest<TData>(
  apiBaseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<TData> {
  let token: string;
  try {
    token = await getApiJwt();
  } catch {
    throw new RecommendationsApiError(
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
    throw new RecommendationsApiError(
      0,
      "API_UNREACHABLE",
      "The recommendations API could not be reached. Check that the API is running and accessible from this web origin.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new RecommendationsApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

export function getRecommendations(
  apiBaseUrl: string,
  query: string,
): Promise<RecommendationsResult> {
  return authenticatedRequest(apiBaseUrl, API_ROUTES.AI.RECOMMENDATIONS, {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

export function friendlyRecommendationsError(error: unknown): string {
  if (error instanceof RecommendationsApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to see recommendations.",
      FORBIDDEN: "You do not have permission to use recommendations.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      VALIDATION_ERROR: "Please enter a valid search term.",
      API_UNREACHABLE:
        "The recommendations API could not be reached. Check that the API is running and accessible from this web origin.",
      REQUEST_FAILED: "The request could not be completed.",
      DATABASE_UNAVAILABLE: "Recommendations are temporarily unavailable. Try again shortly.",
      AI_NOT_CONFIGURED: "AI recommendations are not configured yet. Try again later.",
      AI_RECOMMENDATION_FAILED: "The recommendation service is temporarily unavailable.",
      AI_RECOMMENDATION_RATE_LIMITED:
        "The AI recommendation service is busy. Please wait a moment before trying again.",
      AI_RECOMMENDATION_UNAVAILABLE:
        "AI recommendations are temporarily unavailable. Please try again shortly.",
      AI_RECOMMENDATION_TIMEOUT: "Your recommendation request took too long. Please try again.",
    };
    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that recommendation request. Try again.";
}
