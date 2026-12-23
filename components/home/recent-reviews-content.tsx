"use client";

import Link from "next/link";
import { useState } from "react";

import type { RecentReviewView } from "@pixelmart/shared";

import { reviewDate, reviewRatingLabel } from "@/components/reviews/review-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Homepage cards show a small, bounded number of recent reviews. */
export const RECENT_REVIEWS_DISPLAY_LIMIT = 4;

export function recentReviewProductName(review: RecentReviewView): string {
  return review.productName?.trim() || review.product?.name?.trim() || "PixelMart product";
}

export function recentReviewBuyerName(review: RecentReviewView): string {
  return review.buyerName?.trim() || "Verified buyer";
}

function RecentReviewThumbnail({
  review,
  productName,
}: {
  review: RecentReviewView;
  productName: string;
}): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  const thumbnail = review.product?.thumbnail;
  const showImage = Boolean(thumbnail?.url) && !failed;

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-muted/40">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- public product images can use hosts such as ImgBB.
        <img
          src={thumbnail?.url}
          alt={thumbnail?.alt?.trim() || `${productName} thumbnail`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center text-4xl font-semibold text-muted-foreground"
          aria-label={`${productName} thumbnail placeholder`}
        >
          {productName.trim().charAt(0).toUpperCase() || "P"}
        </span>
      )}
    </div>
  );
}

export function RecentReviewCard({ review }: { review: RecentReviewView }): React.JSX.Element {
  const productName = recentReviewProductName(review);
  const buyerName = recentReviewBuyerName(review);
  const productHref = `/explore/${review.productId}`;
  const safeRating = Math.min(5, Math.max(0, review.rating));

  return (
    <li data-review-id={review.id}>
      <Card className="group flex h-full flex-col overflow-hidden transition hover:border-electric/40 hover:shadow-md">
        <Link href={productHref} aria-label={`View ${productName}`} className="block">
          <RecentReviewThumbnail
            key={review.product?.thumbnail?.url ?? ""}
            review={review}
            productName={productName}
          />
        </Link>
        <CardContent className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              {reviewRatingLabel(review.rating)}
            </p>
            <div aria-label={`${review.rating} stars`} className="text-sm font-bold text-amber-600">
              {"★".repeat(safeRating)}
              <span className="text-muted-foreground">{"★".repeat(5 - safeRating)}</span>
            </div>
          </div>

          <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{review.comment}</p>

          <div className="mt-auto space-y-1 border-t pt-3">
            <p className="text-sm font-semibold">{buyerName}</p>
            <p className="text-xs text-muted-foreground">{reviewDate(review.createdAt)}</p>
            <p className="text-sm">
              <Link
                href={productHref}
                className="font-medium text-electric hover:underline"
              >
                {productName}
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

interface RecentReviewsGridProps {
  reviews: RecentReviewView[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function RecentReviewsGrid({
  reviews,
  isLoading,
  error,
  onRetry,
}: RecentReviewsGridProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: RECENT_REVIEWS_DISPLAY_LIMIT }, (_, index) => (
            <div key={index} className="overflow-hidden rounded-lg border bg-card">
              <div className="aspect-[4/3] animate-pulse bg-muted/60" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-muted" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-6 w-24 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-muted-foreground">Loading recent reviews...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p role="alert" className="text-sm font-semibold text-destructive">
              We couldn&apos;t load recent reviews.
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

  if (reviews.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <h3 className="text-lg font-semibold">No recent reviews yet</h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Reviews from verified buyers will appear here as products are purchased and reviewed.
          </p>
          <div className="mt-5">
            <Button asChild variant="outline">
              <Link href="/explore">Explore products</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="Recent reviews"
    >
      {reviews.slice(0, RECENT_REVIEWS_DISPLAY_LIMIT).map((review) => (
        <RecentReviewCard key={review.id} review={review} />
      ))}
    </ul>
  );
}
