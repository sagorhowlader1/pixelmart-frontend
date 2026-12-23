// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import type { AdminProductSummary, AdminProductView } from "@pixelmart/shared";

import { PendingProductListPanel, ProductReviewDetailPanel } from "./product-review-content";

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderDetailInteractive(
  overrides: Partial<React.ComponentProps<typeof ProductReviewDetailPanel>> = {},
): HTMLElement {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root?.render(
      <ProductReviewDetailPanel
        product={detail}
        isLoading={false}
        error={null}
        isActing={false}
        rejectReason=""
        actionError={null}
        onRejectReasonChange={() => undefined}
        onRequestApprove={() => undefined}
        onRequestReject={() => undefined}
        onRetry={() => undefined}
        {...overrides}
      />,
    );
  });
  return container;
}

function getRejectButton(element: HTMLElement): HTMLButtonElement | null {
  const buttons = Array.from(element.querySelectorAll("button"));
  const reject = buttons.find(
    (button) =>
      button.getAttribute("type") === "button" && button.textContent?.trim() === "Reject product",
  );
  return (reject as HTMLButtonElement | undefined) ?? null;
}

afterEach(() => {
  if (root) {
    act(() => root?.unmount());
    root = null;
  }
  if (container) {
    container.remove();
    container = null;
  }
});

const summary: AdminProductSummary = {
  id: "507f1f77bcf86cd799439011",
  sellerId: "507f1f77bcf86cd799439012",
  seller: { id: "507f1f77bcf86cd799439012", name: "Ava Seller", email: "seller@example.com" },
  categoryId: "507f1f77bcf86cd799439013",
  category: { id: "507f1f77bcf86cd799439013", name: "Templates", slug: "templates", active: true },
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  thumbnail: {
    url: "https://example.com/thumb.png",
    storageKey: "imgbb/thumb",
    mimeType: "image/png",
    size: 1024,
  },
  regularPrice: 29,
  discountPrice: 19,
  status: "PENDING_REVIEW",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const detail: AdminProductView = {
  ...summary,
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  previewImages: [
    {
      url: "https://example.com/preview-1.png",
      storageKey: "imgbb/preview-1",
      mimeType: "image/png",
      size: 2048,
    },
  ],
  digitalFile: { originalName: "bundle.zip", mimeType: "application/zip", size: 2048 },
  tags: ["templates", "bundle"],
  fileType: "ZIP archive",
  fileSize: 2048,
  reviewedBy: null,
  reviewedAt: null,
};

const pagination = {
  page: 1,
  limit: 10,
  total: 12,
  totalPages: 2,
  hasNextPage: true,
  hasPreviousPage: false,
};

function renderList(
  overrides: Partial<React.ComponentProps<typeof PendingProductListPanel>> = {},
): string {
  return renderToStaticMarkup(
    <PendingProductListPanel
      products={[summary]}
      pagination={pagination}
      isLoading={false}
      error={null}
      selectedId={summary.id}
      onSelect={() => undefined}
      onRetry={() => undefined}
      onPageChange={() => undefined}
      {...overrides}
    />,
  );
}

function renderDetail(
  overrides: Partial<React.ComponentProps<typeof ProductReviewDetailPanel>> = {},
): string {
  return renderToStaticMarkup(
    <ProductReviewDetailPanel
      product={detail}
      isLoading={false}
      error={null}
      isActing={false}
      rejectReason=""
      actionError={null}
      onRejectReasonChange={() => undefined}
      onRequestApprove={() => undefined}
      onRequestReject={() => undefined}
      onRetry={() => undefined}
      {...overrides}
    />,
  );
}

describe("PendingProductListPanel", () => {
  it("renders the loading state", () => {
    const html = renderList({ isLoading: true });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading pending products...");
  });

  it("renders the error state with retry action", () => {
    const html = renderList({ error: "The database is unavailable." });

    expect(html).toContain("We couldn&#x27;t load pending products.");
    expect(html).toContain("The database is unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders the empty state when no products are pending", () => {
    const html = renderList({ products: [], pagination: null });

    expect(html).toContain("No pending products");
    expect(html).toContain("New seller product submissions will appear here for review.");
  });

  it("renders pending product summary fields and pagination", () => {
    const html = renderList();

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("Ava Seller · seller@example.com");
    expect(html).toContain("Templates");
    expect(html).toContain("BDT 29.00");
    expect(html).toContain("Sale BDT 19.00");
    expect(html).toContain("Pending review");
    expect(html).toContain("Submitted Jan 1, 2026");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain("Showing 1–10 of 12 pending products");
    expect(html).toContain("Page 1 of 2");
    expect(html).toContain("Next");
  });

  it("falls back gracefully when seller or category information is unavailable", () => {
    const html = renderList({
      products: [{ ...summary, seller: null, category: null }],
    });

    expect(html).toContain("Seller information unavailable");
    expect(html).toContain("Unknown category");
  });
});

describe("ProductReviewDetailPanel", () => {
  it("renders loading and error states", () => {
    expect(renderDetail({ product: null, isLoading: true })).toContain(
      "Loading product details...",
    );
    expect(renderDetail({ product: null, error: "Product not found." })).toContain(
      "We couldn&#x27;t load product details.",
    );
  });

  it("renders the empty selection prompt", () => {
    const html = renderDetail({ product: null });

    expect(html).toContain("Select a pending product to view its details.");
  });

  it("renders product details, preview images, moderation fields, and action buttons", () => {
    const html = renderDetail();

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("Ava Seller (seller@example.com)");
    expect(html).toContain("Templates");
    expect(html).toContain("BDT 29.00");
    expect(html).toContain("BDT 19.00");
    expect(html).toContain("ZIP archive");
    expect(html).toContain("2.0 KB");
    expect(html).toContain("templates");
    expect(html).toContain("bundle");
    expect(html).toContain("A compact description.");
    expect(html).toContain("A longer description of everything included in the bundle.");
    expect(html).toContain('src="https://example.com/preview-1.png"');
    expect(html).toContain("bundle.zip");
    expect(html).toContain("application/zip");
    expect(html).toContain('id="productRejectReason"');
    expect(html).toContain("Approve product");
    expect(html).toContain("Reject product");
  });

  it("shows rejection reason and hides moderation buttons for reviewed products", () => {
    const html = renderDetail({
      product: {
        ...detail,
        status: "REJECTED",
        rejectionReason: "Missing license information.",
      },
    });

    expect(html).toContain("Rejection reason:");
    expect(html).toContain("Missing license information.");
    expect(html).toContain("This product is no longer pending review.");
    expect(html).not.toContain('id="productRejectReason"');
  });

  it("shows action errors and disables actions while saving", () => {
    const html = renderDetail({ actionError: "Enter a rejection reason.", isActing: true });

    expect(html).toContain("Enter a rejection reason.");
    expect(html).toContain("Saving...");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Saving\.\.\.<\/button>/);
  });
});

describe("ProductReviewDetailPanel reject button disabled state", () => {
  it("disables the Reject product button when the rejection reason is empty", () => {
    const element = renderDetailInteractive({ rejectReason: "" });

    const reject = getRejectButton(element);
    expect(reject).not.toBeNull();
    expect(reject?.disabled).toBe(true);
  });

  it("disables the Reject product button when the rejection reason is whitespace-only", () => {
    const element = renderDetailInteractive({ rejectReason: "   \t  " });

    const reject = getRejectButton(element);
    expect(reject).not.toBeNull();
    expect(reject?.disabled).toBe(true);
  });

  it("enables the Reject product button when a non-blank rejection reason is present", () => {
    const element = renderDetailInteractive({ rejectReason: "Missing license information." });

    const reject = getRejectButton(element);
    expect(reject).not.toBeNull();
    expect(reject?.disabled).toBe(false);
  });
});
