"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useState } from "react";

import {
  PRODUCT_STATUSES,
  PRODUCT_STATUS_LABELS,
  type CategoryView,
  type ProductStatus,
  type ProductView,
} from "@pixelmart/shared";

import { ProductListContent, ProductPaginationControls } from "@/components/seller/product-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastNotice } from "@/components/ui/toast";
import { friendlyCategoryError, listActiveCategories } from "@/lib/categories-api";
import {
  INITIAL_PRODUCT_LIST_UI_STATE,
  PRODUCT_LIST_PAGE_SIZE,
  parseProductListStatusFilter,
  productListUiReducer,
} from "@/lib/product-list";
import {
  archiveProduct,
  friendlyProductError,
  listMyProducts,
  type ProductPagination,
} from "@/lib/products-api";
import { useToast } from "@/lib/use-toast";

interface MyProductsViewProps {
  apiBaseUrl: string;
  notice?: "created" | "updated" | null;
}

export function MyProductsView({
  apiBaseUrl,
  notice = null,
}: MyProductsViewProps): React.JSX.Element {
  const router = useRouter();
  const { toast, showToast, dismissToast } = useToast();
  const [listState, dispatchList] = useReducer(productListUiReducer, INITIAL_PRODUCT_LIST_UI_STATE);

  const [products, setProducts] = useState<ProductView[]>([]);
  const [pagination, setPagination] = useState<ProductPagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoriesRefreshKey, setCategoriesRefreshKey] = useState(0);

  const [pendingArchive, setPendingArchive] = useState<ProductView | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) {
      return;
    }

    showToast(
      "success",
      notice === "created"
        ? "Product created and submitted for review."
        : "Product updated successfully.",
    );
    router.replace("/dashboard/seller/products", { scroll: false });
  }, [notice, router, showToast]);

  useEffect(() => {
    let active = true;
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
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, categoriesRefreshKey]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    listMyProducts(apiBaseUrl, {
      page: listState.page,
      limit: PRODUCT_LIST_PAGE_SIZE,
      ...(listState.status ? { status: listState.status } : {}),
    })
      .then((result) => {
        if (!active) {
          return;
        }

        setProducts(result.products);
        setPagination(result.pagination);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setProducts([]);
        setPagination(null);
        setLoadError(friendlyProductError(error));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, listState.page, listState.status, refreshKey]);

  const categoryNames = useMemo(() => {
    const names: Record<string, string> = {};
    for (const category of categories) {
      names[category.id] = category.name;
    }
    return names;
  }, [categories]);

  const handleStatusChange = useCallback((value: string): void => {
    dispatchList({ type: "status-changed", status: parseProductListStatusFilter(value) });
  }, []);

  const handleClearFilter = useCallback((): void => {
    dispatchList({ type: "status-changed", status: "" });
  }, []);

  const handlePageChange = useCallback((page: number): void => {
    dispatchList({ type: "page-changed", page });
  }, []);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleArchiveRequest = useCallback((product: ProductView): void => {
    setPendingArchive(product);
  }, []);

  const handleArchiveCancel = useCallback((): void => {
    if (archivingId) {
      return;
    }
    setPendingArchive(null);
  }, [archivingId]);

  const handleArchiveConfirm = useCallback(async (): Promise<void> => {
    if (!pendingArchive) {
      return;
    }

    const product = pendingArchive;
    setArchivingId(product.id);

    try {
      const result = await archiveProduct(apiBaseUrl, product.id);
      showToast("success", `"${result.product.name}" was archived.`);
      setPendingArchive(null);

      if (products.length === 1 && listState.page > 1) {
        dispatchList({ type: "page-decremented" });
      } else {
        setRefreshKey((current) => current + 1);
      }
    } catch (error) {
      showToast("error", friendlyProductError(error));
    } finally {
      setArchivingId(null);
    }
  }, [apiBaseUrl, listState.page, pendingArchive, products.length, showToast]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Seller catalogue
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My Products</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Review product status, update listing details, and archive products you no longer want
            to manage.
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/dashboard/seller/products/add">Add Product</Link>
        </Button>
      </div>

      {categoryError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Category names could not be loaded. {categoryError}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setCategoriesRefreshKey((current) => current + 1)}
          >
            Retry categories
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="text-xl">Product library</CardTitle>
              <CardDescription>Products are sorted by newest first.</CardDescription>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="productStatusFilter"
                className="text-xs font-medium text-muted-foreground"
              >
                Filter by status
              </label>
              <select
                id="productStatusFilter"
                value={listState.status}
                onChange={(event) => handleStatusChange(event.target.value)}
                disabled={isLoading}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 sm:w-52"
              >
                <option value="">All statuses</option>
                {PRODUCT_STATUSES.map((status: ProductStatus) => (
                  <option key={status} value={status}>
                    {PRODUCT_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <ProductListContent
            products={products}
            categoryNames={categoryNames}
            isLoading={isLoading}
            error={loadError}
            hasStatusFilter={listState.status !== ""}
            busyProductId={archivingId}
            onRetry={handleRetry}
            onClearFilter={handleClearFilter}
            onArchive={handleArchiveRequest}
          />
          <ProductPaginationControls
            pagination={pagination}
            isLoading={isLoading}
            onPageChange={handlePageChange}
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={pendingArchive !== null}
        title={pendingArchive ? `Archive "${pendingArchive.name}"?` : "Archive product?"}
        description="Archiving removes this product from active management. Archived products cannot be edited or restored from this page."
        confirmLabel="Archive product"
        busyLabel="Archiving..."
        isBusy={archivingId !== null}
        onConfirm={() => void handleArchiveConfirm()}
        onCancel={handleArchiveCancel}
      />

      <ToastNotice toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
