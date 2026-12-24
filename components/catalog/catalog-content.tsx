"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import {
  PUBLIC_PRODUCT_SEARCH_MAX_LENGTH,
  PUBLIC_PRODUCT_SORTS,
  PUBLIC_PRODUCT_SORT_LABELS,
  type CategoryView,
  type PublicProductListResult,
  type PublicProductSort,
  type PublicProductSummary,
} from "@pixelmart/shared";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatProductPrice } from "@/lib/product-list";

const SELECT_CLASS_NAME =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60";

interface CatalogFiltersProps {
  searchInput: string;
  minPriceInput: string;
  maxPriceInput: string;
  categoryId: string;
  sort: PublicProductSort;
  categories: CategoryView[];
  filterError: string | null;
  hasActiveFilters: boolean;
  onSearchInputChange: (value: string) => void;
  onClearSearch: () => void;
  onMinPriceChange: (value: string) => void;
  onMaxPriceChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClearFilters: () => void;
}

export function CatalogFilters({
  searchInput,
  minPriceInput,
  maxPriceInput,
  categoryId,
  sort,
  categories,
  filterError,
  hasActiveFilters,
  onSearchInputChange,
  onClearSearch,
  onMinPriceChange,
  onMaxPriceChange,
  onCategoryChange,
  onSortChange,
  onSubmit,
  onClearFilters,
}: CatalogFiltersProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle className="text-xl">Find your next asset</CardTitle>
            <CardDescription>
              Search published products by name or description, then refine by category and price.
            </CardDescription>
          </div>
          {hasActiveFilters ? (
            <Button type="button" size="sm" variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <form role="search" onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-1.5 lg:col-span-5">
              <label htmlFor="catalogSearch" className="text-xs font-medium text-muted-foreground">
                Search products
              </label>
              <div className="flex gap-2">
                <Input
                  id="catalogSearch"
                  type="search"
                  value={searchInput}
                  maxLength={PUBLIC_PRODUCT_SEARCH_MAX_LENGTH}
                  placeholder="Search by name or description"
                  onChange={(event) => onSearchInputChange(event.target.value)}
                />
                {searchInput ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClearSearch}
                    aria-label="Clear search"
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <label
                htmlFor="catalogCategory"
                className="text-xs font-medium text-muted-foreground"
              >
                Category
              </label>
              <select
                id="catalogCategory"
                value={categoryId}
                onChange={(event) => onCategoryChange(event.target.value)}
                className={SELECT_CLASS_NAME}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 lg:col-span-4">
              <label htmlFor="catalogSort" className="text-xs font-medium text-muted-foreground">
                Sort by
              </label>
              <select
                id="catalogSort"
                value={sort}
                onChange={(event) => onSortChange(event.target.value)}
                className={SELECT_CLASS_NAME}
              >
                {PUBLIC_PRODUCT_SORTS.map((option) => (
                  <option key={option} value={option}>
                    {PUBLIC_PRODUCT_SORT_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,12rem)_auto] sm:items-end">
            <div className="space-y-1.5">
              <label
                htmlFor="catalogMinPrice"
                className="text-xs font-medium text-muted-foreground"
              >
                Minimum price
              </label>
              <Input
                id="catalogMinPrice"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0"
                value={minPriceInput}
                onChange={(event) => onMinPriceChange(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="catalogMaxPrice"
                className="text-xs font-medium text-muted-foreground"
              >
                Maximum price
              </label>
              <Input
                id="catalogMaxPrice"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="Any"
                value={maxPriceInput}
                onChange={(event) => onMaxPriceChange(event.target.value)}
              />
            </div>

            <Button type="submit" variant="outline" className="w-full sm:w-auto">
              Apply filters
            </Button>
          </div>

          {filterError ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {filterError}
            </p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function CatalogThumbnail({ product }: { product: PublicProductSummary }): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(product.thumbnail.url) && !failed;

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-muted/40">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- public product images can use hosts such as ImgBB.
        <img
          src={product.thumbnail.url}
          alt={product.thumbnail.alt?.trim() || `${product.name} thumbnail`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center text-4xl font-semibold text-muted-foreground"
          aria-label={`${product.name} thumbnail placeholder`}
        >
          {product.name.trim().charAt(0).toUpperCase() || "P"}
        </span>
      )}
    </div>
  );
}

function CatalogProductCard({
  product,
  categoryName,
  isAdding,
  onAddToCart,
}: {
  product: PublicProductSummary;
  categoryName: string;
  isAdding: boolean;
  onAddToCart: (productId: string) => void;
}): React.JSX.Element {
  const discountPrice = product.discountPrice;

  return (
    <li data-product-id={product.id}>
      <AnimatedCard whileInView className="flex h-full flex-col overflow-hidden">
        <CatalogThumbnail product={product} />
        <CardContent className="flex flex-1 flex-col gap-3 p-4">
          <div className="space-y-1.5">
            <Badge className="border-slate-200 bg-muted text-slate-600">{categoryName}</Badge>
            <h2 className="line-clamp-2 break-words text-base font-semibold leading-snug">
              <Link href={`/explore/${product.id}`} className="hover:text-electric hover:underline">
                {product.name}
              </Link>
            </h2>
            <p className="line-clamp-2 text-sm text-muted-foreground">{product.shortDescription}</p>
          </div>

          {product.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
              {product.tags.slice(0, 3).map((tag) => (
                <li
                  key={tag}
                  className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                >
                  #{tag}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-auto flex items-end justify-between gap-2 border-t pt-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Price
              </p>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-2">
                {discountPrice !== null && discountPrice !== undefined ? (
                  <>
                    <span className="text-lg font-bold text-emerald-700">
                      {formatProductPrice(discountPrice)}
                    </span>
                    <span className="text-sm text-muted-foreground line-through">
                      {formatProductPrice(product.regularPrice)}
                    </span>
                  </>
                ) : (
                  <span className="text-lg font-bold">
                    {formatProductPrice(product.regularPrice)}
                  </span>
                )}
              </p>
            </div>
            <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
              {product.fileType}
            </span>
          </div>

          <Button
            type="button"
            size="sm"
            className="w-full"
            onClick={() => onAddToCart(product.id)}
            disabled={isAdding}
            aria-label={`Add ${product.name} to cart`}
          >
            {isAdding ? "Adding…" : "Add to cart"}
          </Button>
        </CardContent>
      </AnimatedCard>
    </li>
  );
}

export interface CatalogCartNotice {
  tone: "success" | "error";
  message: string;
}

interface CatalogGridProps {
  products: PublicProductSummary[];
  categoryNames: Record<string, string>;
  isLoading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  onAddToCart: (productId: string) => void;
  addingProductIds: string[];
  cartNotice: CatalogCartNotice | null;
}

export function CatalogGrid({
  products,
  categoryNames,
  isLoading,
  error,
  hasActiveFilters,
  onRetry,
  onClearFilters,
  onAddToCart,
  addingProductIds,
  cartNotice,
}: CatalogGridProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="overflow-hidden rounded-lg border bg-card">
              <div className="aspect-[4/3] animate-pulse bg-muted/60" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-muted" />
                <div className="h-6 w-24 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-muted-foreground">Loading products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p role="alert" className="text-sm font-semibold text-destructive">
              We couldn&apos;t load the catalog.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          </div>
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (products.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold">
            {hasActiveFilters ? "No products match your filters" : "No products published yet"}
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Try a different search term, category, or price range — or clear your filters to browse everything."
              : "Published products will appear here as soon as creators go live. Check back soon."}
          </p>
          {hasActiveFilters ? (
            <div className="mt-5">
              <Button type="button" variant="outline" onClick={onClearFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {cartNotice ? (
        <div
          role={cartNotice.tone === "error" ? "alert" : "status"}
          className={
            cartNotice.tone === "error"
              ? "rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
              : "rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-medium text-emerald-800"
          }
        >
          {cartNotice.message}
        </div>
      ) : null}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Catalog products">
        {products.map((product) => (
          <CatalogProductCard
            key={product.id}
            product={product}
            categoryName={categoryNames[product.categoryId] ?? "Unknown category"}
            isAdding={addingProductIds.includes(product.id)}
            onAddToCart={onAddToCart}
          />
        ))}
      </ul>
    </div>
  );
}

type CatalogPaginationMeta = Pick<
  PublicProductListResult,
  "total" | "page" | "limit" | "totalPages"
>;

interface CatalogPaginationProps {
  pagination: CatalogPaginationMeta | null;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function CatalogPagination({
  pagination,
  isLoading,
  onPageChange,
}: CatalogPaginationProps): React.JSX.Element | null {
  if (!pagination || pagination.total === 0) {
    return null;
  }

  const start = (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(pagination.page * pagination.limit, pagination.total);
  const hasPreviousPage = pagination.page > 1;
  const hasNextPage = pagination.page < pagination.totalPages;

  return (
    <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {start}–{end} of {pagination.total} product{pagination.total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={isLoading || !hasPreviousPage}
        >
          Previous
        </Button>
        <span className="text-sm font-medium" aria-live="polite">
          Page {pagination.page} of {Math.max(1, pagination.totalPages)}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={isLoading || !hasNextPage}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
