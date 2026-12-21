import { API_ROUTES, type AdminProductSummary, type AdminProductView } from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";
import type { ProductPagination } from "./products-api";

export class AdminProductApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminProductApiError";
    this.status = status;
    this.code = code;
  }
}

export interface AdminProductListResult {
  products: AdminProductSummary[];
  pagination: ProductPagination;
}

export interface AdminProductListQuery {
  page?: number;
  limit?: number;
}

interface ApiResponse<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

async function request<TData>(
  apiBaseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<TData> {
  const token = await getApiJwt();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new AdminProductApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

function adminProductByIdRoute(template: string, id: string): string {
  return template.replace(":id", encodeURIComponent(id));
}

export function buildAdminProductListQuery(query: AdminProductListQuery = {}): string {
  const search = new URLSearchParams();

  if (query.page !== undefined) {
    search.set("page", String(query.page));
  }
  if (query.limit !== undefined) {
    search.set("limit", String(query.limit));
  }

  const value = search.toString();
  return value ? `?${value}` : "";
}

export function listPendingAdminProducts(
  apiBaseUrl: string,
  query: AdminProductListQuery = {},
): Promise<AdminProductListResult> {
  return request(
    apiBaseUrl,
    `${API_ROUTES.ADMIN_PRODUCTS.LIST}${buildAdminProductListQuery(query)}`,
  );
}

export function getAdminProduct(
  apiBaseUrl: string,
  id: string,
): Promise<{ product: AdminProductView }> {
  return request(apiBaseUrl, adminProductByIdRoute(API_ROUTES.ADMIN_PRODUCTS.BY_ID, id));
}

export function approveAdminProduct(
  apiBaseUrl: string,
  id: string,
): Promise<{ product: AdminProductView }> {
  return request(apiBaseUrl, adminProductByIdRoute(API_ROUTES.ADMIN_PRODUCTS.APPROVE, id), {
    method: "POST",
  });
}

export function rejectAdminProduct(
  apiBaseUrl: string,
  id: string,
  reason: string,
): Promise<{ product: AdminProductView }> {
  return request(apiBaseUrl, adminProductByIdRoute(API_ROUTES.ADMIN_PRODUCTS.REJECT, id), {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function friendlyAdminProductError(error: unknown): string {
  if (error instanceof AdminProductApiError) {
    const messages: Record<string, string> = {
      PRODUCT_NOT_FOUND: "That product could not be found.",
      PRODUCT_NOT_PENDING_REVIEW: "Only products pending review can be moderated.",
      PRODUCT_ARCHIVED: "Archived products cannot be reviewed.",
      INVALID_ID: "That product ID is invalid.",
      VALIDATION_ERROR: "Check the highlighted fields and try again.",
      UNAUTHENTICATED: "Your session expired. Sign in again to continue.",
      FORBIDDEN: "Only Admin accounts can moderate products.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      DATABASE_UNAVAILABLE: "The database is unavailable. Try again shortly.",
      REQUEST_FAILED: "The request could not be completed. Try again.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that request. Please try again.";
}
