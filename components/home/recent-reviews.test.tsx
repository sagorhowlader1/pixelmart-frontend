import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { RecentReviewView } from "@pixelmart/shared";

import {
  RecentReviewCard,
  RecentReviewsGrid,
  recentReviewBuyerName,
  recentReviewProductName,
} from "./recent-reviews-content";

const PRODUCT_ID = "507f1f77bcf86cd799439020";
const REVIEW_ID = "507f1f77bcf86cd799439099";

const review: RecentReviewView = {
  id: REVIEW_ID,
  productId: PRODUCT_ID,
  buyerName: "Ava Maker",
  productName: "Pro Creator Bundle",
  rating: 5,
  comment: "Excellent digital product.",
  status: "ACTIVE",
  createdAt: "2026-01-03T00:00:00.000Z",
  updatedAt: "2026-01-03T00:00:00.000Z",
  product: {
    id: PRODUCT_ID,
    categoryId: "507f1f77bcf86cd799439030",
    name: "Pro Creator Bundle",
    slug: "pro-creator-bundle",
    shortDescription: "A creator bundle",
    thumbnail: { url: "https://example.com/thumb.png", alt: "Bundle thumbnail" },
    regularPrice: 49,
    discountPrice: 39,
    tags: ["bundle"],
    fileType: "ZIP",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
};

function renderGrid(
  overrides: Partial<React.ComponentProps<typeof RecentReviewsGrid>> = {},
): string {
  return renderToStaticMarkup(
    <RecentReviewsGrid
      reviews={[review]}
      isLoading={false}
      error={null}
      onRetry={() => undefined}
      {...overrides}
    />,
  );
}

describe("RecentReviewsGrid", () => {
  it("renders the loading state", () => {
    const html = renderGrid({ isLoading: true, reviews: [] });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading recent reviews...");
  });

  it("renders the error state with retry action", () => {
    const html = renderGrid({
      error: "The reviews API could not be reached.",
      reviews: [],
    });

    expect(html).toContain("We couldn&#x27;t load recent reviews.");
    expect(html).toContain("The reviews API could not be reached.");
    expect(html).toContain("Try again");
  });

  it("renders the empty state with a link to the catalog", () => {
    const html = renderGrid({ reviews: [] });

    expect(html).toContain("No recent reviews yet");
    expect(html).toContain('href="/explore"');
  });

  it("renders rating, comment, buyer, date, product name, thumbnail, and product link", () => {
    const html = renderGrid();

    expect(html).toContain("5 of 5");
    expect(html).toContain("Excellent digital product.");
    expect(html).toContain("Ava Maker");
    expect(html).toContain("Jan 3, 2026");
    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain('alt="Bundle thumbnail"');
    expect(html).toContain(`href="/explore/${PRODUCT_ID}"`);
  });

  it("shows at most four reviews", () => {
    const manyReviews = Array.from({ length: 6 }, (_, index) => ({
      ...review,
      id: `507f1f77bcf86cd79943909${index}`,
      comment: `Review comment number ${index}.`,
    }));
    const html = renderGrid({ reviews: manyReviews });

    expect(html).toContain("Review comment number 0.");
    expect(html).toContain("Review comment number 3.");
    expect(html).not.toContain("Review comment number 4.");
    expect(html).not.toContain("Review comment number 5.");
  });
});

describe("RecentReviewCard fallbacks", () => {
  it("falls back to Verified buyer for a nullable buyer name", () => {
    const html = renderToStaticMarkup(
      <RecentReviewCard review={{ ...review, buyerName: null }} />,
    );

    expect(html).toContain("Verified buyer");
    expect(recentReviewBuyerName({ ...review, buyerName: null })).toBe("Verified buyer");
    expect(recentReviewBuyerName({ ...review, buyerName: "  " })).toBe("Verified buyer");
  });

  it("falls back to the nested product name for a nullable product name", () => {
    const html = renderToStaticMarkup(
      <RecentReviewCard
        review={{
          ...review,
          productName: null,
          product: { ...review.product, name: "Nested Bundle" },
        }}
      />,
    );

    expect(html).toContain("Nested Bundle");
    expect(
      recentReviewProductName({
        ...review,
        productName: null,
        product: { ...review.product, name: "Nested Bundle" },
      }),
    ).toBe("Nested Bundle");
    expect(recentReviewProductName({ ...review, productName: "  " })).toBe(
      "Pro Creator Bundle",
    );
  });

  it("falls back to a product-name alt text and a thumbnail placeholder", () => {
    const withNoAlt = renderToStaticMarkup(
      <RecentReviewCard
        review={{
          ...review,
          product: { ...review.product, thumbnail: { url: review.product.thumbnail.url } },
        }}
      />,
    );
    expect(withNoAlt).toContain('alt="Pro Creator Bundle thumbnail"');

    const withNoUrl = renderToStaticMarkup(
      <RecentReviewCard
        review={{
          ...review,
          product: { ...review.product, thumbnail: { url: "" } },
        }}
      />,
    );
    expect(withNoUrl).toContain("Pro Creator Bundle thumbnail placeholder");
    expect(withNoUrl).not.toContain('src=""');
  });
});
