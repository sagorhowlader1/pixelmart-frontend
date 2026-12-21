"use client";

import { useEffect, useState } from "react";

import { isUserRole, type PublicProductSummary } from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductReviews } from "@/components/reviews/product-reviews";
import { authClient } from "@/lib/auth-client";
import { listPublicProducts } from "@/lib/catalog-api";
import { formatProductPrice } from "@/lib/product-list";

interface ProductDetailReviewsViewProps {
  apiBaseUrl: string;
  productId: string;
}

export function ProductDetailReviewsView({
  apiBaseUrl,
  productId,
}: ProductDetailReviewsViewProps): React.JSX.Element {
  const { data: session } = authClient.useSession();
  const [product, setProduct] = useState<PublicProductSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    (async () => {
      let found: PublicProductSummary | null = null;
      let page = 1;
      let totalPages = 1;
      do {
        const result = await listPublicProducts(apiBaseUrl, { page, limit: 100 });
        found = result.products.find((item) => item.id === productId) ?? null;
        totalPages = result.totalPages;
        page += 1;
      } while (!found && page <= totalPages);
      return found;
    })()
      .then((found) => {
        if (!active) return;
        setProduct(found);
        if (!found) {
          setError("This product could not be found.");
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : "The product could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiBaseUrl, productId]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="status" className="text-sm text-muted-foreground">
            Loading product…
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!product) {
    return (
      <Card>
        <CardContent className="p-6">
          <div role="alert" className="text-sm text-destructive">
            {error ?? "This product could not be found."}
          </div>
        </CardContent>
      </Card>
    );
  }

  const discount = product.discountPrice;
  const sessionUser = session?.user
    ? isUserRole(session.user.role)
      ? {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
          role: session.user.role,
          blocked: false,
        }
      : null
    : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{product.name}</CardTitle>
          <CardDescription>{product.shortDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.thumbnail.url}
            alt={product.thumbnail.alt ?? product.name}
            className="w-full max-h-96 rounded-lg object-cover"
          />
          <div className="flex flex-wrap items-center gap-3">
            {discount !== null && discount !== undefined ? (
              <>
                <span className="text-xl font-bold text-emerald-700">
                  {formatProductPrice(discount)}
                </span>
                <span className="text-sm text-muted-foreground line-through">
                  {formatProductPrice(product.regularPrice)}
                </span>
              </>
            ) : (
              <span className="text-xl font-bold">{formatProductPrice(product.regularPrice)}</span>
            )}
            <Badge>{product.fileType}</Badge>
          </div>
          {product.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Product tags">
              {product.tags.map((tag) => (
                <li key={tag} className="rounded-full bg-muted px-2 py-1 text-xs">
                  #{tag}
                </li>
              ))}
            </ul>
          ) : null}
          <Button type="button" disabled>
            Cart checkout
          </Button>
        </CardContent>
      </Card>
      <ProductReviews apiBaseUrl={apiBaseUrl} productId={productId} sessionUser={sessionUser} />
    </div>
  );
}
