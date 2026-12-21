import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CartView } from "@pixelmart/shared";

const getApiJwtMock = vi.hoisted(() => vi.fn(async () => "test-jwt"));

vi.mock("./auth-client", () => ({
  getApiJwt: getApiJwtMock,
}));

import {
  addCartItem,
  CartApiError,
  clearCart,
  friendlyCartError,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
} from "./cart-api";

const fetchMock = vi.fn();
const API_BASE = "http://api.test";
const PRODUCT_ID = "507f1f77bcf86cd799439011";

const sampleCart: CartView = {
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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  getApiJwtMock.mockReset();
  getApiJwtMock.mockResolvedValue("test-jwt");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cart-api request construction", () => {
  it("gets the cart with bearer auth", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { cart: sampleCart } }));

    const result = await getCart(API_BASE);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/cart`);
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer test-jwt",
    });
    expect(result).toEqual({ cart: sampleCart });
  });

  it("adds an item with POST and only productId/quantity (no buyerId or prices)", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { cart: sampleCart } }, 201));

    const result = await addCartItem(API_BASE, { productId: PRODUCT_ID, quantity: 2 });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/cart/items`);
    expect(init.method).toBe("POST");
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toEqual({ productId: PRODUCT_ID, quantity: 2 });
    expect(body).not.toHaveProperty("buyerId");
    expect(body).not.toHaveProperty("price");
    expect(body).not.toHaveProperty("total");
    expect(result.cart.itemCount).toBe(2);
  });

  it("omits quantity when adding without one so the server default applies", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { cart: sampleCart } }, 201));

    await addCartItem(API_BASE, { productId: PRODUCT_ID });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ productId: PRODUCT_ID });
  });

  it("updates quantity with PATCH to the item path", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { cart: sampleCart } }));

    await updateCartItemQuantity(API_BASE, PRODUCT_ID, { quantity: 4 });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/cart/items/${PRODUCT_ID}`);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({ quantity: 4 });
  });

  it("encodes product IDs in item paths", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { cart: sampleCart } }));

    await updateCartItemQuantity(API_BASE, "abc/123", { quantity: 1 });

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`${API_BASE}/api/cart/items/abc%2F123`);
  });

  it("removes an item with DELETE and no body", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          cart: {
            items: [],
            itemCount: 0,
            subtotal: 0,
            hasUnavailableItems: false,
            updatedAt: null,
          },
        },
      }),
    );

    const result = await removeCartItem(API_BASE, PRODUCT_ID);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/cart/items/${PRODUCT_ID}`);
    expect(init.method).toBe("DELETE");
    expect(init.body).toBeUndefined();
    expect(result.cart.items).toEqual([]);
  });

  it("clears the cart with DELETE on the base path", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: {
          cart: {
            items: [],
            itemCount: 0,
            subtotal: 0,
            hasUnavailableItems: false,
            updatedAt: null,
          },
        },
      }),
    );

    await clearCart(API_BASE);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/cart`);
    expect(init.method).toBe("DELETE");
  });
});

describe("cart-api error handling", () => {
  it("throws CartApiError with status, code, and message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: { code: "PRODUCT_NOT_FOUND", message: "This product is unavailable." },
        },
        404,
      ),
    );

    await expect(addCartItem(API_BASE, { productId: PRODUCT_ID })).rejects.toMatchObject({
      name: "CartApiError",
      status: 404,
      code: "PRODUCT_NOT_FOUND",
    });
  });

  it("falls back to REQUEST_FAILED when the response has no error payload", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 500 }));

    await expect(getCart(API_BASE)).rejects.toMatchObject({
      name: "CartApiError",
      status: 500,
      code: "REQUEST_FAILED",
    });
  });

  it("maps a missing JWT to UNAUTHENTICATED without calling fetch", async () => {
    getApiJwtMock.mockRejectedValue(new Error("no token"));

    await expect(getCart(API_BASE)).rejects.toMatchObject({
      name: "CartApiError",
      status: 401,
      code: "UNAUTHENTICATED",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps friendly messages for known codes and falls back to the API message", () => {
    expect(friendlyCartError(new CartApiError(403, "FORBIDDEN", "Nope"))).toBe(
      "Only Buyer accounts can use the shopping cart.",
    );
    expect(friendlyCartError(new CartApiError(404, "PRODUCT_NOT_FOUND", "Nope"))).toBe(
      "This product is unavailable or does not exist.",
    );
    expect(friendlyCartError(new CartApiError(409, "PRODUCT_UNAVAILABLE", "Nope"))).toBe(
      "This product is no longer available.",
    );
    expect(friendlyCartError(new CartApiError(403, "ACCOUNT_BLOCKED", "Nope"))).toBe(
      "This account is blocked.",
    );
    expect(friendlyCartError(new CartApiError(400, "VALIDATION_ERROR", "Nope"))).toBe(
      "Check the item quantity and try again.",
    );
    expect(friendlyCartError(new CartApiError(418, "OTHER_CODE", "Custom message"))).toBe(
      "Custom message",
    );
    expect(friendlyCartError(new Error("network"))).toBe(
      "We couldn't reach your cart. Check your connection and try again.",
    );
  });
});
