import {
  PUBLIC_PRODUCT_DEFAULT_LIMIT,
  PUBLIC_PRODUCT_SORT_LABELS,
  PUBLIC_PRODUCT_SORTS,
  isPublicProductSort,
  type PublicProductSort,
} from "@pixelmart/shared";

export const CATALOG_PAGE_SIZE = PUBLIC_PRODUCT_DEFAULT_LIMIT;

export const CATALOG_SORT_OPTIONS = PUBLIC_PRODUCT_SORTS.map((value) => ({
  value,
  label: PUBLIC_PRODUCT_SORT_LABELS[value],
}));

export interface CatalogFilterInputs {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface ParsedCatalogPriceFilters {
  minPrice?: number;
  maxPrice?: number;
  error: string | null;
}

function parsePriceInput(value: string, label: string): { value?: number; error?: string } {
  const trimmed = value.trim();
  if (trimmed === "") {
    return {};
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { error: `${label} must be a non-negative number.` };
  }

  return { value: parsed };
}

export function parseCatalogPriceFilters(
  minInput: string,
  maxInput: string,
): ParsedCatalogPriceFilters {
  const min = parsePriceInput(minInput, "Minimum price");
  if (min.error) {
    return { error: min.error };
  }

  const max = parsePriceInput(maxInput, "Maximum price");
  if (max.error) {
    return { error: max.error };
  }

  if (min.value !== undefined && max.value !== undefined && max.value < min.value) {
    return { error: "Maximum price must be greater than or equal to minimum price." };
  }

  return {
    ...(min.value !== undefined ? { minPrice: min.value } : {}),
    ...(max.value !== undefined ? { maxPrice: max.value } : {}),
    error: null,
  };
}

export function parseCatalogSort(value: string): PublicProductSort {
  return isPublicProductSort(value) ? value : "newest";
}

export function hasActiveCatalogFilters(filters: CatalogFilterInputs): boolean {
  return Boolean(
    filters.search?.trim() ||
    filters.categoryId ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined,
  );
}
