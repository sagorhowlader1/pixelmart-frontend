"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  DEFAULT_USER_ROLE,
  isUserRole,
  productRejectSchema,
  type AdminProductSummary,
  type AdminProductView,
} from "@pixelmart/shared";

import {
  PendingProductListPanel,
  ProductReviewDetailPanel,
} from "@/components/admin/product-review-content";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  approveAdminProduct,
  friendlyAdminProductError,
  getAdminProduct,
  listPendingAdminProducts,
  rejectAdminProduct,
} from "@/lib/admin-products-api";
import { authClient } from "@/lib/auth-client";
import type { ProductPagination } from "@/lib/products-api";

const ADMIN_PRODUCT_PAGE_SIZE = 10;

interface PendingAction {
  type: "approve" | "reject";
  productId: string;
  productName: string;
  reason?: string;
}

interface ProductModerationProps {
  apiBaseUrl: string;
}

export function ProductModeration({ apiBaseUrl }: ProductModerationProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [products, setProducts] = useState<AdminProductSummary[]>([]);
  const [pagination, setPagination] = useState<ProductPagination | null>(null);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [detail, setDetail] = useState<AdminProductView | null>(null);
  const [detailRetryKey, setDetailRetryKey] = useState(0);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [rejectReason, setRejectReason] = useState("");
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/products")}`);
      return;
    }

    if (role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, role, router]);

  useEffect(() => {
    if (isPending || role !== "admin") {
      return;
    }

    let active = true;
    setIsLoadingList(true);
    setListError(null);

    listPendingAdminProducts(apiBaseUrl, { page, limit: ADMIN_PRODUCT_PAGE_SIZE })
      .then((result) => {
        if (!active) {
          return;
        }

        setProducts(result.products);
        setPagination(result.pagination);
        setSelectedId((current) =>
          result.products.some((product) => product.id === current)
            ? current
            : (result.products[0]?.id ?? null),
        );
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setProducts([]);
        setPagination(null);
        setSelectedId(null);
        setDetail(null);
        setListError(friendlyAdminProductError(error));
      })
      .finally(() => {
        if (active) {
          setIsLoadingList(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, isPending, role, page, refreshKey]);

  useEffect(() => {
    if (isPending || role !== "admin") {
      return;
    }

    if (!selectedId) {
      setDetail(null);
      setDetailError(null);
      setIsLoadingDetail(false);
      return;
    }

    let active = true;
    setIsLoadingDetail(true);
    setDetailError(null);

    getAdminProduct(apiBaseUrl, selectedId)
      .then((result) => {
        if (!active) {
          return;
        }

        setDetail(result.product);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setDetail(null);
        setDetailError(friendlyAdminProductError(error));
      })
      .finally(() => {
        if (active) {
          setIsLoadingDetail(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, detailRetryKey, isPending, role, selectedId]);

  const handleSelect = useCallback((id: string): void => {
    setSelectedId(id);
    setDetail(null);
    setRejectReason("");
    setActionError(null);
    setSuccessMessage(null);
  }, []);

  const handlePageChange = useCallback((nextPage: number): void => {
    setPage(Math.max(1, nextPage));
    setSelectedId(null);
    setDetail(null);
    setRejectReason("");
    setActionError(null);
    setSuccessMessage(null);
  }, []);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleDetailRetry = useCallback((): void => {
    setDetailRetryKey((current) => current + 1);
  }, []);

  function handleRequestApprove(): void {
    if (!detail || detail.status !== "PENDING_REVIEW") {
      return;
    }

    setActionError(null);
    setSuccessMessage(null);
    setPendingAction({ type: "approve", productId: detail.id, productName: detail.name });
  }

  function handleRequestReject(): void {
    if (!detail || detail.status !== "PENDING_REVIEW") {
      return;
    }

    setActionError(null);
    setSuccessMessage(null);

    const parsed = productRejectSchema.safeParse({ reason: rejectReason });
    if (!parsed.success) {
      setActionError(parsed.error.issues[0]?.message ?? "Enter a rejection reason.");
      return;
    }

    setPendingAction({
      type: "reject",
      productId: detail.id,
      productName: detail.name,
      reason: parsed.data.reason,
    });
  }

  async function handleConfirmAction(): Promise<void> {
    if (!pendingAction) {
      return;
    }

    setIsActing(true);
    setActionError(null);

    try {
      const result =
        pendingAction.type === "approve"
          ? await approveAdminProduct(apiBaseUrl, pendingAction.productId)
          : await rejectAdminProduct(
              apiBaseUrl,
              pendingAction.productId,
              pendingAction.reason ?? "",
            );

      setSuccessMessage(
        pendingAction.type === "approve"
          ? `"${result.product.name}" was approved and published.`
          : `"${result.product.name}" was rejected.`,
      );
      setRejectReason("");
      setPendingAction(null);

      if (products.length === 1 && page > 1) {
        setSelectedId(null);
        setDetail(null);
        setPage((current) => Math.max(1, current - 1));
      } else {
        setSelectedId(null);
        setDetail(null);
        setRefreshKey((current) => current + 1);
      }
    } catch (error) {
      setActionError(friendlyAdminProductError(error));
      setPendingAction(null);
    } finally {
      setIsActing(false);
    }
  }

  function handleCancelConfirm(): void {
    if (isActing) {
      return;
    }
    setPendingAction(null);
  }

  if (isPending || role !== "admin") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  const isApproveAction = pendingAction?.type === "approve";

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          Admin review
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Product moderation</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Review seller-submitted products, approve them for publication, or reject them with a
          reason.
        </p>
      </div>

      {successMessage ? (
        <p
          role="status"
          className="mb-6 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700"
        >
          {successMessage}
        </p>
      ) : null}

      <div className="mb-6 flex justify-end">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleRetry}
          disabled={isLoadingList}
        >
          {isLoadingList ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <PendingProductListPanel
          products={products}
          pagination={pagination}
          isLoading={isLoadingList}
          error={listError}
          selectedId={selectedId}
          onSelect={handleSelect}
          onRetry={handleRetry}
          onPageChange={handlePageChange}
        />

        <ProductReviewDetailPanel
          product={detail}
          isLoading={isLoadingDetail}
          error={detailError}
          isActing={isActing}
          rejectReason={rejectReason}
          actionError={actionError}
          onRejectReasonChange={setRejectReason}
          onRequestApprove={handleRequestApprove}
          onRequestReject={handleRequestReject}
          onRetry={handleDetailRetry}
        />
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction
            ? isApproveAction
              ? `Approve "${pendingAction.productName}"?`
              : `Reject "${pendingAction.productName}"?`
            : "Confirm review action"
        }
        description={
          pendingAction
            ? isApproveAction
              ? "Approving publishes this product to the PixelMart marketplace."
              : `This product will be marked as rejected with the reason: "${pendingAction.reason ?? ""}"`
            : ""
        }
        confirmLabel={isApproveAction ? "Approve product" : "Reject product"}
        busyLabel={isApproveAction ? "Approving..." : "Rejecting..."}
        confirmVariant={isApproveAction ? "default" : "destructive"}
        isBusy={isActing}
        onConfirm={() => void handleConfirmAction()}
        onCancel={handleCancelConfirm}
      />
    </div>
  );
}
