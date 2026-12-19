"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { CategoryView, ProductView } from "@pixelmart/shared";

import { ProductForm } from "@/components/seller/product-form";
import { ProductStatusBadge } from "@/components/seller/product-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ToastNotice } from "@/components/ui/toast";
import { friendlyCategoryError, listActiveCategories } from "@/lib/categories-api";
import { formatProductDate } from "@/lib/product-list";
import { friendlyProductError, getMyProduct, ProductApiError } from "@/lib/products-api";
import { useToast } from "@/lib/use-toast";

interface EditProductViewProps {
  apiBaseUrl: string;
  productId: string;
}

export function EditProductView({
  apiBaseUrl,
  productId,
}: EditProductViewProps): React.JSX.Element {
  const router = useRouter();
  const { toast, showToast, dismissToast } = useToast();
  const [product, setProduct] = useState<ProductView | null>(null);
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setNotFound(false);

    async function load(): Promise<void> {
      try {
        const productResult = await getMyProduct(apiBaseUrl, productId);
        if (!active) {
          return;
        }

        setProduct(productResult.product);

        try {
          const categoriesResult = await listActiveCategories(apiBaseUrl);
          if (!active) {
            return;
          }

          setCategories(
            [...categoriesResult.categories].sort((left, right) =>
              left.name.localeCompare(right.name),
            ),
          );
        } catch (error) {
          if (!active) {
            return;
          }

          setLoadError(`Categories could not be loaded. ${friendlyCategoryError(error)}`);
        }
      } catch (error) {
        if (!active) {
          return;
        }

        if (
          error instanceof ProductApiError &&
          (error.code === "PRODUCT_NOT_FOUND" || error.code === "INVALID_ID")
        ) {
          setNotFound(true);
        } else {
          setLoadError(friendlyProductError(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [apiBaseUrl, productId, refreshKey]);

  const handleSaved = useCallback(
    (_savedProduct: ProductView, message: string): void => {
      showToast("success", message);
      router.push("/dashboard/seller/products?updated=1");
    },
    [router, showToast],
  );

  if (isLoading) {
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
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Edit Product</h1>
        </div>
        <div role="status" aria-live="polite" className="space-y-3">
          <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
          <p className="text-center text-sm text-muted-foreground">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Link
            href="/dashboard/seller/products"
            className="text-sm font-medium text-primary transition hover:underline"
          >
            ← Back to My Products
          </Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Edit Product</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Product not found</CardTitle>
            <CardDescription>
              This product does not exist or is not owned by your seller account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard/seller/products">Back to My Products</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Link
            href="/dashboard/seller/products"
            className="text-sm font-medium text-primary transition hover:underline"
          >
            ← Back to My Products
          </Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Edit Product</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Product could not be loaded</CardTitle>
            <CardDescription>
              {loadError ?? "The product details are unavailable. Try again."}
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
      </div>
    );
  }

  if (product.status === "ARCHIVED") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Link
            href="/dashboard/seller/products"
            className="text-sm font-medium text-primary transition hover:underline"
          >
            ← Back to My Products
          </Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Edit Product</h1>
        </div>
        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle className="text-xl">{product.name}</CardTitle>
              <ProductStatusBadge status={product.status} />
            </div>
            <CardDescription>Last updated {formatProductDate(product.updatedAt)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900">
              This product is archived and cannot be edited. Archived products are read-only in the
              seller dashboard.
            </div>
            <Button asChild variant="outline">
              <Link href="/dashboard/seller/products">Back to My Products</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Edit Product</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Update details for {product.name}. Last updated {formatProductDate(product.updatedAt)}
              .
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Current status
            </span>
            <ProductStatusBadge status={product.status} />
          </div>
        </div>
      </div>

      {product.status === "REJECTED" ? (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-4">
          <p className="text-sm font-semibold text-rose-800">Rejection reason</p>
          <p className="mt-1 text-sm text-rose-900">
            {product.rejectionReason?.trim() || "No rejection reason was provided by the admin."}
          </p>
          <p className="mt-2 text-xs text-rose-800">
            Updating important product details resubmits the product for review.
          </p>
        </div>
      ) : (
        <div className="rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
          Important updates may return this product to Pending Review and clear any previous
          rejection reason. Status changes are controlled by the server.
        </div>
      )}

      <ProductForm
        key={product.id}
        apiBaseUrl={apiBaseUrl}
        mode="edit"
        categories={categories}
        initialProduct={product}
        onSaved={handleSaved}
        onNotify={showToast}
      />

      <ToastNotice toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
