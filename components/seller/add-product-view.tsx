"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { CategoryView, ProductView } from "@pixelmart/shared";

import { ProductForm } from "@/components/seller/product-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ToastNotice } from "@/components/ui/toast";
import { friendlyCategoryError, listActiveCategories } from "@/lib/categories-api";
import { useToast } from "@/lib/use-toast";

interface AddProductViewProps {
  apiBaseUrl: string;
}

export function AddProductView({ apiBaseUrl }: AddProductViewProps): React.JSX.Element {
  const router = useRouter();
  const { toast, showToast, dismissToast } = useToast();
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoadingCategories(true);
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
      })
      .finally(() => {
        if (active) {
          setIsLoadingCategories(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, refreshKey]);

  const handleSaved = useCallback(
    (_product: ProductView, message: string): void => {
      showToast("success", message);
      router.push("/dashboard/seller/products?created=1");
    },
    [router, showToast],
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/dashboard/seller/products"
          className="text-sm font-medium text-primary transition hover:underline"
        >
          ← Back to My Products
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          Seller catalogue
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Add Product</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Add your product details, upload images, and provide digital file metadata, pricing, and
          tags. New products are submitted for admin review.
        </p>
      </div>

      {isLoadingCategories ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
          <p className="text-center text-sm text-muted-foreground">Loading active categories...</p>
        </div>
      ) : categoryError ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Categories could not be loaded</CardTitle>
            <CardDescription>
              The category dropdown needs the active catalogue categories. {categoryError}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" onClick={() => setRefreshKey((current) => current + 1)}>
              Try again
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/seller/products">Back to My Products</Link>
            </Button>
          </CardContent>
        </Card>
      ) : categories.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">No active categories available</CardTitle>
            <CardDescription>
              An administrator needs to create an active product category before you can add a
              product.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard/seller/products">Back to My Products</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ProductForm
          apiBaseUrl={apiBaseUrl}
          mode="create"
          categories={categories}
          onSaved={handleSaved}
          onNotify={showToast}
        />
      )}

      <ToastNotice toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
