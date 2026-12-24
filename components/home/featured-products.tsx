"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { type CategoryView, type PublicProductSummary } from "@pixelmart/shared";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { reviewRatingLabel } from "@/components/reviews/review-ui";
import { listActiveCategories } from "@/lib/categories-api";
import { formatProductPrice } from "@/lib/product-list";
import { listPublicProducts } from "@/lib/catalog-api";

interface ProductRating {
  averageRating: number | null;
  total: number;
}

interface FeaturedProductsProps {
  apiBaseUrl: string;
}

const FEATURED_PRODUCT_LIMIT = 6;

/** Fetch a single product's review summary (average rating + review count). */
async function fetchProductRating(
  apiBaseUrl: string,
  productId: string,
): Promise<ProductRating> {
  const response = await fetch(
    `${apiBaseUrl}/api/reviews/products/${encodeURIComponent(productId)}/summary`,
    { cache: "no-store", headers: { Accept: "application/json" } },
  );

  if (!response.ok) {
    return { averageRating: null, total: 0 };
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: { averageRating?: number | null; total?: number };
  };

  const summary = payload?.data;
  return {
    averageRating: typeof summary?.averageRating === "number" ? summary.averageRating : null,
    total: typeof summary?.total === "number" ? summary.total : 0,
  };
}

function FeaturedProductCard({
  product,
  categoryName,
  rating,
}: {
  product: PublicProductSummary;
  categoryName: string;
  rating: ProductRating | null;
}): React.JSX.Element {
  const discountPrice = product.discountPrice;
  const hasDiscount = discountPrice !== null && discountPrice !== undefined && discountPrice < product.regularPrice;

  return (
    <AnimatedCard whileInView className="flex h-full flex-col overflow-hidden">
      <Link
        href={`/explore/${product.id}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`View details for ${product.name}`}
      >
        <div className="aspect-[4/3] w-full overflow-hidden bg-muted/40">
          {product.thumbnail?.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- public product images can use hosts such as ImgBB.
            <img
              src={product.thumbnail.url}
              alt={product.thumbnail.alt?.trim() || `${product.name} thumbnail`}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              loading="lazy"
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
      </Link>

      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1.5">
          <Badge className="border-slate-200 bg-muted text-slate-600">{categoryName}</Badge>
          <h3 className="line-clamp-2 break-words text-base font-semibold leading-snug">
            <Link href={`/explore/${product.id}`} className="hover:text-electric hover:underline">
              {product.name}
            </Link>
          </h3>
          {product.sellerName ? (
            <p className="line-clamp-1 text-sm text-muted-foreground">
              Sold by {product.sellerName}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm" aria-label="Rating">
          <span className="text-amber-600" aria-hidden="true">
            {"★".repeat(Math.round(rating?.averageRating ?? 0))}
            <span className="text-muted-foreground">
              {"★".repeat(Math.max(0, 5 - Math.round(rating?.averageRating ?? 0)))}
            </span>
          </span>
          <span className="text-muted-foreground">
            {rating?.averageRating !== null && rating?.averageRating !== undefined
              ? `${rating.averageRating.toFixed(1)} (${rating.total ?? 0})`
              : "No reviews yet"}
          </span>
          <span className="sr-only">{reviewRatingLabel(rating?.averageRating ?? 0)}</span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 border-t pt-3">
          <p className="flex flex-wrap items-baseline gap-2">
            {hasDiscount ? (
              <>
                <span className="text-lg font-bold text-emerald-700">
                  {formatProductPrice(discountPrice)}
                </span>
                <span className="text-sm text-muted-foreground line-through">
                  {formatProductPrice(product.regularPrice)}
                </span>
              </>
            ) : (
              <span className="text-lg font-bold">{formatProductPrice(product.regularPrice)}</span>
            )}
          </p>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="shrink-0"
            aria-label={`View details for ${product.name}`}
          >
            <Link href={`/explore/${product.id}`}>View Details</Link>
          </Button>
        </div>
      </CardContent>
    </AnimatedCard>
  );
}

export function FeaturedProducts({ apiBaseUrl }: FeaturedProductsProps): React.JSX.Element {
  const [products, setProducts] = useState<PublicProductSummary[]>([]);
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [ratings, setRatings] = useState<Record<string, ProductRating>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      setIsLoading(true);
      setError(null);

      try {
        const [result, categories] = await Promise.all([
          listPublicProducts(apiBaseUrl, { limit: FEATURED_PRODUCT_LIMIT, sort: "newest" }),
          listActiveCategories(apiBaseUrl),
        ]);

        if (!active) {
          return;
        }

        setProducts(result.products);
        setCategoryNames(
          Object.fromEntries(categories.categories.map((category: CategoryView) => [category.id, category.name])),
        );

        // Fetch per-product average ratings in parallel (existing public summary endpoint).
        const ratingEntries = await Promise.all(
          result.products.map(async (product) => {
            const rating = await fetchProductRating(apiBaseUrl, product.id);
            return [product.id, rating] as const;
          }),
        );

        if (!active) {
          return;
        }

        setRatings(Object.fromEntries(ratingEntries));
        setIsLoading(false);
      } catch (caught) {
        if (!active) {
          return;
        }
        setError(caught instanceof Error ? caught.message : "We couldn't load featured products.");
        setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [apiBaseUrl]);

  return (
    <section aria-labelledby="featured-products-heading" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-2xl">
        <h2
          id="featured-products-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          Featured Products
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
          A curated selection of our latest published digital products, ready to download.
        </p>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div role="status" aria-live="polite" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: FEATURED_PRODUCT_LIMIT }, (_, index) => (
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
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p role="alert" className="text-sm font-semibold text-destructive">
                  We couldn&apos;t load featured products.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{error}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  // Re-run the effect by toggling a reload key via location is not ideal;
                  // encourage browsing the full catalog instead.
                }}
              >
                Browse all products
              </Button>
            </CardContent>
          </Card>
        ) : products.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No featured products are available right now. Check back soon or explore the full
              catalog.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <FeaturedProductCard
                key={product.id}
                product={product}
                categoryName={categoryNames[product.categoryId] ?? "Uncategorized"}
                rating={ratings[product.id] ?? null}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 flex justify-center">
        <Button asChild variant="outline">
          <Link href="/explore">View All Products</Link>
        </Button>
      </div>
    </section>
  );
}