"use client";

import { useCallback, useEffect, useState } from "react";

import { reviewCreateSchema, type AuthenticatedUser } from "@pixelmart/shared";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReviewForm, ReviewList } from "@/components/reviews/review-ui";
import { getOrders } from "@/lib/orders-api";
import {
  createReview,
  deleteReview,
  friendlyReviewsError,
  getPublicReviewSummary,
  listBuyerReviews,
  listPublicProductReviews,
  updateReview,
  type ReviewApiRecord,
  type ReviewSummary,
} from "@/lib/reviews-api";

interface ProductReviewsProps {
  apiBaseUrl: string;
  productId: string;
  sessionUser: AuthenticatedUser | null;
}

export function ProductReviews({
  apiBaseUrl,
  productId,
  sessionUser,
}: ProductReviewsProps): React.JSX.Element {
  const [reviews, setReviews] = useState<ReviewApiRecord[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    averageRating: null,
    total: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eligible, setEligible] = useState(false);
  const [ownedReview, setOwnedReview] = useState<ReviewApiRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [reviewPage, reviewSummary] = await Promise.all([
        listPublicProductReviews(apiBaseUrl, productId, { page: 1, limit: 12 }),
        getPublicReviewSummary(apiBaseUrl, productId),
      ]);
      setReviews(reviewPage.reviews);
      setSummary(reviewSummary);

      if (sessionUser?.role === "buyer") {
        const [orders, buyerReviews] = await Promise.all([
          getOrders(apiBaseUrl, { page: 1, limit: 100 }),
          listBuyerReviews(apiBaseUrl, { page: 1, limit: 100, productId }),
        ]);
        const purchased = orders.orders.some(
          (order) =>
            order.paymentStatus === "PAID" &&
            order.orderStatus === "COMPLETED" &&
            order.items.some((item) => item.productId === productId),
        );
        setEligible(purchased);
        setOwnedReview(
          buyerReviews.reviews.find(
            (review) => review.productId === productId && review.status !== "REMOVED",
          ) ?? null,
        );
      } else {
        setEligible(false);
        setOwnedReview(null);
      }
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl, productId, sessionUser]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitCreate(data: unknown): Promise<void> {
    const parsed = reviewCreateSchema.safeParse(data);
    if (!parsed.success) {
      setActionError(parsed.error.issues[0]?.message ?? "Check the review fields.");
      return;
    }
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await createReview(apiBaseUrl, parsed.data);
      setShowCreate(false);
      setActionSuccess("Review submitted successfully.");
      await load();
    } catch (caught) {
      setActionError(friendlyReviewsError(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitUpdate(data: unknown): Promise<void> {
    if (!ownedReview) return;
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await updateReview(apiBaseUrl, ownedReview.id, data as { rating: number; comment: string });
      setEditing(false);
      setActionSuccess("Review updated successfully.");
      await load();
    } catch (caught) {
      setActionError(friendlyReviewsError(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!ownedReview) return;
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await deleteReview(apiBaseUrl, ownedReview.id);
      setPendingDelete(false);
      setActionSuccess("Review deleted successfully.");
      await load();
    } catch (caught) {
      setActionError(friendlyReviewsError(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="status" className="text-sm text-muted-foreground">
            Loading reviews…
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Reviews</CardTitle>
        <CardDescription>
          {summary.averageRating !== null
            ? `${summary.averageRating.toFixed(1)} average · ${summary.total} ${
                summary.total === 1 ? "review" : "reviews"
              }`
            : "No ratings yet"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}
        {actionError ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {actionError}
          </div>
        ) : null}
        {actionSuccess ? (
          <div
            role="status"
            className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-800"
          >
            {actionSuccess}
          </div>
        ) : null}

        {sessionUser?.role === "buyer" && eligible && !ownedReview && !showCreate ? (
          <Button type="button" onClick={() => setShowCreate(true)}>
            Write a review
          </Button>
        ) : null}

        {showCreate && (
          <ReviewForm
            productId={productId}
            isSubmitting={isSubmitting}
            error={actionError}
            onSubmit={(data) => void submitCreate(data)}
            onCancel={() => setShowCreate(false)}
          />
        )}

        {ownedReview ? (
          <Card className="border-electric/30">
            <CardHeader>
              <CardTitle className="text-base">Your review</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!editing ? (
                <>
                  <p className="text-sm font-semibold">{ownedReview.rating} of 5 stars</p>
                  <p className="text-sm">{ownedReview.comment}</p>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" onClick={() => setEditing(true)}>
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setPendingDelete(true)}
                    >
                      Delete
                    </Button>
                  </div>
                </>
              ) : (
                <ReviewForm
                  initial={ownedReview}
                  isSubmitting={isSubmitting}
                  error={actionError}
                  onSubmit={(data) => void submitUpdate(data)}
                  onCancel={() => setEditing(false)}
                />
              )}
            </CardContent>
          </Card>
        ) : null}

        <ReviewList reviews={reviews} emptyMessage="No verified-purchase reviews yet." />
      </CardContent>

      <ConfirmDialog
        open={pendingDelete}
        title="Delete review"
        description="This permanently removes your review."
        confirmLabel="Delete review"
        busyLabel="Deleting…"
        isBusy={isSubmitting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(false)}
      />
    </Card>
  );
}
