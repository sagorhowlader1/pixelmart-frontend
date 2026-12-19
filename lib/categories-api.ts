import {
  API_ROUTES,
  type CategoryCreateInput,
  type CategoryUpdateInput,
  type CategoryView,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class CategoryApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CategoryApiError";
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

async function parseResponse<TData>(response: Response): Promise<TData> {
  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new CategoryApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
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

  return parseResponse<TData>(response);
}

async function publicRequest<TData>(
  apiBaseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<TData> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...init.headers,
    },
  });

  return parseResponse<TData>(response);
}

function adminById(id: string): string {
  return API_ROUTES.CATEGORIES.ADMIN_BY_ID.replace(":id", encodeURIComponent(id));
}

const ACTIVE_CATEGORY_RETRY_DELAYS_MS = [250, 500, 1000] as const;

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isTransientCategoryError(error: unknown): boolean {
  if (error instanceof CategoryApiError) {
    return (
      error.code === "DATABASE_UNAVAILABLE" ||
      error.status === 502 ||
      error.status === 503 ||
      error.status === 504
    );
  }

  return error instanceof TypeError;
}

export async function listActiveCategories(
  apiBaseUrl: string,
): Promise<{ categories: CategoryView[] }> {
  let retryIndex = 0;

  while (true) {
    try {
      return await publicRequest(apiBaseUrl, API_ROUTES.CATEGORIES.LIST);
    } catch (error) {
      const retryDelay = ACTIVE_CATEGORY_RETRY_DELAYS_MS[retryIndex];

      if (retryDelay === undefined || !isTransientCategoryError(error)) {
        throw error;
      }

      retryIndex += 1;
      await delay(retryDelay);
    }
  }
}

export function listAdminCategories(apiBaseUrl: string): Promise<{ categories: CategoryView[] }> {
  return request(apiBaseUrl, API_ROUTES.CATEGORIES.ADMIN_LIST);
}

export function createCategory(
  apiBaseUrl: string,
  data: CategoryCreateInput,
): Promise<{ category: CategoryView }> {
  return request(apiBaseUrl, API_ROUTES.CATEGORIES.ADMIN_LIST, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCategory(
  apiBaseUrl: string,
  id: string,
  data: CategoryUpdateInput,
): Promise<{ category: CategoryView }> {
  return request(apiBaseUrl, adminById(id), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deactivateCategory(
  apiBaseUrl: string,
  id: string,
): Promise<{ category: CategoryView }> {
  return request(apiBaseUrl, adminById(id), { method: "DELETE" });
}

export function friendlyCategoryError(error: unknown): string {
  if (error instanceof CategoryApiError) {
    const messages: Record<string, string> = {
      CATEGORY_ALREADY_EXISTS: "A category with that name or slug already exists.",
      CATEGORY_IN_USE: "This category is referenced by products and cannot be deactivated.",
      CATEGORY_NOT_FOUND: "That category no longer exists.",
      INVALID_ID: "That category ID is invalid.",
      VALIDATION_ERROR: "Check the category fields and try again.",
      UNAUTHENTICATED: "Your session expired. Sign in again to continue.",
      FORBIDDEN: "You do not have permission to manage categories.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      DATABASE_UNAVAILABLE: "The database is unavailable. Try again shortly.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that request. Please try again.";
}
