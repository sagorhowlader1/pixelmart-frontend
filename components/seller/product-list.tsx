"use client";

import Link from "next/link";
import { useState } from "react";

import type { ProductView } from "@pixelmart/shared";

import { ProductStatusBadge } from "@/components/seller/product-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ProductPagination } from "@/lib/products-api";
import { formatProductDate, formatProductPrice } from "@/lib/product-list";

function ProductThumbnail({ product }: { product: ProductView }): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(product.thumbnail.url) && !failed;

  return (
    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40 sm:h-24 sm:w-24">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- seller-provided public image URLs can use arbitrary hosts.
        <img
          src={product.thumbnail.url}
          alt={product.thumbnail.alt?.trim() || `${product.name} thumbnail`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="text-2xl font-semibold text-muted-foreground"
          aria-label={`${product.name} thumbnail placeholder`}
        >
          {product.name.trim().charAt(0).toUpperCase() || "P"}
        </span>
      )}
    </div>
  );
}

interface ProductListContentProps {
  products: ProductView[];
  categoryNames: Record<string, string>;
  isLoading: boolean;
  error: string | null;
  hasStatusFilter: boolean;
  busyProductId: string | null;
  onRetry: () => void;
  onClearFilter: () => void;
  onArchive: (product: ProductView) => void;
}

export function ProductListContent({
  products,
  categoryNames,
  isLoading,
  error,
  hasStatusFilter,
  busyProductId,
  onRetry,
  onClearFilter,
  onArchive,
}: ProductListContentProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-3">
        <div className="h-36 animate-pulse rounded-lg border bg-muted/50" />
        <div className="h-36 animate-pulse rounded-lg border bg-muted/50" />
        <p className="text-center text-sm text-muted-foreground">Loading your products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p role="alert" className="text-sm font-semibold text-destructive">
              We couldn&apos;t load your products.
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold">
            {hasStatusFilter ? "No products match this status" : "No products yet"}
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {hasStatusFilter
              ? "Try a different status filter or view all of your products."
              : "Create your first product to submit it for review on PixelMart."}
          </p>
          <div className="mt-5">
            {hasStatusFilter ? (
              <Button type="button" variant="outline" onClick={onClearFilter}>
                Clear filter
              </Button>
            ) : (
              <Button asChild>
                <Link href="/dashboard/seller/products/add">Add Product</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul className="space-y-3" aria-label="Your products">
      {products.map((product) => {
        const isArchived = product.status === "ARCHIVED";
        const isBusy = busyProductId === product.id;
        const hasDiscount = product.discountPrice !== null && product.discountPrice !== undefined;
        const categoryName = categoryNames[product.categoryId] ?? "Unknown category";

        return (
          <li key={product.id}>
            <Card data-product-id={product.id}>
              <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start">
                <ProductThumbnail product={product} />

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="break-words text-base font-semibold leading-snug">
                        {product.name}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {categoryName} · Created {formatProductDate(product.createdAt)}
                      </p>
                    </div>
                    <ProductStatusBadge status={product.status} />
                  </div>

                  <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Regular price
                      </dt>
                      <dd className="mt-0.5 font-semibold">
                        {formatProductPrice(product.regularPrice)}
                      </dd>
                    </div>
                    {hasDiscount ? (
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Discount price
                        </dt>
                        <dd className="mt-0.5 font-semibold text-emerald-700">
                          {formatProductPrice(product.discountPrice as number)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>

                  {product.status === "REJECTED" ? (
                    <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                        Rejection reason
                      </p>
                      <p className="mt-1 break-words text-sm text-rose-900">
                        {product.rejectionReason?.trim() ||
                          "No rejection reason was provided by the admin."}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                  {isArchived ? (
                    <Button type="button" size="sm" variant="outline" disabled>
                      Edit
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link
                        href={`/dashboard/seller/products/${encodeURIComponent(product.id)}/edit`}
                      >
                        Edit
                      </Link>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => onArchive(product)}
                    disabled={isArchived || isBusy}
                    title={isArchived ? "Archived products cannot be archived again" : undefined}
                  >
                    {isBusy ? "Archiving..." : isArchived ? "Archived" : "Archive"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

interface ProductPaginationControlsProps {
  pagination: ProductPagination | null;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function ProductPaginationControls({
  pagination,
  isLoading,
  onPageChange,
}: ProductPaginationControlsProps): React.JSX.Element | null {
  if (!pagination || pagination.total === 0) {
    return null;
  }

  const start = (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="mt-6 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {start}–{end} of {pagination.total} product{pagination.total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={isLoading || !pagination.hasPreviousPage}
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
          disabled={isLoading || !pagination.hasNextPage}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
