"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ModerationReasonDialog } from "@/components/reviews/review-ui";
import { authClient } from "@/lib/auth-client";
import { listPublicProducts } from "@/lib/catalog-api";
import {
  friendlyReviewsError,
  listAdminReviews,
  removeAdminReview,
  type ReviewApiRecord,
  type ReviewPageResult,
} from "@/lib/reviews-api";

export function AdminReviewsView({ apiBaseUrl }: { apiBaseUrl: string }): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [result, setResult] = useState<ReviewPageResult | null>(null);
  const [productNames, setProductNames] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ReviewApiRecord | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/login?callbackUrl=/dashboard/admin/reviews");
      return;
    }
    if (session.user.role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, router, session]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [reviews, catalog] = await Promise.all([
        listAdminReviews(apiBaseUrl, { page: 1, limit: 12 }),
        listPublicProducts(apiBaseUrl, { page: 1, limit: 100 }),
      ]);
      setResult(reviews);
      setProductNames(
        Object.fromEntries(catalog.products.map((product) => [product.id, product.name])),
      );
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    if (!isPending && session?.user.role === "admin") void load();
  }, [isPending, load, session]);

  async function remove(reason: string): Promise<void> {
    if (!pending) return;
    setIsRemoving(true);
    setError(null);
    setSuccess(null);
    try {
      await removeAdminReview(apiBaseUrl, pending.id, { reason });
      setSuccess("Review removed successfully.");
      setPending(null);
      await load();
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsRemoving(false);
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
    <div className="space-y-6">
      {success ? (
        <div
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-800"
        >
          {success}
        </div>
      ) : null}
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
            <p className="text-sm text-muted-foreground">No reviews to moderate.</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-4" aria-label="Reviews for moderation">
          {result?.reviews.map((review) => (
            <li key={review.id}>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {review.productName ??
                      productNames[review.productId] ??
                      `Product ${review.productId}`}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Reviewer: {review.buyerName ?? "Verified buyer"}
                  </p>
                  <p className="text-sm font-semibold">{review.rating} of 5 stars</p>
                  <p className="text-sm">{review.comment}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                  {review.status === "ACTIVE" ? (
                    <Button type="button" variant="destructive" onClick={() => setPending(review)}>
                      Remove review
                    </Button>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Removed: {review.moderationReason ?? "No reason provided"}
                    </p>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ModerationReasonDialog
        open={Boolean(pending)}
        review={pending}
        isSubmitting={isRemoving}
        error={error}
        onConfirm={(reason) => void remove(reason)}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
