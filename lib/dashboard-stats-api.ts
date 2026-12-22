import { API_ROUTES, type AdminStats, type BuyerStats, type SellerStats } from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class DashboardStatsApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "DashboardStatsApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiSuccessPayload<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

async function authenticatedRequest<TData>(
  apiBaseUrl: string,
  path: string,
  options: { signal?: AbortSignal } = {},
): Promise<TData> {
  let token: string;
  try {
    token = await getApiJwt();
  } catch {
    throw new DashboardStatsApiError(
      401,
      "UNAUTHENTICATED",
      "Your session expired. Sign in again to continue.",
    );
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal: options.signal,
    });
  } catch (caughtError) {
    if (options.signal?.aborted) {
      throw caughtError instanceof Error ? caughtError : new DOMException("Aborted", "AbortError");
    }
    throw new DashboardStatsApiError(
      0,
      "API_UNREACHABLE",
      "The dashboard statistics API could not be reached. Check that the API is running and accessible from this web origin.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    ApiSuccessPayload<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new DashboardStatsApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

export function getAdminStats(
  apiBaseUrl: string,
  options: { signal?: AbortSignal } = {},
): Promise<AdminStats> {
  return authenticatedRequest(apiBaseUrl, API_ROUTES.DASHBOARD.ADMIN_STATS, options);
}

export function getSellerStats(
  apiBaseUrl: string,
  options: { signal?: AbortSignal } = {},
): Promise<SellerStats> {
  return authenticatedRequest(apiBaseUrl, API_ROUTES.DASHBOARD.SELLER_STATS, options);
}

export function getBuyerStats(
  apiBaseUrl: string,
  options: { signal?: AbortSignal } = {},
): Promise<BuyerStats> {
  return authenticatedRequest(apiBaseUrl, API_ROUTES.DASHBOARD.BUYER_STATS, options);
}

export function friendlyDashboardStatsError(error: unknown): string {
  if (error instanceof DashboardStatsApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to view dashboard statistics.",
      FORBIDDEN: "You do not have permission to view these dashboard statistics.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      API_UNREACHABLE:
        "The dashboard statistics API could not be reached. Check that the API is running and accessible from this web origin.",
      REQUEST_FAILED: "The request could not be completed.",
      DATABASE_UNAVAILABLE: "Dashboard statistics are temporarily unavailable. Try again shortly.",
    };
    return messages[error.code] ?? error.message;
  }

  return "We couldn't load that dashboard statistic. Try again.";
}
