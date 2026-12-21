import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OrderListResult, OrderView } from "@pixelmart/shared";

const getApiJwtMock = vi.hoisted(() => vi.fn(async () => "test-jwt"));

vi.mock("./auth-client", () => ({
  getApiJwt: getApiJwtMock,
}));

import {
  OrdersApiError,
  checkout,
  friendlyOrderError,
  getOrder,
  getOrders,
  initiatePayment,
  isTrustedGatewayUrl,
} from "./orders-api";

const fetchMock = vi.fn();
const API_BASE = "http://api.test";
const ORDER_ID = "507f1f77bcf86cd799439020";
const IDEMPOTENCY_KEY = "3f8a1c2e-1234-4abc-9def-0123456789ab";

const sampleOrder: OrderView = {
  id: ORDER_ID,
  items: [
    {
      productId: "507f1f77bcf86cd799439011",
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

describe("orders-api request construction", () => {
  it("checks out with POST, an empty body, and the idempotency key header (no totals or buyerId)", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { order: sampleOrder } }, 201));

    const result = await checkout(API_BASE, IDEMPOTENCY_KEY);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/orders/checkout`);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer test-jwt",
      "Idempotency-Key": IDEMPOTENCY_KEY,
    });
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toEqual({});
    expect(body).not.toHaveProperty("total");
    expect(body).not.toHaveProperty("buyerId");
    expect(body).not.toHaveProperty("items");
    expect(result.order.id).toBe(ORDER_ID);
    expect(result.order.paymentStatus).toBe("UNPAID");
  });

  it("lists orders with pagination query parameters", async () => {
    const listResult: OrderListResult = {
      orders: [sampleOrder],
      total: 1,
      page: 2,
      limit: 12,
      totalPages: 1,
    };
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: listResult }));

    const result = await getOrders(API_BASE, { page: 2, limit: 12 });

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`${API_BASE}/api/orders?page=2&limit=12`);
    expect(result).toEqual(listResult);
  });

  it("omits the query string when no pagination is given", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: { orders: [], total: 0, page: 1, limit: 12, totalPages: 0 },
      }),
    );

    await getOrders(API_BASE);

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`${API_BASE}/api/orders`);
  });

  it("initiates payment with an empty body and no client amounts or identity", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: true,
          data: {
            payment: {
              orderId: ORDER_ID,
              checkoutSessionId: "cs_test_abc123",
              amount: 78,
              currency: "BDT",
              gatewayUrl: "https://checkout.stripe.com/c/pay/cs_test_abc123",
            },
          },
        },
        201,
      ),
    );

    const result = await initiatePayment(API_BASE, ORDER_ID);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE}/api/orders/${ORDER_ID}/payments/initiate`);
    expect(init.method).toBe("POST");
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toEqual({});
    expect(body).not.toHaveProperty("amount");
    expect(body).not.toHaveProperty("currency");
    expect(body).not.toHaveProperty("buyerId");
    expect(result.payment.gatewayUrl).toContain("checkout.stripe.com");
    expect(JSON.stringify(result)).not.toContain("sk_test");
    expect(JSON.stringify(result)).not.toContain("whsec_");
  });

  it("only trusts HTTPS Stripe gateway URLs", () => {
    expect(isTrustedGatewayUrl("https://checkout.stripe.com/c/pay/cs_test_123")).toBe(true);
    expect(isTrustedGatewayUrl("https://pay.stripe.com/pay")).toBe(true);
    expect(isTrustedGatewayUrl("https://example.com/pay.php")).toBe(false);
    expect(isTrustedGatewayUrl("http://checkout.stripe.com/c/pay/cs_test_123")).toBe(false);
    expect(isTrustedGatewayUrl("https://checkout.stripe.com.evil.example/pay")).toBe(false);
    expect(isTrustedGatewayUrl("not a url")).toBe(false);
  });

  it("gets one order by encoded id", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { order: sampleOrder } }));

    const result = await getOrder(API_BASE, ORDER_ID);

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(`${API_BASE}/api/orders/${ORDER_ID}`);
    expect(result.order).toEqual(sampleOrder);
  });
});

describe("orders-api error handling", () => {
  it("throws OrdersApiError with status, code, and message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { success: false, error: { code: "EMPTY_CART", message: "Your cart is empty." } },
        400,
      ),
    );

    await expect(checkout(API_BASE, IDEMPOTENCY_KEY)).rejects.toMatchObject({
      name: "OrdersApiError",
      status: 400,
      code: "EMPTY_CART",
    });
  });

  it("falls back to REQUEST_FAILED when the response has no error payload", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 500 }));

    await expect(getOrders(API_BASE)).rejects.toMatchObject({
      name: "OrdersApiError",
      status: 500,
      code: "REQUEST_FAILED",
    });
  });

  it("maps a missing JWT to UNAUTHENTICATED without calling fetch", async () => {
    getApiJwtMock.mockRejectedValue(new Error("no token"));

    await expect(checkout(API_BASE, IDEMPOTENCY_KEY)).rejects.toMatchObject({
      name: "OrdersApiError",
      status: 401,
      code: "UNAUTHENTICATED",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an unreachable API separately from an API error response", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(getOrders(API_BASE)).rejects.toMatchObject({
      name: "OrdersApiError",
      status: 0,
      code: "API_UNREACHABLE",
    });
  });

  it("maps friendly messages for known codes and falls back to the API message", () => {
    expect(friendlyOrderError(new OrdersApiError(403, "FORBIDDEN", "Nope"))).toBe(
      "Only Buyer accounts can place and view orders.",
    );
    expect(friendlyOrderError(new OrdersApiError(400, "EMPTY_CART", "Nope"))).toBe(
      "Your cart is empty. Add a product before checking out.",
    );
    expect(friendlyOrderError(new OrdersApiError(409, "PRODUCT_UNAVAILABLE", "Nope"))).toBe(
      "One or more items in your cart are no longer available.",
    );
    expect(friendlyOrderError(new OrdersApiError(404, "ORDER_NOT_FOUND", "Nope"))).toBe(
      "We couldn't find that order.",
    );
    expect(friendlyOrderError(new OrdersApiError(403, "ACCOUNT_BLOCKED", "Nope"))).toBe(
      "This account is blocked.",
    );
    expect(friendlyOrderError(new OrdersApiError(418, "OTHER_CODE", "Custom message"))).toBe(
      "Custom message",
    );
    expect(friendlyOrderError(new Error("network"))).toBe(
      "We couldn't reach your orders. Check your connection and try again.",
    );
  });
});
