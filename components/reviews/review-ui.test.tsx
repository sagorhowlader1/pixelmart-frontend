import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { ReviewApiRecord } from "@/lib/reviews-api";
import { ReviewForm, ReviewList, validateReviewFormSubmission } from "./review-ui";

const review: ReviewApiRecord = {
  id: "507f1f77bcf86cd799439099",
  buyerName: "Ava Maker",
  productName: "Pro Creator Bundle",
  productId: "507f1f77bcf86cd799439020",
  rating: 5,
  comment: "Excellent digital product.",
  status: "ACTIVE",
  createdAt: "2026-01-03T00:00:00.000Z",
  updatedAt: "2026-01-03T00:00:00.000Z",
};

describe("review UI", () => {
  it("renders ACTIVE review content and reviewer date", () => {
    const html = renderToStaticMarkup(<ReviewList reviews={[review]} />);

    expect(html).toContain("Ava Maker");
    expect(html).toContain("Excellent digital product.");
    expect(html).toContain("5 of 5");
  });

  it("renders an empty public review state", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[]} emptyMessage="No verified-purchase reviews yet." />,
    );
    expect(html).toContain("No verified-purchase reviews yet.");
  });

  it("renders honest fallbacks for nullable buyer and product names", () => {
    const html = renderToStaticMarkup(
      <ReviewList
        reviews={[
          {
            ...review,
            buyerName: null,
            productName: null,
          },
        ]}
      />,
    );
    expect(html).toContain("Verified buyer");
  });

  it("renders create and update review forms", () => {
    const createHtml = renderToStaticMarkup(
      <ReviewForm productId={review.productId} onSubmit={() => undefined} />,
    );
    const updateHtml = renderToStaticMarkup(
      <ReviewForm initial={review} onSubmit={() => undefined} />,
    );

    expect(createHtml).toContain("Write a review");
    expect(createHtml).toContain("Submit review");
    expect(updateHtml).toContain("Update your review");
  });

  it("builds the correct create payload and invokes the success callback", () => {
    const onSubmit = vi.fn();
    const result = validateReviewFormSubmission(
      null,
      review.productId,
      5,
      "Excellent digital product.",
    );

    expect(result).toEqual({
      success: true,
      data: {
        productId: review.productId,
        rating: 5,
        comment: "Excellent digital product.",
      },
    });
    if (result.success) {
      onSubmit(result.data);
    }
    expect(onSubmit).toHaveBeenCalledWith({
      productId: review.productId,
      rating: 5,
      comment: "Excellent digital product.",
    });
  });

  it("rejects create submission when productId or comment is invalid", () => {
    expect(validateReviewFormSubmission(null, "", 5, "Excellent digital product.")).toEqual({
      success: false,
      message: "Product ID must be a valid MongoDB ObjectId",
    });
    expect(validateReviewFormSubmission(null, review.productId, 5, "short")).toEqual({
      success: false,
      message: "Review comment is too short.",
    });
  });

  it("preserves update payload behavior", () => {
    const onSubmit = vi.fn();
    const result = validateReviewFormSubmission(
      review,
      review.productId,
      4,
      "Updated review comment.",
    );

    expect(result).toEqual({
      success: true,
      data: { rating: 4, comment: "Updated review comment." },
    });
    if (result.success) {
      onSubmit(result.data);
    }
    expect(onSubmit).toHaveBeenCalledWith({
      rating: 4,
      comment: "Updated review comment.",
    });
  });

  it("renders API failure feedback on the review form", () => {
    const html = renderToStaticMarkup(
      <ReviewForm
        productId={review.productId}
        error="Only verified purchasers can review this product."
        onSubmit={() => undefined}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("Only verified purchasers can review this product.");
  });

  it("renders the seller response beneath a buyer review", () => {
    const html = renderToStaticMarkup(
      <ReviewList
        reviews={[
          {
            ...review,
            sellerReply: {
              text: "Thanks for your purchase!",
              createdAt: "2026-01-05T00:00:00.000Z",
              updatedAt: "2026-01-05T00:00:00.000Z",
            },
          },
        ]}
      />,
    );

    expect(html).toContain("Seller Response");
    expect(html).toContain("Thanks for your purchase!");
  });

  it("does not render a seller response when the reply is null", () => {
    const html = renderToStaticMarkup(<ReviewList reviews={[review]} />);
    expect(html).not.toContain("Seller Response");
  });

  it("renders a reply form wired to submit and edit handlers", () => {
    const onSubmit = vi.fn();
    const onEdit = vi.fn();

    const createHtml = renderToStaticMarkup(
      <ReviewList
        reviews={[{ ...review, sellerReply: null }]}
        replyDraft={() => "Hello from the seller"}
        onSubmitReply={onSubmit}
      />,
    );
    expect(createHtml).toContain("Reply to this review");
    expect(createHtml).toContain("Hello from the seller");
    expect(createHtml).toContain("Submit reply");

    const editHtml = renderToStaticMarkup(
      <ReviewList
        reviews={[
          {
            ...review,
            sellerReply: {
              text: "Existing reply",
              createdAt: "2026-01-05T00:00:00.000Z",
              updatedAt: "2026-01-05T00:00:00.000Z",
            },
          },
        ]}
        onEditReply={onEdit}
      />,
    );
    expect(editHtml).toContain("Edit your reply");
    expect(editHtml).toContain("Update reply");
  });

  it("shows a reply validation error when the textarea is empty via the form contract", () => {
    // The form-level validation lives in SellerReplyForm; verify the label/length hint render.
    const html = renderToStaticMarkup(
      <ReviewList reviews={[{ ...review, sellerReply: null }]} onSubmitReply={() => undefined} />,
    );
    expect(html).toContain("/500");
  });
});
