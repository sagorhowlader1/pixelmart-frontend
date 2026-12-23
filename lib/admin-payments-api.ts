import {
  API_ROUTES,
  type AdminPaymentDetail,
  type AdminPaymentListQuery,
  type AdminPaymentListResult,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class AdminPaymentsApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminPaymentsApiError";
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
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessPayload<TData>
    | ApiFailure
    | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new AdminPaymentsApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

function buildAdminPaymentQuery(query: AdminPaymentListQuery): string {
  const params = new URLSearchParams();
  if (query.search) {
    params.set("search", query.search);
  }
  if (query.status) {
    params.set("status", query.status);
  }
  params.set("page", String(query.page));
  params.set("limit", String(query.limit));
  const suffix = params.toString();
  return suffix ? `?${suffix}` : "";
}

export function listAdminPayments(
  apiBaseUrl: string,
  query: AdminPaymentListQuery,
): Promise<AdminPaymentListResult> {
  return request<AdminPaymentListResult>(
    apiBaseUrl,
    `${API_ROUTES.ADMIN_PAYMENTS.LIST}${buildAdminPaymentQuery(query)}`,
  );
}

export function getAdminPayment(
  apiBaseUrl: string,
  paymentId: string,
): Promise<{ payment: AdminPaymentDetail }> {
  return request<{ payment: AdminPaymentDetail }>(
    apiBaseUrl,
    API_ROUTES.ADMIN_PAYMENTS.BY_ID.replace(":id", encodeURIComponent(paymentId)),
  );
}

export function friendlyAdminPaymentsError(error: unknown): string {
  if (error instanceof AdminPaymentsApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to manage payments.",
      FORBIDDEN: "Only Admin accounts can manage payments.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      VALIDATION_ERROR: "Some search or filter values are invalid. Adjust them and try again.",
      INVALID_ID: "That payment could not be found.",
      PAYMENT_NOT_FOUND: "That payment could not be found.",
      API_UNREACHABLE:
        "The payments API could not be reached. Check that the API is running and accessible.",
      REQUEST_FAILED: "The request could not be completed.",
      DATABASE_UNAVAILABLE: "Payment data is temporarily unavailable. Try again shortly.",
    };
    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that request. Try again.";
}