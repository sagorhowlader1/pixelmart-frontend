import {
  API_ROUTES,
  type CartAddItemInput,
  type CartUpdateItemInput,
  type CartView,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class CartApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CartApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiResponse<TData> {
  success: true;
  data: TData;
}

interface ApiFailure {
  error?: { code?: string; message?: string };
}

async function request<TData>(
  apiBaseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<TData> {
  let token: string;
  try {
    token = await getApiJwt();
  } catch {
    throw new CartApiError(
      401,
      "UNAUTHENTICATED",
      "Your session expired. Sign in again to manage your cart.",
    );
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new CartApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

function cartItemPath(productId: string): string {
  return API_ROUTES.CART.ITEM_BY_PRODUCT_ID.replace(":productId", encodeURIComponent(productId));
}

export function getCart(apiBaseUrl: string): Promise<{ cart: CartView }> {
  return request(apiBaseUrl, API_ROUTES.CART.BASE);
}

export function addCartItem(
  apiBaseUrl: string,
  input: CartAddItemInput,
): Promise<{ cart: CartView }> {
  const body: CartAddItemInput = {
    productId: input.productId,
    ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
  };

  return request(apiBaseUrl, API_ROUTES.CART.ITEMS, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateCartItemQuantity(
  apiBaseUrl: string,
  productId: string,
  input: CartUpdateItemInput,
): Promise<{ cart: CartView }> {
  return request(apiBaseUrl, cartItemPath(productId), {
    method: "PATCH",
    body: JSON.stringify({ quantity: input.quantity }),
  });
}

export function removeCartItem(apiBaseUrl: string, productId: string): Promise<{ cart: CartView }> {
  return request(apiBaseUrl, cartItemPath(productId), { method: "DELETE" });
}

export function clearCart(apiBaseUrl: string): Promise<{ cart: CartView }> {
  return request(apiBaseUrl, API_ROUTES.CART.BASE, { method: "DELETE" });
}

export function friendlyCartError(error: unknown): string {
  if (error instanceof CartApiError) {
    const messages: Record<string, string> = {
      UNAUTHENTICATED: "Your session expired. Sign in again to manage your cart.",
      FORBIDDEN: "Only Buyer accounts can use the shopping cart.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      PRODUCT_NOT_FOUND: "This product is unavailable or does not exist.",
      PRODUCT_UNAVAILABLE: "This product is no longer available.",
      CART_ITEM_NOT_FOUND: "This product is not in your cart anymore.",
      INVALID_ID: "That cart item is invalid.",
      VALIDATION_ERROR: "Check the item quantity and try again.",
      DATABASE_UNAVAILABLE: "The cart is temporarily unavailable. Try again shortly.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't reach your cart. Check your connection and try again.";
}
