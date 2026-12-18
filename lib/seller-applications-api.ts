import type {
  SellerApplicationCreateInput,
  SellerApplicationStatus,
  SellerApplicationUpdateInput,
  SellerApplicationView,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class SellerApplicationApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "SellerApplicationApiError";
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

async function request<TData>(
  apiBaseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<TData> {
  const token = await getApiJwt();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new SellerApplicationApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

export function getMyApplication(apiBaseUrl: string): Promise<{
  application: SellerApplicationView | null;
}> {
  return request(apiBaseUrl, "/api/seller-applications/mine");
}

export function submitApplication(
  apiBaseUrl: string,
  data: SellerApplicationCreateInput,
): Promise<{ application: SellerApplicationView }> {
  return request(apiBaseUrl, "/api/seller-applications", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateApplication(
  apiBaseUrl: string,
  id: string,
  data: SellerApplicationUpdateInput,
): Promise<{ application: SellerApplicationView }> {
  return request(apiBaseUrl, `/api/seller-applications/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function listApplications(
  apiBaseUrl: string,
  status?: SellerApplicationStatus,
): Promise<{ applications: SellerApplicationView[] }> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(apiBaseUrl, `/api/admin/seller-applications${query}`);
}

export function approveApplication(
  apiBaseUrl: string,
  id: string,
): Promise<{ application: SellerApplicationView }> {
  return request(apiBaseUrl, `/api/admin/seller-applications/${encodeURIComponent(id)}/approve`, {
    method: "POST",
  });
}

export function rejectApplication(
  apiBaseUrl: string,
  id: string,
  reason: string,
): Promise<{ application: SellerApplicationView }> {
  return request(apiBaseUrl, `/api/admin/seller-applications/${encodeURIComponent(id)}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function friendlyApplicationError(error: unknown): string {
  if (error instanceof SellerApplicationApiError) {
    const messages: Record<string, string> = {
      ACTIVE_APPLICATION_EXISTS: "You already have an active seller application.",
      APPLICATION_ALREADY_REVIEWED: "This application has already been reviewed.",
      APPLICATION_NOT_EDITABLE: "This application can no longer be edited.",
      SELF_REVIEW_FORBIDDEN: "You cannot review your own application.",
      VALIDATION_ERROR: "Check the highlighted fields and try again.",
      UNAUTHENTICATED: "Your session expired. Sign in again to continue.",
      FORBIDDEN: "You do not have permission to perform this action.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that request. Please try again.";
}
