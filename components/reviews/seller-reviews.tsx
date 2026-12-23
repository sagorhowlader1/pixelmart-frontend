"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Card, CardContent } from "@/components/ui/card";
import { ReviewList } from "@/components/reviews/review-ui";
import { authClient } from "@/lib/auth-client";
import {
  friendlyReviewsError,
  listSellerReviews,
  upsertSellerReviewReply,
  type ReviewPageResult,
} from "@/lib/reviews-api";

export function SellerReviewsView({ apiBaseUrl }: { apiBaseUrl: string }): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [result, setResult] = useState<ReviewPageResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [submittingReviewId, setSubmittingReviewId] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/login?callbackUrl=/dashboard/seller/reviews");
      return;
    }
    if (session.user.role !== "seller") {
      router.replace("/unauthorized");
    }
  }, [isPending, router, session]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResult(
        await listSellerReviews(apiBaseUrl, {
          page: 1,
          limit: 12,
          ...(productId ? { productId } : {}),
          ...(rating ? { rating: Number(rating) } : {}),
        }),
      );
    } catch (caught) {
      setError(friendlyReviewsError(caught));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl, productId, rating]);

  const handleSubmitReply = useCallback(
    async (reviewId: string, text: string): Promise<void> => {
      setSubmittingReviewId(reviewId);
      setReplyError(null);
      setSuccessMessage(null);
      try {
        const { review } = await upsertSellerReviewReply(apiBaseUrl, reviewId, { text });
        setDrafts((previous) => ({ ...previous, [reviewId]: review.sellerReply?.text ?? text }));
        setSuccessMessage("Reply saved.");
        void load();
      } catch (caught) {
        setReplyError(friendlyReviewsError(caught));
      } finally {
        setSubmittingReviewId(null);
      }
    },
    [apiBaseUrl, load],
  );

  useEffect(() => {
    if (!isPending && session?.user.role === "seller") void load();
  }, [isPending, load, session]);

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
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}
      {successMessage ? (
        <div
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700"
        >
          {successMessage}
        </div>
      ) : null}
      <Card>
        <CardContent className="grid gap-4 p-5 md:grid-cols-2">
          <div>
            <label htmlFor="seller-review-product" className="text-sm font-medium">
              Product ID
            </label>
            <input
              id="seller-review-product"
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="seller-review-rating" className="text-sm font-medium">
              Rating
            </label>
            <select
              id="seller-review-rating"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">All ratings</option>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} stars
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>
      <ReviewList
        reviews={result?.reviews ?? []}
        emptyMessage="No reviews match these filters."
        replyDraft={(id) => drafts[id] ?? ""}
        onSubmitReply={(id, text) => {
          void handleSubmitReply(id, text);
        }}
        submittingReviewId={submittingReviewId}
        replyError={replyError}
      />
    </div>
  );
}
