"use client";

import { useCallback, useEffect, useState } from "react";

import { RECENT_REVIEW_DEFAULT_LIMIT, type RecentReviewView } from "@pixelmart/shared";

import { RecentReviewsGrid } from "@/components/home/recent-reviews-content";
import { SectionHeading } from "@/components/shared/section-heading";
import { friendlyReviewsError, listRecentPublicReviews } from "@/lib/reviews-api";

interface RecentReviewsProps {
  apiBaseUrl: string;
}

export function RecentReviews({ apiBaseUrl }: RecentReviewsProps): React.JSX.Element {
  const [reviews, setReviews] = useState<RecentReviewView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    listRecentPublicReviews(apiBaseUrl, RECENT_REVIEW_DEFAULT_LIMIT)
      .then((result) => {
        if (!active) {
          return;
        }

        setReviews(result.reviews);
      })
      .catch((caughtError: unknown) => {
        if (!active) {
          return;
        }

        setReviews([]);
        setError(friendlyReviewsError(caughtError));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, refreshKey]);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  return (
    <section
      id="recent-reviews"
      aria-label="Recent reviews"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <SectionHeading
        eyebrow="Recent reviews"
        title="What buyers are saying"
        description="Fresh feedback from verified buyers on published PixelMart products."
      />
      <div className="mt-10">
        <RecentReviewsGrid
          reviews={reviews}
          isLoading={isLoading}
          error={error}
          onRetry={handleRetry}
        />
      </div>
    </section>
  );
}
