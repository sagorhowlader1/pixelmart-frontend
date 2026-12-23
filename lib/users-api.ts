import {
  API_ROUTES,
  type AdminUserSummary,
  type AdminUserListResult,
  type UserRole,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class UsersApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "UsersApiError";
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

async function adminRequest<TData>(
  apiBaseUrl: string,
  path: string,
  init?: RequestInit,
): Promise<TData> {
  let token: string;
  try {
    token = await getApiJwt();
  } catch {
    throw new UsersApiError(401, "UNAUTHENTICATED", "Your session expired. Sign in again.");
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new UsersApiError(
      0,
      "API_UNREACHABLE",
      "The users API could not be reached. Check that the API is running and accessible.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessPayload<TData>
    | ApiFailure
    | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new UsersApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

export interface AdminUserListParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

export function listUsers(
  apiBaseUrl: string,
  params: AdminUserListParams = {},
): Promise<AdminUserListResult> {
  const searchParams = new URLSearchParams();
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }
  if (params.search) {
    searchParams.set("search", params.search);
  }
  const query = searchParams.toString();
  return adminRequest<AdminUserListResult>(
    apiBaseUrl,
    `${API_ROUTES.ADMIN_USERS.LIST}${query ? `?${query}` : ""}`,
  );
}

export function changeUserRole(
  apiBaseUrl: string,
  userId: string,
  role: UserRole,
): Promise<{ user: AdminUserSummary }> {
  return adminRequest<{ user: AdminUserSummary }>(
    apiBaseUrl,
    API_ROUTES.ADMIN_USERS.CHANGE_ROLE.replace(":id", encodeURIComponent(userId)),
    { method: "PATCH", body: JSON.stringify({ role }) },
  );
}

export function setUserBlocked(
  apiBaseUrl: string,
  userId: string,
  blocked: boolean,
): Promise<{ user: AdminUserSummary }> {
  return adminRequest<{ user: AdminUserSummary }>(
    apiBaseUrl,
    API_ROUTES.ADMIN_USERS.SET_BLOCKED.replace(":id", encodeURIComponent(userId)),
    { method: "PATCH", body: JSON.stringify({ blocked }) },
  );
}

export function friendlyUsersError(error: unknown): string {
  if (error instanceof UsersApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to manage users.",
      FORBIDDEN: "You do not have permission to manage users.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      VALIDATION_ERROR: "Please check your input and try again.",
      INVALID_ID: "That user could not be found.",
      USER_NOT_FOUND: "That user could not be found.",
      CANNOT_REMOVE_OWN_ADMIN_ROLE: "You cannot change your own admin role.",
      CANNOT_BLOCK_SELF: "You cannot block your own account.",
      LAST_ADMIN: "At least one active admin is required.",
      API_UNREACHABLE:
        "The users API could not be reached. Check that the API is running and accessible.",
      REQUEST_FAILED: "The request could not be completed.",
      DATABASE_UNAVAILABLE: "User data is temporarily unavailable. Try again shortly.",
    };
    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that request. Try again.";
}