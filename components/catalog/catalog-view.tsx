"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import {
  DEFAULT_USER_ROLE,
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

const INITIAL_FILTERS: AppliedCatalogFilters = {
  search: "",
  categoryId: "",
  minPrice: undefined,
  maxPrice: undefined,
  sort: "newest",
  page: 1,
};

export function CatalogView({ apiBaseUrl }: CatalogViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const inFlightAdds = useRef<Set<string>>(new Set());

  const [appliedFilters, setAppliedFilters] = useState<AppliedCatalogFilters>(INITIAL_FILTERS);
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
      page: appliedFilters.page,
      limit: CATALOG_PAGE_SIZE,
      sort: appliedFilters.sort,
      ...(appliedFilters.search ? { search: appliedFilters.search } : {}),
      ...(appliedFilters.categoryId ? { categoryId: appliedFilters.categoryId } : {}),
      ...(appliedFilters.minPrice !== undefined ? { minPrice: appliedFilters.minPrice } : {}),
      ...(appliedFilters.maxPrice !== undefined ? { maxPrice: appliedFilters.maxPrice } : {}),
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
  }, [apiBaseUrl, appliedFilters, refreshKey]);

  const categoryNames = useMemo(() => {
    const names: Record<string, string> = {};
    for (const category of categories) {
      names[category.id] = category.name;
    }
    return names;
  }, [categories]);

  const hasActiveFilters = hasActiveCatalogFilters({
    search: appliedFilters.search,
    categoryId: appliedFilters.categoryId,
    minPrice: appliedFilters.minPrice,
    maxPrice: appliedFilters.maxPrice,
  });

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      const priceFilters = parseCatalogPriceFilters(minPriceInput, maxPriceInput);
      if (priceFilters.error) {
        setFilterError(priceFilters.error);
        return;
      }

      setFilterError(null);
      setAppliedFilters((current) => ({
        ...current,
        search: searchInput.trim(),
        minPrice: priceFilters.minPrice,
        maxPrice: priceFilters.maxPrice,
        page: 1,
      }));
    },
    [maxPriceInput, minPriceInput, searchInput],
  );

  const handleClearSearch = useCallback((): void => {
    setSearchInput("");
    setFilterError(null);
    setAppliedFilters((current) => ({ ...current, search: "", page: 1 }));
  }, []);

  const handleCategoryChange = useCallback((value: string): void => {
    setAppliedFilters((current) => ({ ...current, categoryId: value, page: 1 }));
  }, []);

  const handleSortChange = useCallback((value: string): void => {
    setAppliedFilters((current) => ({
      ...current,
      sort: parseCatalogSort(value),
      page: 1,
    }));
  }, []);

  const handlePageChange = useCallback((page: number): void => {
    setAppliedFilters((current) => ({ ...current, page: Math.max(1, page) }));
  }, []);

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
    setAppliedFilters((current) => ({
      search: "",
      categoryId: "",
      minPrice: undefined,
      maxPrice: undefined,
      sort: current.sort,
      page: 1,
    }));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="relative overflow-hidden rounded-2xl bg-charcoal px-6 py-10 text-white sm:px-10">
        <div className="absolute inset-0 grid-backdrop opacity-40" aria-hidden="true" />
        <div
          className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-electric/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-200">
            Public catalog
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Explore digital products
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            Discover published resources from PixelMart creators. Search by name or description,
            filter by category and price, and sort results to find the right fit.
          </p>
        </div>
      </section>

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
          categoryId={appliedFilters.categoryId}
          sort={appliedFilters.sort}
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
