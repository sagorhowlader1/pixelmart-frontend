import { CART_MAX_QUANTITY_PER_ITEM, CART_MIN_QUANTITY } from "@pixelmart/shared";

export interface ParsedCartQuantity {
  quantity: number | null;
  error: string | null;
}

/** Parses a quantity input field before sending it to the cart API. */
export function parseCartQuantityInput(raw: string): ParsedCartQuantity {
  const trimmed = raw.trim();

  if (trimmed === "" || !/^\d+$/.test(trimmed)) {
    return {
      quantity: null,
      error: `Enter a whole number between ${CART_MIN_QUANTITY} and ${CART_MAX_QUANTITY_PER_ITEM}.`,
    };
  }

  const quantity = Number(trimmed);
  if (
    !Number.isInteger(quantity) ||
    quantity < CART_MIN_QUANTITY ||
    quantity > CART_MAX_QUANTITY_PER_ITEM
  ) {
    return {
      quantity: null,
      error: `Quantity must be between ${CART_MIN_QUANTITY} and ${CART_MAX_QUANTITY_PER_ITEM}.`,
    };
  }

  return { quantity, error: null };
}

export function canDecrementCartQuantity(quantity: number): boolean {
  return quantity > CART_MIN_QUANTITY;
}

export function canIncrementCartQuantity(quantity: number): boolean {
  return quantity < CART_MAX_QUANTITY_PER_ITEM;
}

export function cartItemCountLabel(count: number): string {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

/** Keeps the header badge compact while the accessible label exposes the full count. */
export function formatCartBadgeCount(count: number): string {
  if (count <= 0) {
    return "0";
  }

  return count > 99 ? "99+" : String(count);
}

export function cartClearDescription(itemCount: number): string {
  return `Remove all ${cartItemCountLabel(itemCount)} from your cart? This can't be undone.`;
}
