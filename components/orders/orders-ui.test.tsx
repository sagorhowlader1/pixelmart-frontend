import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { OrderListResult, OrderView } from "@pixelmart/shared";

import { OrderDetailContent } from "./order-detail-content";
import { OrdersContent } from "./orders-content";

const ORDER_ID = "507f1f77bcf86cd799439020";
const PRODUCT_ID = "507f1f77bcf86cd799439011";

const sampleOrder: OrderView = {
  id: ORDER_ID,
  items: [
    {
      productId: PRODUCT_ID,
      name: "Pro Creator Bundle",
      slug: "pro-creator-bundle",
      thumbnail: { url: "https://example.com/thumb.png", alt: "Bundle cover" },
      fileType: "ZIP archive",
      quantity: 2,
      regularPrice: 49,
      discountPrice: 39,
      unitPrice: 39,
      lineTotal: 78,
    },
  ],
  itemCount: 2,
  subtotal: 98,
  discount: 20,
  total: 78,
  currency: "BDT",
  orderStatus: "PENDING_PAYMENT",
  paymentStatus: "UNPAID",
  createdAt: "2026-01-03T00:00:00.000Z",
  updatedAt: "2026-01-03T00:00:00.000Z",
};

function hasDisabledAttribute(html: string): boolean {
  return /\sdisabled(?:=""|(?=[\s>]))/.test(html);
}

function renderOrders(overrides: Partial<React.ComponentProps<typeof OrdersContent>> = {}): string {
  const result: OrderListResult = {
    orders: [sampleOrder],
    total: 1,
    page: 1,
    limit: 12,
    totalPages: 1,
  };

  return renderToStaticMarkup(
    <OrdersContent
      result={result}
      isLoading={false}
      error={null}
      onRetry={() => undefined}
      onPageChange={() => undefined}
      {...overrides}
    />,
  );
}

function renderDetail(
  overrides: Partial<React.ComponentProps<typeof OrderDetailContent>> = {},
): string {
  return renderToStaticMarkup(
    <OrderDetailContent
      order={sampleOrder}
      isLoading={false}
      error={null}
      onRetry={() => undefined}
      {...overrides}
    />,
  );
}

describe("OrdersContent", () => {
  it("renders the loading state", () => {
    const html = renderOrders({ isLoading: true, result: null });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading your orders...");
  });

  it("renders the error state with retry", () => {
    const html = renderOrders({ result: null, error: "Orders are temporarily unavailable." });

    expect(html).toContain('role="alert"');
    expect(html).toContain("Orders are temporarily unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders the empty state with a catalog link", () => {
    const html = renderOrders({
      result: { orders: [], total: 0, page: 1, limit: 12, totalPages: 0 },
    });

    expect(html).toContain("No orders yet");
    expect(html).toContain('href="/explore"');
    expect(html).toContain("Browse products");
  });

  it("renders an order with statuses, total, and a details link", () => {
    const html = renderOrders();

    expect(html).toContain("Order #99439020");
    expect(html).toContain("Pending payment");
    expect(html).toContain("Unpaid");
    expect(html).toContain("BDT 78.00");
    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain(`href="/orders/${ORDER_ID}"`);
    expect(html).toContain("View details");
  });

  it("disables previous on the first page and next on the last page", () => {
    const firstOfMany = renderOrders({
      result: { orders: [sampleOrder], total: 30, page: 1, limit: 12, totalPages: 3 },
    });
    expect(firstOfMany).toContain("Page 1 of 3");
    const prevFirst = firstOfMany.match(/<button[^>]*>Previous<\/button>/)?.[0] ?? "";
    const nextFirst = firstOfMany.match(/<button[^>]*>Next<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(prevFirst)).toBe(true);
    expect(hasDisabledAttribute(nextFirst)).toBe(false);

    const lastPage = renderOrders({
      result: { orders: [sampleOrder], total: 30, page: 3, limit: 12, totalPages: 3 },
    });
    const prevLast = lastPage.match(/<button[^>]*>Previous<\/button>/)?.[0] ?? "";
    const nextLast = lastPage.match(/<button[^>]*>Next<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(prevLast)).toBe(false);
    expect(hasDisabledAttribute(nextLast)).toBe(true);
  });
});

describe("OrderDetailContent", () => {
  it("renders the loading state", () => {
    const html = renderDetail({ isLoading: true, order: null });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading your order...");
  });

  it("renders the error state with retry and a back link", () => {
    const html = renderDetail({ order: null, error: "We couldn't find that order." });

    expect(html).toContain('role="alert"');
    expect(html).toContain("We couldn&#x27;t find that order.");
    expect(html).toContain("Try again");
    expect(html).toContain('href="/orders"');
  });

  it("renders purchase-time items, totals, statuses, and the unpaid notice", () => {
    const html = renderDetail();

    expect(html).toContain("Order #99439020");
    expect(html).toContain("Pending payment");
    expect(html).toContain("Unpaid");
    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("ZIP archive");
    expect(html).toContain("2 × BDT 39.00");
    expect(html).toContain("line-through");
    expect(html).toContain("BDT 49.00");
    expect(html).toContain("BDT 78.00");
    expect(html).toContain("This order is unpaid.");
    expect(html).toContain("Pay securely with Stripe");
    expect(html).toContain("no download access is included yet");
    expect(html).toContain('href="/orders"');
  });

  it("shows the pay action for unpaid orders and hides it once paid", () => {
    const unpaid = renderDetail({ onStartPayment: () => undefined });
    expect(unpaid).toContain("Pay with Stripe");

    const paid = renderDetail({
      order: { ...sampleOrder, paymentStatus: "PAID", orderStatus: "COMPLETED" },
      onStartPayment: () => undefined,
    });
    expect(paid).toContain("Payment received and confirmed by Stripe.");
    expect(paid).not.toContain("Pay with Stripe");
  });

  it("shows retry copy for failed payments", () => {
    const html = renderDetail({
      order: { ...sampleOrder, paymentStatus: "FAILED" },
      onStartPayment: () => undefined,
    });

    expect(html).toContain("did not complete");
    expect(html).toContain("Retry payment with Stripe");
  });

  it("never claims success from the return hint alone", () => {
    const confirming = renderDetail({ paymentHint: "success", onStartPayment: () => undefined });
    expect(confirming).toContain("confirming your payment with Stripe");
    expect(confirming).toContain("Refresh status");
    expect(confirming).not.toContain("Payment received");

    const cancelled = renderDetail({ paymentHint: "cancelled", onStartPayment: () => undefined });
    expect(cancelled).toContain("Payment was cancelled");
  });

  it("shows the starting state while payment initiation is in flight", () => {
    const html = renderDetail({
      isStartingPayment: true,
      onStartPayment: () => undefined,
    });

    expect(html).toContain("Starting payment…");
    const button = html.match(/<button[^>]*>Starting payment…<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(button)).toBe(true);
  });

  it("renders payment action errors", () => {
    const html = renderDetail({ paymentActionError: "Payment could not be started. Try again." });

    expect(html).toContain('role="alert"');
    expect(html).toContain("Payment could not be started. Try again.");
  });

  it("omits the discount row and strikethrough when no discount applied", () => {
    const undiscounted: OrderView = {
      ...sampleOrder,
      items: [
        {
          ...sampleOrder.items[0]!,
          discountPrice: null,
          unitPrice: 49,
          lineTotal: 98,
        },
      ],
      subtotal: 98,
      discount: 0,
      total: 98,
    };
    const html = renderDetail({ order: undiscounted });

    expect(html).toContain("BDT 98.00");
    expect(html).not.toContain("line-through");
    expect(html).not.toContain("−BDT");
  });
});
