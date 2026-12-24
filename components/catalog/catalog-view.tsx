"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import {
  DEFAULT_USER_ROLE,
  PUBLIC_PRODUCT_MAX_LIMIT,
  isUserRole,
  type CategoryView,
  type PublicProductListResult,
  type PublicProductSort,
  type PublicProductSummary,
} from "@pixelmart/shared";

import {
  CatalogFilters,
  CatalogGrid,
  CatalogPagination,
  type CatalogCartNotice,
} from "@/components/catalog/catalog-content";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/shared/page-hero";
import { authClient } from "@/lib/auth-client";
import {
  CATALOG_PAGE_SIZE,
  hasActiveCatalogFilters,
  parseCatalogPriceFilters,
  parseCatalogSort,
} from "@/lib/catalog";
import { friendlyCatalogError, listPublicProducts } from "@/lib/catalog-api";
import { cartItemCountLabel } from "@/lib/cart";
import { addCartItem, friendlyCartError } from "@/lib/cart-api";
import { notifyCartUpdated } from "@/lib/cart-events";
import { friendlyCategoryError, listActiveCategories } from "@/lib/categories-api";

interface CatalogViewProps {
  apiBaseUrl: string;
}

interface AppliedCatalogFilters {
  search: string;
  categoryId: string;
  minPrice: number | undefined;
  maxPrice: number | undefined;
  sort: PublicProductSort;
  page: number;
}

type CatalogPaginationMeta = Pick<
  PublicProductListResult,
  "total" | "page" | "limit" | "totalPages"
>;

interface CatalogUrlFilters extends AppliedCatalogFilters {
  limit: number;
}

function parsePositiveIntegerParam(value: string | null, fallback: number, max: number): number {
  if (value === null || value.trim() === "") {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, max);
}

function parsePriceParam(value: string | null): number | undefined {
  if (value === null || value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/**
 * Reads the active catalog filters from the URL query string, treating the URL
 * as the source of truth. Unknown/invalid values fall back to defaults.
 */
function useCatalogFiltersFromUrl(
  searchParams: ReturnType<typeof useSearchParams>,
): CatalogUrlFilters {
  return useMemo<CatalogUrlFilters>(() => {
    const search = searchParams.get("search") ?? "";
    const categoryId = searchParams.get("categoryId") ?? "";
    const minPrice = parsePriceParam(searchParams.get("minPrice"));
    const maxPrice = parsePriceParam(searchParams.get("maxPrice"));
    const sort = parseCatalogSort(searchParams.get("sort") ?? "");
    const page = parsePositiveIntegerParam(
      searchParams.get("page"),
      1,
      Number.MAX_SAFE_INTEGER,
    );
    const limit = parsePositiveIntegerParam(
      searchParams.get("limit"),
      CATALOG_PAGE_SIZE,
      PUBLIC_PRODUCT_MAX_LIMIT,
    );
    return {
      search,
      categoryId,
      minPrice,
      maxPrice,
      sort,
      page,
      limit,
    };
  }, [searchParams]);
}

function buildCatalogUrl(filters: CatalogUrlFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.categoryId) params.set("categoryId", filters.categoryId);
  if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function CatalogView({ apiBaseUrl }: CatalogViewProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();
  const inFlightAdds = useRef<Set<string>>(new Set());

  const [searchInput, setSearchInput] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [filterError, setFilterError] = useState<string | null>(null);

  const [products, setProducts] = useState<PublicProductSummary[]>([]);
  const [pagination, setPagination] = useState<CatalogPaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoriesRefreshKey, setCategoriesRefreshKey] = useState(0);

  const [addingProductIds, setAddingProductIds] = useState<string[]>([]);
  const [cartNotice, setCartNotice] = useState<CatalogCartNotice | null>(null);

  const urlFilters = useCatalogFiltersFromUrl(searchParams);

  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;

  useEffect(() => {
    let active = true;
    setCategoryError(null);

    listActiveCategories(apiBaseUrl)
      .then((result) => {
        if (!active) {
          return;
        }

        setCategories(
          [...result.categories].sort((left, right) => left.name.localeCompare(right.name)),
        );
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setCategoryError(friendlyCategoryError(error));
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, categoriesRefreshKey]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    listPublicProducts(apiBaseUrl, {
      page: urlFilters.page,
      limit: urlFilters.limit,
      sort: urlFilters.sort,
      ...(urlFilters.search ? { search: urlFilters.search } : {}),
      ...(urlFilters.categoryId ? { categoryId: urlFilters.categoryId } : {}),
      ...(urlFilters.minPrice !== undefined ? { minPrice: urlFilters.minPrice } : {}),
      ...(urlFilters.maxPrice !== undefined ? { maxPrice: urlFilters.maxPrice } : {}),
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setProducts(result.products);
        setPagination({
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        });
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setProducts([]);
        setPagination(null);
        setLoadError(friendlyCatalogError(error));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, urlFilters, refreshKey]);

  // Keep the search/price drafts in sync with the URL so Back/Forward and
  // direct URL loads reflect the same state. We only write the URL from user
  // actions, so this effect does not loop.
  useEffect(() => {
    setSearchInput(urlFilters.search);
    setMinPriceInput(urlFilters.minPrice !== undefined ? String(urlFilters.minPrice) : "");
    setMaxPriceInput(urlFilters.maxPrice !== undefined ? String(urlFilters.maxPrice) : "");
  }, [urlFilters.search, urlFilters.minPrice, urlFilters.maxPrice]);

  const categoryNames = useMemo(() => {
    const names: Record<string, string> = {};
    for (const category of categories) {
      names[category.id] = category.name;
    }
    return names;
  }, [categories]);

  const hasActiveFilters = hasActiveCatalogFilters({
    search: urlFilters.search,
    categoryId: urlFilters.categoryId,
    minPrice: urlFilters.minPrice,
    maxPrice: urlFilters.maxPrice,
  });

  const updateUrl = useCallback(
    (next: Partial<CatalogUrlFilters>): void => {
      const merged: CatalogUrlFilters = {
        ...urlFilters,
        ...next,
        page: next.page ?? 1,
      };
      const query = buildCatalogUrl(merged);
      router.replace(pathname + query, { scroll: false });
    },
    [router, pathname, urlFilters],
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      const priceFilters = parseCatalogPriceFilters(minPriceInput, maxPriceInput);
      if (priceFilters.error) {
        setFilterError(priceFilters.error);
        return;
      }

      setFilterError(null);
      updateUrl({
        search: searchInput.trim(),
        minPrice: priceFilters.minPrice,
        maxPrice: priceFilters.maxPrice,
        page: 1,
      });
    },
    [maxPriceInput, minPriceInput, searchInput, updateUrl],
  );

  const handleClearSearch = useCallback((): void => {
    setSearchInput("");
    setFilterError(null);
    updateUrl({ search: "", page: 1 });
  }, [updateUrl]);

  const handleCategoryChange = useCallback(
    (value: string): void => {
      updateUrl({ categoryId: value, page: 1 });
    },
    [updateUrl],
  );

  const handleSortChange = useCallback(
    (value: string): void => {
      updateUrl({ sort: parseCatalogSort(value), page: 1 });
    },
    [updateUrl],
  );

  const handlePageChange = useCallback(
    (page: number): void => {
      updateUrl({ page: Math.max(1, page) });
    },
    [updateUrl],
  );

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleAddToCart = useCallback(
    (productId: string): void => {
      if (inFlightAdds.current.has(productId)) {
        return;
      }

      if (!session) {
        router.push(`/login?callbackUrl=${encodeURIComponent("/explore")}`);
        return;
      }

      if (role !== "buyer") {
        setCartNotice({
          tone: "error",
          message: "Only Buyer accounts can use the shopping cart.",
        });
        return;
      }

      inFlightAdds.current.add(productId);
      setAddingProductIds((current) =>
        current.includes(productId) ? current : [...current, productId],
      );
      setCartNotice(null);

      addCartItem(apiBaseUrl, { productId, quantity: 1 })
        .then(({ cart }) => {
          notifyCartUpdated();
          setCartNotice({
            tone: "success",
            message: `Added to your cart. Cart now has ${cartItemCountLabel(cart.itemCount)}.`,
          });
        })
        .catch((error: unknown) => {
          setCartNotice({ tone: "error", message: friendlyCartError(error) });
        })
        .finally(() => {
          inFlightAdds.current.delete(productId);
          setAddingProductIds((current) => current.filter((id) => id !== productId));
        });
    },
    [apiBaseUrl, role, router, session],
  );

  const handleClearFilters = useCallback((): void => {
    setSearchInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setFilterError(null);
    updateUrl({
      search: "",
      categoryId: "",
      minPrice: undefined,
      maxPrice: undefined,
      page: 1,
    });
  }, [updateUrl]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <PageHero
        eyebrow="Public catalog"
        title="Explore digital products"
      >
        Discover published resources from PixelMart creators. Search by name or description,
        filter by category and price, and sort results to find the right fit.
      </PageHero>

      <div className="mt-8 space-y-6">
        {categoryError ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <span>Categories could not be loaded. {categoryError}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCategoriesRefreshKey((current) => current + 1)}
            >
              Retry categories
            </Button>
          </div>
        ) : null}

        <CatalogFilters
          searchInput={searchInput}
          minPriceInput={minPriceInput}
          maxPriceInput={maxPriceInput}
          categoryId={urlFilters.categoryId}
          sort={urlFilters.sort}
          categories={categories}
          filterError={filterError}
          hasActiveFilters={hasActiveFilters}
          onSearchInputChange={setSearchInput}
          onClearSearch={handleClearSearch}
          onMinPriceChange={setMinPriceInput}
          onMaxPriceChange={setMaxPriceInput}
          onCategoryChange={handleCategoryChange}
          onSortChange={handleSortChange}
          onSubmit={handleSubmit}
          onClearFilters={handleClearFilters}
        />

        <section id="catalog-results" aria-label="Catalog results" className="space-y-4">
          <CatalogGrid
            products={products}
            categoryNames={categoryNames}
            isLoading={isLoading}
            error={loadError}
            hasActiveFilters={hasActiveFilters}
            onRetry={handleRetry}
            onClearFilters={handleClearFilters}
            onAddToCart={handleAddToCart}
            addingProductIds={addingProductIds}
            cartNotice={cartNotice}
          />
          <CatalogPagination
            pagination={pagination}
            isLoading={isLoading}
            onPageChange={handlePageChange}
          />
        </section>
      </div>
    </div>
  );
}
