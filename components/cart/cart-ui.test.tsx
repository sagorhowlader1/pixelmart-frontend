import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CartView } from "@pixelmart/shared";

import { CartContent } from "./cart-content";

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
        regularPrice: 29,
        discountPrice: 19,
        fileType: "ZIP archive",
      },
      unitPrice: 19,
      lineTotal: 38,
      addedAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    },
  ],
  itemCount: 2,
  subtotal: 38,
  hasUnavailableItems: false,
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const unavailableCart: CartView = {
  items: [
    {
      productId: OTHER_PRODUCT_ID,
      quantity: 3,
      available: false,
      product: null,
      unitPrice: null,
      lineTotal: null,
      addedAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    },
  ],
  itemCount: 3,
  subtotal: 0,
  hasUnavailableItems: true,
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const emptyCart: CartView = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  hasUnavailableItems: false,
  updatedAt: null,
};

type CartContentOverrides = Partial<React.ComponentProps<typeof CartContent>>;

function renderCart(overrides: CartContentOverrides = {}): string {
  return renderToStaticMarkup(
    <CartContent
      cart={availableCart}
      isLoading={false}
      error={null}
      actionError={null}
      pendingItems={{}}
      isClearing={false}
      onRetry={() => undefined}
      onRemoveItem={() => undefined}
      onUpdateQuantity={() => undefined}
      onClearCart={() => undefined}
      {...overrides}
    />,
  );
}

function hasDisabledAttribute(html: string): boolean {
  return /\sdisabled(?:=""|(?=[\s>]))/.test(html);
}

describe("CartContent", () => {
  it("renders the loading state", () => {
    const html = renderCart({ isLoading: true, cart: null });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading your cart...");
  });

  it("renders the error state with retry action", () => {
    const html = renderCart({ cart: null, error: "The cart is temporarily unavailable." });

    expect(html).toContain("We couldn&#x27;t load your cart.");
    expect(html).toContain("The cart is temporarily unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders the default error message when cart is missing", () => {
    const html = renderCart({ cart: null });

    expect(html).toContain("Your cart could not be loaded. Try again.");
  });

  it("renders the empty state with a link to the catalog", () => {
    const html = renderCart({ cart: emptyCart });

    expect(html).toContain("Your cart is empty");
    expect(html).toContain('href="/explore"');
    expect(html).toContain("Browse products");
    expect(html).not.toContain("Order summary");
  });

  it("renders an available item with thumbnail, prices, quantity, and subtotal", () => {
    const html = renderCart();

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("ZIP archive");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain('alt="Bundle cover"');
    expect(html).toContain("BDT 19.00");
    expect(html).toContain("BDT 29.00");
    expect(html).toContain("each");
    expect(html).toContain('id="cart-quantity-507f1f77bcf86cd799439011"');
    expect(html).toContain('value="2"');
    expect(html).toContain("Order summary");
    expect(html).toContain("2 items");
    expect(html).toContain("BDT 38.00");
    expect(html).toContain("Clear cart");
    expect(html).toContain("Proceed to checkout");
    expect(html).toContain('href="/checkout"');
    expect(html).toContain(
      "Orders are created as pending payment, then paid securely with Stripe.",
    );
  });

  it("shows discount pricing only when the discount is a valid lower price", () => {
    const noDiscount: CartView = {
      ...availableCart,
      items: [
        {
          ...availableCart.items[0]!,
          product: { ...availableCart.items[0]!.product!, discountPrice: null },
          unitPrice: 29,
          lineTotal: 58,
        },
      ],
      subtotal: 58,
    };

    const html = renderCart({ cart: noDiscount });

    expect(html).toContain("BDT 29.00");
    expect(html).not.toContain("line-through");
  });

  it("renders action errors above the cart", () => {
    const html = renderCart({ actionError: "This product is no longer available." });

    expect(html).toContain('role="alert"');
    expect(html).toContain("This product is no longer available.");
  });

  it("marks unavailable items clearly and excludes any leaked product details", () => {
    const html = renderCart({ cart: unavailableCart });

    expect(html).toContain("Unavailable");
    expect(html).toContain("This product is no longer available.");
    expect(html).toContain("Quantity in cart: 3");
    expect(html).toContain("excluded from your subtotal");
    expect(html).toContain("Some items in your cart are no longer available.");
    expect(html).toContain("The subtotal excludes unavailable items.");
    expect(html).toContain('aria-label="Remove unavailable item from cart"');
    expect(html).toContain("BDT 0.00");
    expect(html).not.toContain("cart-quantity-507f1f77bcf86cd799439012");
  });

  it("disables controls for an item while an update is pending", () => {
    const html = renderCart({ pendingItems: { [PRODUCT_ID]: "update" } });

    expect(html).toContain("Updating…");
    const input = html.match(/<input[^>]*id="cart-quantity-[^"]*"[^>]*>/)?.[0] ?? "";
    expect(hasDisabledAttribute(input)).toBe(true);
    const removeButton =
      html.match(/<button[^>]*aria-label="Remove Pro Creator Bundle from cart"[^>]*>/)?.[0] ?? "";
    expect(hasDisabledAttribute(removeButton)).toBe(true);
    // Clear cart is also disabled while any item action is pending.
    const clearButton = html.match(/<button[^>]*>Clear cart<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(clearButton)).toBe(true);
  });

  it("shows a removing state and disables the remove button", () => {
    const html = renderCart({ pendingItems: { [PRODUCT_ID]: "remove" } });

    expect(html).toContain("Removing…");
    const removeButton =
      html.match(/<button[^>]*aria-label="Remove Pro Creator Bundle from cart"[^>]*>/)?.[0] ?? "";
    expect(hasDisabledAttribute(removeButton)).toBe(true);
  });

  it("disables steppers at quantity bounds", () => {
    const atMin: CartView = {
      ...availableCart,
      items: [{ ...availableCart.items[0]!, quantity: 1, lineTotal: 19 }],
      itemCount: 1,
      subtotal: 19,
    };
    const minHtml = renderCart({ cart: atMin });
    const decrement =
      minHtml.match(/<button[^>]*aria-label="Decrease quantity[^"]*"[^>]*>/)?.[0] ?? "";
    const increment =
      minHtml.match(/<button[^>]*aria-label="Increase quantity[^"]*"[^>]*>/)?.[0] ?? "";
    expect(hasDisabledAttribute(decrement)).toBe(true);
    expect(hasDisabledAttribute(increment)).toBe(false);

    const atMax: CartView = {
      ...availableCart,
      items: [{ ...availableCart.items[0]!, quantity: 99, lineTotal: 1881 }],
      itemCount: 99,
      subtotal: 1881,
    };
    const maxHtml = renderCart({ cart: atMax });
    const maxDecrement =
      maxHtml.match(/<button[^>]*aria-label="Decrease quantity[^"]*"[^>]*>/)?.[0] ?? "";
    const maxIncrement =
      maxHtml.match(/<button[^>]*aria-label="Increase quantity[^"]*"[^>]*>/)?.[0] ?? "";
    expect(hasDisabledAttribute(maxDecrement)).toBe(false);
    expect(hasDisabledAttribute(maxIncrement)).toBe(true);
  });

  it("disables the clear button while clearing", () => {
    const html = renderCart({ isClearing: true });

    expect(html).toContain("Clearing cart…");
    const clearButton = html.match(/<button[^>]*>Clearing cart…<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(clearButton)).toBe(true);
  });
});
