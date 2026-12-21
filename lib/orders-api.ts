import {
  API_ROUTES,
  type OrderListQuery,
  type OrderListResult,
  type OrderView,
  type PaymentInitiationView,
} from "@pixelmart/shared";

import { getApiJwt } from "./auth-client";

export class OrdersApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  public constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "OrdersApiError";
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
    throw new OrdersApiError(
      401,
      "UNAUTHENTICATED",
      "Your session expired. Sign in again to view your orders.",
    );
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    });
  } catch {
    throw new OrdersApiError(
      0,
      "API_UNREACHABLE",
      "The orders API could not be reached. Check that the API is running and accessible from this web origin.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    ApiResponse<TData> | ApiFailure | null;

  if (!response.ok || !payload || !("success" in payload)) {
    const failure = payload as ApiFailure | null;
    throw new OrdersApiError(
      response.status,
      failure?.error?.code ?? "REQUEST_FAILED",
      failure?.error?.message ?? "The request could not be completed.",
    );
  }

  return payload.data;
}

function orderPath(orderId: string): string {
  return API_ROUTES.ORDERS.BY_ID.replace(":id", encodeURIComponent(orderId));
}

/**
 * Creates an order from the buyer's server-side cart. The idempotency key makes
 * retries safe: repeating the same key returns the originally created order.
 * No prices, totals, or buyer identity are ever sent.
 */
export function checkout(
  apiBaseUrl: string,
  idempotencyKey: string,
): Promise<{ order: OrderView }> {
  return request(apiBaseUrl, API_ROUTES.ORDERS.CHECKOUT, {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({}),
  });
}

export function getOrders(
  apiBaseUrl: string,
  query: Partial<OrderListQuery> = {},
): Promise<OrderListResult> {
  const params = new URLSearchParams();
  if (query.page !== undefined) {
    params.set("page", String(query.page));
  }
  if (query.limit !== undefined) {
    params.set("limit", String(query.limit));
  }

  const suffix = params.toString() ? `?${params.toString()}` : "";
  return request(apiBaseUrl, `${API_ROUTES.ORDERS.BASE}${suffix}`);
}

export function getOrder(apiBaseUrl: string, orderId: string): Promise<{ order: OrderView }> {
  return request(apiBaseUrl, orderPath(orderId));
}

/**
 * Starts a Stripe Checkout payment for an unpaid order. Sends no amount, currency, or
 * buyer identity — the server loads the order and uses its stored total. The returned
 * hosted Checkout URL is the only redirect target.
 */
export function initiatePayment(
  apiBaseUrl: string,
  orderId: string,
): Promise<{ payment: PaymentInitiationView }> {
  return request(
    apiBaseUrl,
    API_ROUTES.ORDERS.PAYMENT_INITIATE.replace(":id", encodeURIComponent(orderId)),
    {
      method: "POST",
      body: JSON.stringify({}),
    },
  );
}

/** True only for HTTPS URLs on a Stripe host, so redirects cannot be tampered with. */
export function isTrustedGatewayUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "checkout.stripe.com" || url.hostname.endsWith(".stripe.com"))
    );
  } catch {
    return false;
  }
}

export function friendlyOrderError(error: unknown): string {
  if (error instanceof OrdersApiError) {
    const messages: Record<string, string> = {
      API_UNREACHABLE:
        "The orders API could not be reached. Check that the API is running and accessible from this web origin.",
      UNAUTHENTICATED: "Your session expired. Sign in again to view your orders.",
      FORBIDDEN: "Only Buyer accounts can place and view orders.",
      ACCOUNT_BLOCKED: "This account is blocked.",
      EMPTY_CART: "Your cart is empty. Add a product before checking out.",
      PRODUCT_UNAVAILABLE: "One or more items in your cart are no longer available.",
      INVALID_CART_ITEM: "Your cart contains an invalid item. Review your cart and try again.",
      INVALID_TOTAL: "This order total is invalid. Review your cart and try again.",
      ORDER_NOT_FOUND: "We couldn't find that order.",
      ORDER_ALREADY_PAID: "This order has already been paid.",
      ORDER_NOT_PAYABLE: "This order cannot be paid right now.",
      PAYMENT_NOT_CONFIGURED: "Payments are not available right now. Try again later.",
      PAYMENT_INIT_FAILED: "Payment could not be started. Try again.",
      PAYMENT_CURRENCY_MISMATCH: "This order currency cannot be paid right now.",
      INVALID_ID: "That order link is invalid.",
      VALIDATION_ERROR: "Check your cart and try again.",
      DATABASE_UNAVAILABLE: "Orders are temporarily unavailable. Try again shortly.",
    };

    return messages[error.code] ?? error.message;
  }

  return "We couldn't reach your orders. Check your connection and try again.";
}
