"use client";

import { useEffect, useRef, useState } from "react";

import {
  REVIEW_COMMENT_MAX_LENGTH,
  REVIEW_COMMENT_MIN_LENGTH,
  REVIEW_MODERATION_REASON_MAX_LENGTH,
  REVIEW_MODERATION_REASON_MIN_LENGTH,
  reviewCreateSchema,
  reviewModerationSchema,
  reviewUpdateSchema,
  type ReviewCreateInput,
  type ReviewUpdateInput,
} from "@pixelmart/shared";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReviewApiRecord } from "@/lib/reviews-api";

export function reviewDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function reviewRatingLabel(rating: number): string {
  return `${rating} of 5`;
}

export type ReviewFormSubmissionResult =
  | { success: true; data: ReviewCreateInput | ReviewUpdateInput }
  | { success: false; message: string };

export function validateReviewFormSubmission(
  initial: ReviewApiRecord | null | undefined,
  productId: string | undefined,
  rating: number,
  comment: string,
): ReviewFormSubmissionResult {
  if (initial) {
    const parsed = reviewUpdateSchema.safeParse({ rating, comment });
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Check the review fields.",
      };
    }
    return { success: true, data: parsed.data };
  }

  const parsed = reviewCreateSchema.safeParse({
    productId: productId ?? "",
    rating,
    comment,
  });
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Check the review fields.",
    };
  }
  return { success: true, data: parsed.data };
}

export function ReviewList({
  reviews,
  emptyMessage = "No reviews yet.",
}: {
  reviews: ReviewApiRecord[];
  emptyMessage?: string;
}): React.JSX.Element {
  if (reviews.length === 0) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-4" aria-label="Product reviews">
      {reviews.map((review) => (
        <li key={review.id}>
          <Card>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{review.buyerName ?? "Verified buyer"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {reviewRatingLabel(review.rating)} · {reviewDate(review.createdAt)}
                  </p>
                </div>
                <div
                  aria-label={`${review.rating} stars`}
                  className="text-sm font-bold text-amber-600"
                >
                  {"★".repeat(review.rating)}
                  <span className="text-slate-300">{"★".repeat(5 - review.rating)}</span>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground">
                {review.comment}
              </p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function ReviewForm({
  initial,
  productId,
  onSubmit,
  onCancel,
  isSubmitting = false,
  error,
}: {
  initial?: ReviewApiRecord | null;
  productId?: string;
  onSubmit: (data: ReviewCreateInput | ReviewUpdateInput) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  error?: string | null;
}): React.JSX.Element {
  const [rating, setRating] = useState(initial?.rating ?? 5);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    setRating(initial?.rating ?? 5);
    setComment(initial?.comment ?? "");
  }, [initial]);

  useEffect(() => {
    if (!isSubmitting) {
      submittingRef.current = false;
    }
  }, [isSubmitting]);

  function submit(): void {
    if (isSubmitting || submittingRef.current) {
      return;
    }

    setFieldError(null);
    const result = validateReviewFormSubmission(initial, productId, rating, comment);
    if (!result.success) {
      setFieldError(result.message);
      return;
    }

    submittingRef.current = true;
    onSubmit(initial ? (result.data as ReviewUpdateInput) : (result.data as ReviewCreateInput));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {initial ? "Update your review" : "Write a review"}
        </CardTitle>
        <CardDescription>Share your experience with this verified purchase.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}
        {fieldError ? (
          <div role="alert" className="text-sm text-destructive">
            {fieldError}
          </div>
        ) : null}
        <div>
          <label className="text-sm font-medium" htmlFor="review-rating">
            Rating
          </label>
          <select
            id="review-rating"
            value={rating}
            onChange={(event) => setRating(Number(event.target.value))}
            className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} — {reviewRatingLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="review-comment">
            Comment
          </label>
          <textarea
            id="review-comment"
            value={comment}
            minLength={REVIEW_COMMENT_MIN_LENGTH}
            maxLength={REVIEW_COMMENT_MAX_LENGTH}
            onChange={(event) => setComment(event.target.value)}
            className="mt-1.5 min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {comment.length}/{REVIEW_COMMENT_MAX_LENGTH}
          </p>
        </div>
        <div className="flex gap-3">
          <Button type="button" onClick={submit} disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : initial ? "Update review" : "Submit review"}
          </Button>
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function ModerationReasonDialog({
  open,
  review,
  isSubmitting,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  review: ReviewApiRecord | null;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}): React.JSX.Element | null {
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason("");
      setFieldError(null);
    }
  }, [open, review?.id]);

  function confirm(): void {
    const parsed = reviewModerationSchema.safeParse({ reason });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Enter a moderation reason.");
      return;
    }
    onConfirm(parsed.data.reason);
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/50"
        aria-hidden="true"
        onClick={() => {
          if (!isSubmitting) onCancel();
        }}
      />
      <Card className="relative z-10 w-full max-w-md">
        <CardHeader>
          <CardTitle>Remove review</CardTitle>
          <CardDescription>
            This action removes the review from public and homepage review listings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          ) : null}
          {fieldError ? (
            <p role="alert" className="text-sm text-destructive">
              {fieldError}
            </p>
          ) : null}
          <div>
            <label className="text-sm font-medium" htmlFor="moderation-reason">
              Moderation reason
            </label>
            <textarea
              id="moderation-reason"
              value={reason}
              maxLength={REVIEW_MODERATION_REASON_MAX_LENGTH}
              minLength={REVIEW_MODERATION_REASON_MIN_LENGTH}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1.5 min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {reason.length}/{REVIEW_MODERATION_REASON_MAX_LENGTH}
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={confirm} disabled={isSubmitting}>
              {isSubmitting ? "Removing…" : "Remove review"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
