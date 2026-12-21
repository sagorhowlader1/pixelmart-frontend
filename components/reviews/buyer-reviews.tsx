"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReviewForm } from "@/components/reviews/review-ui";
import { authClient } from "@/lib/auth-client";
import {
  deleteReview,
  friendlyReviewsError,
  listBuyerReviews,
  updateReview,
  type ReviewApiRecord,
  type ReviewPageResult,
} from "@/lib/reviews-api";

export function BuyerReviewsView({ apiBaseUrl }: { apiBaseUrl: string }): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [result, setResult] = useState<ReviewPageResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ReviewApiRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ReviewApiRecord | null>(null);
  const [isActing, setIsActing] = useState(false);

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/login?callbackUrl=/dashboard/buyer/reviews");
      return;
    }
    if (session.user.role !== "buyer") {
      router.replace("/unauthorized");
    }
  }, [isPending, router, session]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResult(await listBuyerReviews(apiBaseUrl, { page: 1, limit: 12 }));
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    if (!isPending && session?.user.role === "buyer") void load();
  }, [isPending, load, session]);

  async function saveUpdate(data: unknown): Promise<void> {
    if (!editing) return;
    setIsActing(true);
    setError(null);
    try {
      await updateReview(apiBaseUrl, editing.id, data as { rating: number; comment: string });
      setEditing(null);
      await load();
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsActing(false);
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!pendingDelete) return;
    setIsActing(true);
    setError(null);
    try {
      await deleteReview(apiBaseUrl, pendingDelete.id);
      setPendingDelete(null);
      await load();
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsActing(false);
    }
  }

  if (isPending || isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="status" className="text-sm text-muted-foreground">
            Loading your reviews…
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}
      {result?.reviews.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">You have not written any reviews yet.</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-4" aria-label="Your reviews">
          {result?.reviews.map((review) => (
            <li key={review.id}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Product {review.productId}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {editing?.id === review.id ? (
                    <ReviewForm
                      initial={review}
                      isSubmitting={isActing}
                      error={error}
                      onSubmit={(data) => void saveUpdate(data)}
                      onCancel={() => setEditing(null)}
                    />
                  ) : (
                    <>
                      <p className="text-sm font-semibold">{review.rating} of 5 stars</p>
                      <p className="text-sm">{review.comment}</p>
                      <div className="flex gap-3">
                        <Button type="button" variant="outline" onClick={() => setEditing(review)}>
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => setPendingDelete(review)}
                        >
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete review"
        description="This permanently removes your review."
        confirmLabel="Delete"
        busyLabel="Deleting…"
        isBusy={isActing}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
