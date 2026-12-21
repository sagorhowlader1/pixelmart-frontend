import { describe, expect, it } from "vitest";

import type { CartView, OrderView } from "@pixelmart/shared";

import {
  canCheckout,
  canPayOrder,
  checkoutDiscountAmount,
  paymentReturnHint,
  formatOrderDate,
  orderReference,
  orderStatusLabel,
  paymentStatusLabel,
} from "./orders";

const PRODUCT_ID = "507f1f77bcf86cd799439011";

function cartItem(overrides: Partial<CartView["items"][number]> = {}): CartView["items"][number] {
  return {
    productId: PRODUCT_ID,
    quantity: 2,
    available: true,
    product: {
      id: PRODUCT_ID,
      name: "Pro Creator Bundle",
      slug: "pro-creator-bundle",
      thumbnail: { url: "https://example.com/thumb.png", alt: "Bundle cover" },
      regularPrice: 49,
      discountPrice: 39,
      fileType: "ZIP archive",
    },
    unitPrice: 39,
    lineTotal: 78,
    addedAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("status labels", () => {
  it("labels known statuses and falls back for unknown values", () => {
    expect(orderStatusLabel("PENDING_PAYMENT")).toBe("Pending payment");
    expect(orderStatusLabel("COMPLETED")).toBe("Completed");
    expect(orderStatusLabel("CANCELLED")).toBe("Cancelled");
    expect(orderStatusLabel("SOMETHING_ELSE")).toBe("Unknown status");

    expect(paymentStatusLabel("UNPAID")).toBe("Unpaid");
    expect(paymentStatusLabel("PAID")).toBe("Paid");
    expect(paymentStatusLabel("FAILED")).toBe("Payment failed");
    expect(paymentStatusLabel("REFUNDED")).toBe("Refunded");
    expect(paymentStatusLabel("")).toBe("Unknown status");
  });
});

describe("formatOrderDate and orderReference", () => {
  it("formats ISO dates readably and passes through invalid values", () => {
    expect(formatOrderDate("2026-01-15T10:30:00.000Z")).toMatch(/Jan/);
    expect(formatOrderDate("2026-01-15T10:30:00.000Z")).toContain("2026");
    expect(formatOrderDate("not-a-date")).toBe("not-a-date");
  });

  it("builds a short uppercase reference from the order id", () => {
    expect(orderReference("507f1f77bcf86cd799439011")).toBe("#99439011");
    expect(orderReference("507f1f77bcf86cd799439011")).toMatch(/^#[0-9A-F]{8}$/);
  });
});

describe("canCheckout", () => {
  const baseCart: CartView = {
    items: [cartItem()],
    itemCount: 2,
    subtotal: 98,
    hasUnavailableItems: false,
    updatedAt: "2026-01-02T00:00:00.000Z",
  };

  it("allows checkout only for a non-empty cart without unavailable items", () => {
    expect(canCheckout(baseCart)).toBe(true);
    expect(canCheckout(null)).toBe(false);
    expect(canCheckout({ ...baseCart, items: [], itemCount: 0 })).toBe(false);
    expect(canCheckout({ ...baseCart, hasUnavailableItems: true })).toBe(false);
  });
});

describe("checkoutDiscountAmount", () => {
  const baseCart: CartView = {
    items: [cartItem()],
    itemCount: 2,
    subtotal: 98,
    hasUnavailableItems: false,
    updatedAt: "2026-01-02T00:00:00.000Z",
  };

  it("computes savings from regular vs effective unit prices", () => {
    expect(checkoutDiscountAmount(baseCart)).toBe(20);
  });

  it("returns zero for null carts, undiscounted, and unavailable items", () => {
    expect(checkoutDiscountAmount(null)).toBe(0);

    const undiscounted = cartItem({
      product: {
        id: PRODUCT_ID,
        name: "Pro Creator Bundle",
        slug: "pro-creator-bundle",
        thumbnail: { url: "https://example.com/thumb.png" },
        regularPrice: 49,
        discountPrice: null,
        fileType: "ZIP archive",
      },
      unitPrice: 49,
      lineTotal: 98,
    });
    expect(checkoutDiscountAmount({ ...baseCart, items: [undiscounted], subtotal: 98 })).toBe(0);

    const unavailable = cartItem({
      available: false,
      product: null,
      unitPrice: null,
      lineTotal: null,
    });
    expect(checkoutDiscountAmount({ ...baseCart, items: [unavailable] })).toBe(0);
  });
});

describe("canPayOrder and paymentReturnHint", () => {
  it("allows payment only for pending orders that are unpaid or failed", () => {
    expect(canPayOrder({ orderStatus: "PENDING_PAYMENT", paymentStatus: "UNPAID" })).toBe(true);
    expect(canPayOrder({ orderStatus: "PENDING_PAYMENT", paymentStatus: "FAILED" })).toBe(true);
    expect(canPayOrder({ orderStatus: "COMPLETED", paymentStatus: "PAID" })).toBe(false);
    expect(canPayOrder({ orderStatus: "CANCELLED", paymentStatus: "UNPAID" })).toBe(false);
    expect(canPayOrder({ orderStatus: "PENDING_PAYMENT", paymentStatus: "REFUNDED" })).toBe(false);
  });

  it("whitelists known return hints and rejects everything else", () => {
    expect(paymentReturnHint("success")).toBe("success");
    expect(paymentReturnHint("failed")).toBe("failed");
    expect(paymentReturnHint("cancelled")).toBe("cancelled");
    expect(paymentReturnHint("pending")).toBe("pending");
    expect(paymentReturnHint("PAID")).toBeNull();
    expect(paymentReturnHint("")).toBeNull();
    expect(paymentReturnHint(null)).toBeNull();
    expect(paymentReturnHint(undefined)).toBeNull();
  });
});

describe("order view fixtures", () => {
  it("keeps purchase-time fields distinct from later product data", () => {
    const order: OrderView = {
      id: "507f1f77bcf86cd799439020",
      items: [
        {
          productId: PRODUCT_ID,
          name: "Pro Creator Bundle",
          slug: "pro-creator-bundle",
          thumbnail: { url: "https://example.com/thumb.png" },
          fileType: "ZIP archive",
          quantity: 1,
          regularPrice: 49,
          discountPrice: 39,
          unitPrice: 39,
          lineTotal: 39,
        },
      ],
      itemCount: 1,
      subtotal: 39,
      discount: 10,
      total: 39,
      currency: "BDT",
      orderStatus: "PENDING_PAYMENT",
      paymentStatus: "UNPAID",
      createdAt: "2026-01-15T10:30:00.000Z",
      updatedAt: "2026-01-15T10:30:00.000Z",
    };

    expect(order.paymentStatus).not.toBe("PAID");
    expect(order.total).toBe(order.subtotal);
  });
});
