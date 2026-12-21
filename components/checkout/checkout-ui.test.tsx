import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CartView } from "@pixelmart/shared";

import { CheckoutContent } from "./checkout-content";

const PRODUCT_ID = "507f1f77bcf86cd799439011";
const OTHER_PRODUCT_ID = "507f1f77bcf86cd799439012";

const availableCart: CartView = {
  items: [
    {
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
    },
  ],
  itemCount: 2,
  subtotal: 98,
  discount: 20,
  total: 78,
  currency: "BDT",
  hasUnavailableItems: false,
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const unavailableCart: CartView = {
  items: [
    {
      productId: OTHER_PRODUCT_ID,
      quantity: 1,
      available: false,
      product: null,
      unitPrice: null,
      lineTotal: null,
      addedAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    },
  ],
  itemCount: 1,
  subtotal: 0,
  discount: 0,
  total: 0,
  currency: "BDT",
  hasUnavailableItems: true,
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const emptyCart: CartView = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  discount: 0,
  total: 0,
  currency: "BDT",
  hasUnavailableItems: false,
  updatedAt: null,
};

type CheckoutOverrides = Partial<React.ComponentProps<typeof CheckoutContent>>;

function renderCheckout(overrides: CheckoutOverrides = {}): string {
  return renderToStaticMarkup(
    <CheckoutContent
      cart={availableCart}
      isLoading={false}
      error={null}
      actionError={null}
      isSubmitting={false}
      onRetry={() => undefined}
      onPlaceOrder={() => undefined}
      {...overrides}
    />,
  );
}

function hasDisabledAttribute(html: string): boolean {
  return /\sdisabled(?:=""|(?=[\s>]))/.test(html);
}

describe("CheckoutContent", () => {
  it("renders the loading state", () => {
    const html = renderCheckout({ isLoading: true, cart: null });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading checkout...");
  });

  it("renders the load error state with retry action", () => {
    const html = renderCheckout({ cart: null, error: "Orders are temporarily unavailable." });

    expect(html).toContain('role="alert"');
    expect(html).toContain("Orders are temporarily unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders the empty-cart state with a catalog link", () => {
    const html = renderCheckout({ cart: emptyCart });

    expect(html).toContain("Your cart is empty");
    expect(html).toContain('href="/explore"');
    expect(html).toContain("Browse products");
    expect(html).not.toContain("Place order");
  });

  it("renders items, server totals, the payment notice, and the place-order action", () => {
    const html = renderCheckout();

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain("2 × BDT 39.00");
    expect(html).toContain("BDT 98.00");
    expect(html).toContain("BDT 78.00");
    expect(html).not.toContain("−BDT");
    expect(html).toContain("Total");
    expect(html).toContain("Place order");
    expect(html).toContain("pending payment");
    expect(html).toContain("Stripe");
    expect(html).toContain("no payment is taken on this step");
    expect(html).not.toContain("Pay now");
  });

  it("renders checkout action errors", () => {
    const html = renderCheckout({
      actionError: "One or more items in your cart are no longer available.",
    });

    expect(html).toContain('role="alert"');
    expect(html).toContain("One or more items in your cart are no longer available.");
  });

  it("blocks checkout when an item is unavailable and guides back to the cart", () => {
    const html = renderCheckout({ cart: unavailableCart });

    expect(html).toContain("Unavailable product");
    expect(html).toContain("Unavailable");
    expect(html).toContain('href="/cart"');
    expect(html).toContain("Remove unavailable items from your cart to continue.");

    const button = html.match(/<button[^>]*>Place order<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(button)).toBe(true);
  });

  it("disables the place-order button while submitting", () => {
    const html = renderCheckout({ isSubmitting: true });

    expect(html).toContain("Placing order…");
    const button = html.match(/<button[^>]*>Placing order…<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(button)).toBe(true);
  });
});
