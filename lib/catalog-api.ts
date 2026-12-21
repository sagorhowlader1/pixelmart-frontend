import {
  API_ROUTES,
  type PublicProductListQuery,
  type PublicProductListResult,
} from "@pixelmart/shared";

export class CatalogApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CatalogApiError";
    this.status = status;
    this.code = code;
  }
}

export type CatalogQuery = PublicProductListQuery;

interface ApiResponse<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

export function buildCatalogQuery(query: CatalogQuery = {}): string {
  const search = new URLSearchParams();
  const searchTerm = query.search?.trim();

  if (searchTerm) {
    search.set("search", searchTerm);
  }
  if (query.categoryId) {
    search.set("categoryId", query.categoryId);
  }
  if (query.minPrice !== undefined) {
    search.set("minPrice", String(query.minPrice));
  }
  if (query.maxPrice !== undefined) {
    search.set("maxPrice", String(query.maxPrice));
  }
  if (query.sort !== undefined) {
    search.set("sort", query.sort);
  }
  if (query.page !== undefined) {
    search.set("page", String(query.page));
  }
  if (query.limit !== undefined) {
    search.set("limit", String(query.limit));
  }

  const value = search.toString();
  return value ? `?${value}` : "";
}

export async function listPublicProducts(
  apiBaseUrl: string,
  query: CatalogQuery = {},
): Promise<PublicProductListResult> {
  const response = await fetch(
    `${apiBaseUrl}${API_ROUTES.PRODUCTS.LIST}${buildCatalogQuery(query)}`,
    {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    },
  );

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<PublicProductListResult> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new CatalogApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

export function friendlyCatalogError(error: unknown): string {
  if (error instanceof CatalogApiError) {
    const messages: Record<string, string> = {
      VALIDATION_ERROR: "Some catalog filters are invalid. Adjust them and try again.",
      DATABASE_UNAVAILABLE: "The catalog is temporarily unavailable. Try again shortly.",
      REQUEST_FAILED: "The catalog request could not be completed. Try again.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't reach the catalog. Check your connection and try again.";
}
