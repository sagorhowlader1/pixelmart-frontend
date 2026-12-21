import { describe, expect, it } from "vitest";

import {
  canDecrementCartQuantity,
  canIncrementCartQuantity,
  cartClearDescription,
  cartItemCountLabel,
  formatCartBadgeCount,
  parseCartQuantityInput,
} from "./cart";

describe("parseCartQuantityInput", () => {
  it("accepts valid quantities and trims whitespace", () => {
    expect(parseCartQuantityInput("1")).toEqual({ quantity: 1, error: null });
    expect(parseCartQuantityInput("  99  ")).toEqual({ quantity: 99, error: null });
    expect(parseCartQuantityInput("05")).toEqual({ quantity: 5, error: null });
  });

  it.each(["", "   ", "abc", "1.5", "-1", "1e2", "+2", "0", "100", "999999999999"])(
    "rejects invalid quantity %j",
    (value) => {
      const result = parseCartQuantityInput(value);
      expect(result.quantity).toBeNull();
      expect(result.error).toContain("between 1 and 99");
    },
  );
});

describe("quantity step helpers", () => {
  it("blocks decrement at minimum and increment at maximum", () => {
    expect(canDecrementCartQuantity(1)).toBe(false);
    expect(canDecrementCartQuantity(2)).toBe(true);
    expect(canIncrementCartQuantity(98)).toBe(true);
    expect(canIncrementCartQuantity(99)).toBe(false);
  });
});

describe("cart labels", () => {
  it("formats item counts with correct pluralization", () => {
    expect(cartItemCountLabel(0)).toBe("0 items");
    expect(cartItemCountLabel(1)).toBe("1 item");
    expect(cartItemCountLabel(7)).toBe("7 items");
  });

  it("caps badge counts for display", () => {
    expect(formatCartBadgeCount(0)).toBe("0");
    expect(formatCartBadgeCount(-5)).toBe("0");
    expect(formatCartBadgeCount(1)).toBe("1");
    expect(formatCartBadgeCount(99)).toBe("99");
    expect(formatCartBadgeCount(100)).toBe("99+");
    expect(formatCartBadgeCount(250)).toBe("99+");
  });

  it("builds clear-cart confirmation text", () => {
    expect(cartClearDescription(1)).toBe("Remove all 1 item from your cart? This can't be undone.");
    expect(cartClearDescription(3)).toBe(
      "Remove all 3 items from your cart? This can't be undone.",
    );
  });
});
