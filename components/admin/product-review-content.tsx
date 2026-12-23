"use client";

import { useState } from "react";

import {
  PRODUCT_REJECTION_REASON_MAX_LENGTH,
  PRODUCT_STATUS_LABELS,
  type AdminProductSummary,
  type AdminProductView,
  type ProductImageMetadata,
} from "@pixelmart/shared";

import { ProductStatusBadge } from "@/components/seller/product-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatProductDate, formatProductPrice } from "@/lib/product-list";
import type { ProductPagination } from "@/lib/products-api";

function ProductThumbnail({
  image,
  name,
  size = "sm",
}: {
  image: ProductImageMetadata;
  name: string;
  size?: "sm" | "lg";
}): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(image.url) && !failed;
  const dimensions = size === "lg" ? "h-40 w-40" : "h-16 w-16";

  return (
    <div
      className={`flex ${dimensions} shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/40`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- product images can use public hosts such as ImgBB.
        <img
          src={image.url}
          alt={image.alt?.trim() || `${name} thumbnail`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="text-xl font-semibold text-muted-foreground"
          aria-label={`${name} thumbnail placeholder`}
        >
          {name.trim().charAt(0).toUpperCase() || "P"}
        </span>
      )}
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unknown size";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : formatProductDate(value);
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString();
}

interface PendingProductListPanelProps {
  products: AdminProductSummary[];
  pagination: ProductPagination | null;
  isLoading: boolean;
  error: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

export function PendingProductListPanel({
  products,
  pagination,
  isLoading,
  error,
  selectedId,
  onSelect,
  onRetry,
  onPageChange,
}: PendingProductListPanelProps): React.JSX.Element {
  const isEmpty = !isLoading && !error && products.length === 0;

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-xl">Pending products</CardTitle>
        <CardDescription>Select a pending product to inspect its full details.</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {isLoading ? (
          <div role="status" aria-live="polite" className="space-y-3">
            <div className="h-28 animate-pulse rounded-lg border bg-muted/50" />
            <div className="h-28 animate-pulse rounded-lg border bg-muted/50" />
            <p className="text-center text-sm text-muted-foreground">Loading pending products...</p>
          </div>
        ) : error ? (
          <div className="space-y-3">
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              We couldn&apos;t load pending products. {error}
            </p>
            <Button type="button" variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
              </svg>
            </div>
            <h2 className="mt-4 text-lg font-semibold">No pending products</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              New seller product submissions will appear here for review.
            </p>
          </div>
        ) : (
          <>
            <ul className="space-y-3" aria-label="Pending products">
              {products.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(product.id)}
                    aria-pressed={selectedId === product.id}
                    className={`w-full rounded-md border p-4 text-left transition hover:bg-accent ${
                      selectedId === product.id ? "border-primary bg-accent/60" : "bg-muted/20"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <ProductThumbnail image={product.thumbnail} name={product.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="break-words text-sm font-semibold leading-snug">
                            {product.name}
                          </p>
                          <ProductStatusBadge status={product.status} />
                        </div>
                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          {product.seller
                            ? `${product.seller.name} · ${product.seller.email}`
                            : "Seller information unavailable"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {product.category?.name ?? "Unknown category"} ·{" "}
                          {formatProductPrice(product.regularPrice)}
                          {product.discountPrice !== null && product.discountPrice !== undefined
                            ? ` · Sale ${formatProductPrice(product.discountPrice)}`
                            : ""}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Submitted {formatDate(product.createdAt)}
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>

            {pagination && pagination.total > 0 ? (
              <div className="mt-6 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing {(pagination.page - 1) * pagination.limit + 1}–
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
                  {pagination.total} pending product{pagination.total === 1 ? "" : "s"}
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
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface ProductReviewDetailPanelProps {
  product: AdminProductView | null;
  isLoading: boolean;
  error: string | null;
  isActing: boolean;
  rejectReason: string;
  actionError: string | null;
  onRejectReasonChange: (value: string) => void;
  onRequestApprove: () => void;
  onRequestReject: () => void;
  onRetry: () => void;
}

export function ProductReviewDetailPanel({
  product,
  isLoading,
  error,
  isActing,
  rejectReason,
  actionError,
  onRejectReasonChange,
  onRequestApprove,
  onRequestReject,
  onRetry,
}: ProductReviewDetailPanelProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-xl">{product ? product.name : "Product details"}</CardTitle>
            <CardDescription>
              {product
                ? `Submitted by ${
                    product.seller
                      ? `${product.seller.name} (${product.seller.email})`
                      : "an unavailable seller"
                  }`
                : "Review the submission before approving or rejecting it."}
            </CardDescription>
          </div>
          {product ? <ProductStatusBadge status={product.status} /> : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-6">
        {isLoading ? (
          <div role="status" aria-live="polite" className="space-y-3">
            <div className="h-40 animate-pulse rounded-lg border bg-muted/50" />
            <div className="h-24 animate-pulse rounded-lg border bg-muted/50" />
            <p className="text-center text-sm text-muted-foreground">Loading product details...</p>
          </div>
        ) : error ? (
          <div className="space-y-3">
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              We couldn&apos;t load product details. {error}
            </p>
            <Button type="button" variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : !product ? (
          <p className="rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
            Select a pending product to view its details.
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <ProductThumbnail image={product.thumbnail} name={product.name} size="lg" />
              <dl className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Category
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {product.category ? product.category.name : "Unknown category"}
                    {product.category && !product.category.active ? (
                      <span className="ml-2 text-xs font-medium text-amber-700">Inactive</span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Status
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {PRODUCT_STATUS_LABELS[product.status]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Regular price
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {formatProductPrice(product.regularPrice)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Discount price
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {product.discountPrice !== null && product.discountPrice !== undefined
                      ? formatProductPrice(product.discountPrice)
                      : "None"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    File type
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">{product.fileType}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    File size
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">{formatFileSize(product.fileSize)}</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Tags
              </p>
              <div className="flex flex-wrap gap-2">
                {product.tags.length > 0 ? (
                  product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border bg-muted/40 px-2.5 py-0.5 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">No tags</span>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Short description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{product.shortDescription}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Full description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{product.fullDescription}</p>
            </div>

            {product.previewImages.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Preview images
                </p>
                <div className="flex flex-wrap gap-3">
                  {product.previewImages.map((image, index) => (
                    <ProductThumbnail
                      key={`${image.url}-${index}`}
                      image={image}
                      name={`${product.name} preview ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <dl className="grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Digital file
                </dt>
                <dd className="mt-1 break-all font-medium">
                  {product.digitalFile.originalName ?? "File name unavailable"}
                  {product.digitalFile.mimeType ? ` · ${product.digitalFile.mimeType}` : ""}
                  {product.digitalFile.size !== undefined
                    ? ` · ${formatFileSize(product.digitalFile.size)}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Slug
                </dt>
                <dd className="mt-1 break-all font-medium">{product.slug}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Submitted
                </dt>
                <dd className="mt-1 font-medium">{formatDate(product.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Last updated
                </dt>
                <dd className="mt-1 font-medium">{formatDate(product.updatedAt)}</dd>
              </div>
              {product.reviewedBy ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Reviewed by
                  </dt>
                  <dd className="mt-1 break-all font-medium">{product.reviewedBy}</dd>
                </div>
              ) : null}
              {product.reviewedAt ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Reviewed at
                  </dt>
                  <dd className="mt-1 font-medium">{formatDateTime(product.reviewedAt)}</dd>
                </div>
              ) : null}
            </dl>

            {product.status === "REJECTED" && product.rejectionReason ? (
              <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-900">
                <span className="font-semibold">Rejection reason: </span>
                {product.rejectionReason}
              </div>
            ) : null}

            {actionError ? (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {actionError}
              </p>
            ) : null}

            {product.status === "PENDING_REVIEW" ? (
              <div className="space-y-4 border-t pt-5">
                <div className="space-y-2">
                  <label htmlFor="productRejectReason" className="text-sm font-medium">
                    Rejection reason{" "}
                    <span className="text-muted-foreground">(required to reject)</span>
                  </label>
                  <textarea
                    id="productRejectReason"
                    rows={3}
                    maxLength={PRODUCT_REJECTION_REASON_MAX_LENGTH}
                    value={rejectReason}
                    onChange={(event) => onRejectReasonChange(event.target.value)}
                    disabled={isActing}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="Explain what the seller should fix before resubmitting."
                  />
                  <p className="text-xs text-muted-foreground">
                    {rejectReason.length}/{PRODUCT_REJECTION_REASON_MAX_LENGTH} characters
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button type="button" onClick={onRequestApprove} disabled={isActing}>
                    {isActing ? "Saving..." : "Approve product"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={onRequestReject}
                    disabled={isActing || rejectReason.trim() === ""}
                  >
                    Reject product
                  </Button>
                </div>
              </div>
            ) : (
              <p className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
                This product is no longer pending review.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
