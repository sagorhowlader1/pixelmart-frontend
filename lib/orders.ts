import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  isOrderStatus,
  isPaymentStatus,
  type CartView,
  type OrderStatus,
  type PaymentStatus,
} from "@pixelmart/shared";

export function orderStatusLabel(status: OrderStatus | string): string {
  return isOrderStatus(status) ? ORDER_STATUS_LABELS[status] : "Unknown status";
}

export function paymentStatusLabel(status: PaymentStatus | string): string {
  return isPaymentStatus(status) ? PAYMENT_STATUS_LABELS[status] : "Unknown status";
}

export function formatOrderDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Short display reference for an order, derived from its id. */
export function orderReference(orderId: string): string {
  return `#${orderId.slice(-8).toUpperCase()}`;
}

/** A payment attempt may start only for a pending-payment order that is unpaid or failed. */
export function canPayOrder(order: { orderStatus: string; paymentStatus: string }): boolean {
  return (
    order.orderStatus === "PENDING_PAYMENT" &&
    (order.paymentStatus === "UNPAID" || order.paymentStatus === "FAILED")
  );
}

/** Maps the post-Stripe-Checkout return hint; unknown values are treated as no hint. */
export function paymentReturnHint(value: string | null | undefined): string | null {
  return value === "success" || value === "failed" || value === "cancelled" || value === "pending"
    ? value
    : null;
}

/** Checkout is only possible with a non-empty cart and no unavailable items. */
export function canCheckout(cart: CartView | null): boolean {
  return cart !== null && cart.items.length > 0 && !cart.hasUnavailableItems;
}

/**
 * Discount shown at checkout, derived from the server-computed cart: the gap
 * between each available item's regular price and its effective unit price.
 * The final order totals are always recomputed by the server at checkout.
 */
export function checkoutDiscountAmount(cart: CartView | null): number {
  if (!cart) {
    return 0;
  }

  const cents = cart.items.reduce((sum, item) => {
    if (!item.available || !item.product || item.unitPrice === null) {
      return sum;
    }

    const discountCents =
      (Math.round(item.product.regularPrice * 100) - Math.round(item.unitPrice * 100)) *
      item.quantity;
    return sum + Math.max(0, discountCents);
  }, 0);

  return cents / 100;
}
