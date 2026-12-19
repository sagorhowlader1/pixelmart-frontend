import {
  API_ROUTES,
  type ProductCreateInput,
  type ProductStatus,
  type ProductUpdateInput,
  type ProductView,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class ProductApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ProductApiError";
    this.status = status;
    this.code = code;
  }
}

export interface ProductPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ProductListResult {
  products: ProductView[];
  pagination: ProductPagination;
}

export interface ProductListQuery {
  page?: number;
  limit?: number;
  status?: ProductStatus;
  sort?: "newest" | "oldest";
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

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new ProductApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

function productById(id: string): string {
  return API_ROUTES.PRODUCTS.MINE_BY_ID.replace(":id", encodeURIComponent(id));
}

export function buildProductListQuery(query: ProductListQuery = {}): string {
  const search = new URLSearchParams();

  if (query.page !== undefined) {
    search.set("page", String(query.page));
  }
  if (query.limit !== undefined) {
    search.set("limit", String(query.limit));
  }
  if (query.status !== undefined) {
    search.set("status", query.status);
  }
  if (query.sort !== undefined) {
    search.set("sort", query.sort);
  }

  const value = search.toString();
  return value ? `?${value}` : "";
}

export function listMyProducts(
  apiBaseUrl: string,
  query: ProductListQuery = {},
): Promise<ProductListResult> {
  return request(apiBaseUrl, `${API_ROUTES.PRODUCTS.MINE}${buildProductListQuery(query)}`);
}

export function getMyProduct(apiBaseUrl: string, id: string): Promise<{ product: ProductView }> {
  return request(apiBaseUrl, productById(id));
}

export function createProduct(
  apiBaseUrl: string,
  data: ProductCreateInput,
): Promise<{ product: ProductView }> {
  return request(apiBaseUrl, API_ROUTES.PRODUCTS.CREATE, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateProduct(
  apiBaseUrl: string,
  id: string,
  data: ProductUpdateInput,
): Promise<{ product: ProductView }> {
  return request(apiBaseUrl, productById(id), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function archiveProduct(apiBaseUrl: string, id: string): Promise<{ product: ProductView }> {
  return request(apiBaseUrl, productById(id), { method: "DELETE" });
}

export function friendlyProductError(error: unknown): string {
  if (error instanceof ProductApiError) {
    const messages: Record<string, string> = {
      PRODUCT_NOT_FOUND: "That product could not be found.",
      PRODUCT_SLUG_ALREADY_EXISTS:
        "A product with a similar name already exists. Try a different name.",
      PRODUCT_ARCHIVED: "Archived products cannot be modified.",
      PRODUCT_ALREADY_ARCHIVED: "This product is already archived.",
      CATEGORY_NOT_FOUND: "The selected category no longer exists.",
      CATEGORY_INACTIVE: "The selected category is inactive. Choose an active category.",
      INVALID_ID: "That product ID is invalid.",
      VALIDATION_ERROR: "Check the product fields and try again.",
      UNAUTHENTICATED: "Your session expired. Sign in again to continue.",
      FORBIDDEN: "Only Seller accounts can manage products.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      DATABASE_UNAVAILABLE: "The database is unavailable. Try again shortly.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't complete that request. Please try again.";
}
