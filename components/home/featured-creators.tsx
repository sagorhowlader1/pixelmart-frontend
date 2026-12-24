"use client";

import { useCallback, useEffect, useState } from "react";

import type { PublicCreator } from "@pixelmart/shared";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { friendlyCreatorsError, listFeaturedCreators } from "@/lib/creators-api";

const FEATURED_CREATORS_LIMIT = 6;

function CreatorAvatar({
  creator,
}: {
  creator: PublicCreator;
}): React.JSX.Element {
  if (creator.profileImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- creator-provided image URLs.
      <img
        src={creator.profileImage}
        alt={`${creator.displayName} profile photo`}
        className="h-16 w-16 shrink-0 rounded-full border bg-muted object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <span
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary"
      aria-hidden="true"
    >
      {creator.displayName.slice(0, 1).toUpperCase() || "C"}
    </span>
  );
}

function CreatorCard({ creator }: { creator: PublicCreator }): React.JSX.Element {
  return (
    <AnimatedCard whileInView className="flex h-full flex-col overflow-hidden">
      <CardContent className="flex flex-1 flex-col items-center gap-3 p-6 text-center">
        <CreatorAvatar creator={creator} />
        <p className="line-clamp-1 break-words text-base font-semibold leading-snug">
          {creator.displayName}
        </p>
        <p className="text-sm text-muted-foreground">
          {creator.publishedProductCount}{" "}
          {creator.publishedProductCount === 1 ? "published product" : "published products"}
        </p>
      </CardContent>
    </AnimatedCard>
  );
}

export function FeaturedCreators({ apiBaseUrl }: { apiBaseUrl: string }): React.JSX.Element {
  const [creators, setCreators] = useState<PublicCreator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    listFeaturedCreators(apiBaseUrl, FEATURED_CREATORS_LIMIT)
      .then((result) => {
        if (!active) {
          return;
        }
        setCreators(result.creators);
      })
      .catch((caught: unknown) => {
        if (!active) {
          return;
        }
        setCreators([]);
        setError(friendlyCreatorsError(caught));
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
      aria-labelledby="featured-creators-heading"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20"
    >
      <div className="max-w-2xl">
        <h2
          id="featured-creators-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          Featured Creators
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
          Meet the sellers behind our latest products, ranked by their published listings.
        </p>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div role="status" aria-live="polite" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: FEATURED_CREATORS_LIMIT }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-lg border bg-card">
                <div className="flex flex-col items-center gap-3 p-6">
                  <div className="h-16 w-16 animate-pulse rounded-full bg-muted" />
                  <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p role="alert" className="text-sm font-semibold text-destructive">
                  We couldn&apos;t load featured creators.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{error}</p>
              </div>
              <Button type="button" variant="outline" onClick={handleRetry}>
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : creators.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No featured creators are available right now. Check back soon.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {creators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}