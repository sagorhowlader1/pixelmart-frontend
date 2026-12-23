"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import {
  type PublicProductSummary,
} from "@pixelmart/shared";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SectionHeading } from "@/components/shared/section-heading";
import { authClient } from "@/lib/auth-client";
import { getRecommendations, friendlyRecommendationsError } from "@/lib/recommendations-api";

const MAX_QUERY_LENGTH = 500;

interface RecommendationCardProps {
  product: PublicProductSummary;
  explanation: string;
}
export function RecommendationCard({
  product,
  explanation,
}: RecommendationCardProps): React.JSX.Element {
  const discountPrice = product.discountPrice;

  return (
    <li>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-300">
        <div className="aspect-[4/3] w-full overflow-hidden bg-muted/40 relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- remote product thumbnail URLs (e.g. ImgBB) can use arbitrary hosts. */}
            <img
            src={product.thumbnail.url}
            alt={product.thumbnail.alt?.trim() || `${product.name} thumbnail`}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            loading="lazy"
            decoding="async"
          />
          <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-1 text-xs font-medium text-white">
            {product.fileType}
          </span>
        </div>
        <CardContent className="p-4">
          <CardHeader>
            <CardTitle className="text-base line-clamp-2 leading-snug">
              <Link href={`/explore/${product.id}`} className="hover:text-electric hover:underline">
                {product.name}
              </Link>
            </CardTitle>
            <CardDescription>
              {product.shortDescription}
            </CardDescription>
          </CardHeader>
          <div className="mt-3 space-y-2">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Price
                </p>
                <p className="mt-0.5 text-lg font-bold">
                  {discountPrice !== null && discountPrice !== undefined ? (
                    <>
                      <span className="text-emerald-700 font-bold">
                        BDT {discountPrice.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <span className="ml-1 text-sm text-muted-foreground line-through">
                        BDT {product.regularPrice.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </>
                  ) : (
                    <span>BDT {product.regularPrice.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}</span>
                  )}
                </p>
              </div>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {product.fileType}
              </span>
            </div>
            {product.tags.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                {product.tags.slice(0, 3).map((tag) => (
                  <li key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    #{tag}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 pt-3 border-t border-muted/30">
              <p className="text-sm font-medium text-foreground mb-2">Why this matches:</p>
              <p className="text-sm text-slate-600 leading-relaxed">
                {explanation}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full mt-3"
            asChild
          >
            <Link href={`/explore/${product.id}`}>View details</Link>
          </Button>
        </CardContent>
      </Card>
    </li>
  );
}

interface AiRecommendationsLoginPromptProps {
  callbackUrl: string;
}
export function AiRecommendationsLoginPrompt({
  callbackUrl,
}: AiRecommendationsLoginPromptProps): React.JSX.Element {
  return (
    <Card className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6 sm:p-8">
      <CardHeader className="border-b pb-4">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-amber-100 p-2 text-amber-900">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M22 11.08V12a10 10 0 11-5.93-9.126" />
              <path d="M22 4L12 14.01l-3-3" />
            </svg>
          </div>
          <div>
            <CardTitle className="text-sm font-medium">Sign in to get recommendations</CardTitle>
            <CardDescription>
              AI product recommendations are available to signed-in buyers. Sign in to describe
              what you need and receive personalized suggestions.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <Button type="button" size="sm" asChild className="w-auto">
          <a href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Sign in</a>
        </Button>
      </CardContent>
    </Card>
  );
}

interface AiRecommendationsFormProps {
  query: string;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  onQueryChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}
export function AiRecommendationsForm({
  query,
  isLoading,
  error,
  isAuthenticated,
  onQueryChange,
  onSubmit,
}: AiRecommendationsFormProps): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} role="search" aria-label="AI product recommendations search" className="mt-10 max-w-2xl">
      <Card>
        <CardHeader className="border-b pb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <CardTitle className="text-lg">Ask for what you need</CardTitle>
              <CardDescription>
                For example: &quot;modern portfolio template for my business&quot; or &quot;lightroom presets for wedding photography&quot;
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="aiRecommendationQuery" className="block text-xs font-medium text-muted-foreground">
                Describe what you&#39;re looking for
              </label>
              <Input
                id="aiRecommendationQuery"
                type="text"
                maxLength={MAX_QUERY_LENGTH}
                placeholder="I need a modern portfolio template for my business..."
                value={query}
                onChange={onQueryChange}
                disabled={isLoading}
              />
            </div>
            <Button type="submit" disabled={isLoading || !query.trim() || !isAuthenticated} className="w-full sm:w-auto">
              {isLoading ? "Finding products…" : "Find products"}
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
        </CardContent>
      </Card>
    </form>
  );
}

interface AiRecommendationsResultsProps {
  query: string;
  recommendations: Array<{ product: PublicProductSummary; explanation: string }>;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}
export function AiRecommendationsResults({
  query,
  recommendations,
  isLoading,
  error,
  onRetry,
}: AiRecommendationsResultsProps): React.JSX.Element {
  return (
    <div className="mt-10">
      {isLoading && (
        <div role="status" aria-live="polite" className="space-y-4">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_: unknown, index: number) => (
              <div key={index} className="overflow-hidden rounded-lg border bg-card">
                <div className="aspect-[4/3] animate-pulse bg-muted/60" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-5 w-full animate-pulse rounded bg-muted" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            Finding matching products…
          </p>
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p role="alert" className="text-sm font-semibold text-destructive">
                We couldn&#39;t complete your recommendation request.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            </div>
            <Button type="button" variant="outline" onClick={onRetry} disabled={isLoading}>
              Try again
            </Button>
          </CardContent>
        </Card>
      )}

      {recommendations.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">
              Recommendations for &quot;{query}&quot;
            </h3>
            <p className="text-sm text-muted-foreground">
              {recommendations.length} product{recommendations.length === 1 ? "" : "s"} found
            </p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="AI recommendations">
            {recommendations.map((item) => (
              <li key={item.product.id}>
                <RecommendationCard product={item.product} explanation={item.explanation} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {recommendations.length === 0 && !isLoading && !error && query.trim() && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-electric/10 text-electric">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M22 11.08V12a10 10 0 11-5.93-9.126" />
                <path d="M22 4L12 14.01l-3-3" />
              </svg>
            </div>
            <h2 className="mt-4 text-lg font-semibold">No matching products found</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Try describing what you need differently — different keywords, a broader category, or a simpler description may help.
            </p>
            <div className="mt-5">
              <Button type="button" variant="outline" onClick={onRetry} disabled={isLoading}>
                Try again
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface AiRecommendationsProps {
  apiBaseUrl: string;
}

export function AiRecommendations({
  apiBaseUrl,
}: AiRecommendationsProps): React.JSX.Element {
  const { data: session } = authClient.useSession();
  const [query, setQuery] = useState("");
  const [recommendations, setRecommendations] = useState<
    Array<{ product: PublicProductSummary; explanation: string }>
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const isAuthenticated = Boolean(session);
  const isBuyer = Boolean(session?.user.role === "buyer");
  const trimmedQueryValue = query.trim();

  const fetchRecommendations = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await getRecommendations(apiBaseUrl, trimmedQueryValue);
      if (!controller.signal.aborted) {
        setRecommendations(result.recommendations);
      }
    } catch (caughtError: unknown) {
      if (!controller.signal.aborted) {
        setError(friendlyRecommendationsError(caughtError));
        setRecommendations([]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [apiBaseUrl, trimmedQueryValue]);

  const handleQueryChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>): void => {
      setQuery(event.target.value);
      setError(null);
    },
    [],
  );

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();

      if (!trimmedQueryValue) {
        setError("Please describe what you're looking for.");
        return;
      }

      if (!isAuthenticated) {
        setError("Sign in to receive AI-powered product recommendations.");
        return;
      }

      if (!isBuyer) {
        setError("Only Buyer accounts can use AI recommendations.");
        return;
      }

      await fetchRecommendations();
    },
    [trimmedQueryValue, isAuthenticated, isBuyer, fetchRecommendations],
  );

  const handleRetry = useCallback((): void => {
    if (query.trim()) {
      void fetchRecommendations();
    }
  }, [query, fetchRecommendations]);

  return (
    <section id="ai-recommendations" aria-label="AI product recommendations" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="AI recommendations"
        title="Describe what you need"
        description="Tell us what you're looking for in your own words, and we'll suggest matching products from the PixelMart marketplace."
      />

      {!isAuthenticated && <AiRecommendationsLoginPrompt callbackUrl="/" />}

      {isAuthenticated && (
        <AiRecommendationsForm
          query={query}
          isLoading={isLoading}
          error={error}
          isAuthenticated={isAuthenticated}
          onQueryChange={handleQueryChange}
          onSubmit={handleSubmit}
        />
      )}

      {(recommendations.length > 0 || isLoading || error) && (
        <AiRecommendationsResults
          query={query}
          recommendations={recommendations}
          isLoading={isLoading}
          error={error}
          onRetry={handleRetry}
        />
      )}
    </section>
  );
}
