// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  AdminOrderDetail,
  AdminOrderListResult,
  AdminOrderSummary,
} from "@pixelmart/shared";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

const replaceMock = vi.hoisted(() => vi.fn());

const listAdminOrdersMock = vi.hoisted(() => vi.fn());
const getAdminOrderMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}));

vi.mock("@/lib/admin-orders-api", () => ({
  listAdminOrders: listAdminOrdersMock,
  getAdminOrder: getAdminOrderMock,
  friendlyAdminOrdersError: (error: unknown) =>
    error instanceof Error ? error.message : "We couldn't complete that request. Try again.",
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: sessionMock.current,
      isPending: sessionMock.pending,
    }),
  },
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

import { OrderManagement } from "./order-management";

const adminSession = {
  user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin", image: null },
};

const buyerId = "507f1f77bcf86cd799439012";
const orderId = "507f1f77bcf86cd799439011";

function summary(overrides: Partial<AdminOrderSummary> = {}): AdminOrderSummary {
  return {
    id: orderId,
    buyer: { id: buyerId, name: "Ava Buyer", email: "ava@example.com" },
    itemCount: 2,
    subtotal: 1500,
    discount: 100,
    total: 1400,
    currency: "BDT",
    orderStatus: "COMPLETED",
    paymentStatus: "PAID",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function detail(overrides: Partial<AdminOrderDetail> = {}): AdminOrderDetail {
  return {
    ...summary(),
    items: [
      {
        productId: "507f1f77bcf86cd799439031",
        name: "E-book",
        slug: "e-book",
        thumbnail: { url: "https://example.com/ebook.png" },
        fileType: "application/pdf",
        quantity: 1,
        regularPrice: 1500,
        discountPrice: 100,
        unitPrice: 1400,
        lineTotal: 1400,
      },
    ],
    payment: {
      id: "507f1f77bcf86cd799439041",
      status: "SUCCESS",
      amount: 1400,
      currency: "BDT",
      paidAt: "2026-01-01T00:00:00.000Z",
      checkoutSessionId: "cs_test_123",
      paymentIntentId: "pi_test_123",
    },
    ...overrides,
  };
}

function listResult(
  orders: AdminOrderSummary[],
  overrides: Partial<AdminOrderListResult["pagination"]> = {},
): AdminOrderListResult {
  return {
    orders,
    pagination: {
      page: 1,
      limit: 20,
      total: orders.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      ...overrides,
    },
  };
}

let root: Root | null = null;

async function render(): Promise<void> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const nextRoot = createRoot(container);
  root = nextRoot;
  await act(async () => {
    nextRoot.render(<OrderManagement apiBaseUrl="http://api.test" />);
  });
  await flush();
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

// Simulate typing into the controlled search input so React's onChange fires.
function setSearchInput(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

beforeEach(() => {
  sessionMock.current = adminSession;
  sessionMock.pending = false;
  replaceMock.mockReset();
  listAdminOrdersMock.mockReset();
  getAdminOrderMock.mockReset();
});

afterEach(() => {
  const current = root;
  root = null;
  if (current) {
    act(() => current.unmount());
  }
  document.body.innerHTML = "";
});

describe("OrderManagement", () => {
  it("renders a loading state initially", async () => {
    listAdminOrdersMock.mockReturnValue(new Promise(() => undefined));
    await render();
    expect(document.body.textContent).toContain("Loading orders");
  });

  it("renders an empty state when there are no orders", async () => {
    listAdminOrdersMock.mockResolvedValue(listResult([]));
    await render();
    expect(document.body.textContent).toContain("No orders found.");
  });

  it("renders an error state when the request fails", async () => {
    listAdminOrdersMock.mockRejectedValue(new Error("boom"));
    await render();
    expect(document.body.textContent).toContain("boom");
  });

  it("renders orders with buyer, total and statuses", async () => {
    listAdminOrdersMock.mockResolvedValue(
      listResult([summary(), summary({ id: "507f1f77bcf86cd799439055", orderStatus: "PENDING_PAYMENT", paymentStatus: "UNPAID" })]),
    );
    await render();

    expect(document.body.textContent).toContain("Ava Buyer");
    expect(document.body.textContent).toContain("ava@example.com");
    expect(document.body.textContent).toContain("1400 BDT");
    expect(document.body.textContent).toContain("COMPLETED");
    expect(document.body.textContent).toContain("PENDING_PAYMENT");
    expect(document.body.textContent).toContain("Page 1 of 1");
  });

  it("opens order details in a dialog", async () => {
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));
    getAdminOrderMock.mockResolvedValue({ order: detail() });
    await render();

    const viewButton = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "View",
    );
    expect(viewButton).toBeTruthy();

    await act(async () => {
      viewButton?.click();
    });
    await flush();

    expect(getAdminOrderMock).toHaveBeenCalledWith("http://api.test", orderId);
    expect(document.body.textContent).toContain("Order 507f1f77bcf86cd799439011");
    expect(document.body.textContent).toContain("E-book");
    expect(document.body.textContent).toContain("cs_test_123");
  });

  it("re-fetches when the status filter changes", async () => {
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));
    await render();

    const statusSelect = document.getElementById("admin-order-status") as HTMLSelectElement;
    expect(statusSelect).toBeTruthy();

    await act(async () => {
      statusSelect.value = "CANCELLED";
      statusSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await flush();

    expect(listAdminOrdersMock).toHaveBeenLastCalledWith(
      "http://api.test",
      expect.objectContaining({ status: "CANCELLED", page: 1 }),
    );
  });

  it("debounces rapid search input into a single request after the debounce", async () => {
    vi.useFakeTimers();
    try {
      listAdminOrdersMock.mockResolvedValue(listResult([summary()]));
      await render();

      // Clear the initial request so we assert only debounced search requests.
      listAdminOrdersMock.mockClear();

      const input = document.getElementById("admin-order-search") as HTMLInputElement;
      expect(input).toBeTruthy();

      // Type several characters quickly; only the last should trigger a request.
      await act(async () => {
        setSearchInput(input, "a");
      });
      await act(async () => {
        setSearchInput(input, "av");
      });
      await act(async () => {
        setSearchInput(input, "ava");
      });

      // Before the debounce elapses, no additional request should fire.
      await act(async () => {
        vi.advanceTimersByTime(299);
      });
      const callsBefore = listAdminOrdersMock.mock.calls.length;

      await act(async () => {
        vi.advanceTimersByTime(1);
      });
      await flush();

      expect(listAdminOrdersMock.mock.calls.length).toBe(callsBefore + 1);
      expect(listAdminOrdersMock).toHaveBeenLastCalledWith(
        "http://api.test",
        expect.objectContaining({ search: "ava", page: 1 }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores an older search response that resolves after a newer one", async () => {
    vi.useFakeTimers();
    try {
      // First (initial, empty search) request returns a deferred we control.
      let resolveFirst: (value: AdminOrderListResult) => void = () => undefined;
      listAdminOrdersMock
        .mockImplementationOnce(
          () =>
            new Promise<AdminOrderListResult>((resolve) => {
              resolveFirst = resolve;
            }),
        )
        // Subsequent requests resolve with the newer result.
        .mockResolvedValue(
          listResult([summary({ id: "new-order", buyer: { id: buyerId, name: "New", email: "new@example.com" } })]),
        );

      await render();

      // Trigger a new search (after debounce) that resolves immediately.
      const input = document.getElementById("admin-order-search") as HTMLInputElement;
      expect(input).toBeTruthy();
await act(async () => {
      setSearchInput(input, "ava@example.com");
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    await flush();

    expect(listAdminOrdersMock).toHaveBeenCalledTimes(2);

      // Now resolve the older (first) request late with stale data.
      await act(async () => {
        resolveFirst(
          listResult([
            summary({ id: "stale-order", buyer: { id: buyerId, name: "Stale", email: "stale@example.com" } }),
          ]),
        );
        await flush();
      });

      // The stale response must NOT overwrite the newer result.
      expect(document.body.textContent).toContain("new@example.com");
      expect(document.body.textContent).not.toContain("Stale");
      expect(document.body.textContent).not.toContain("old@example.com");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps pagination and status filtering working together", async () => {
    listAdminOrdersMock.mockResolvedValue(
      listResult([summary()], { page: 2, limit: 20, total: 25, totalPages: 3, hasNextPage: true, hasPreviousPage: true }),
    );
    await render();

    const statusSelect = document.getElementById("admin-order-status") as HTMLSelectElement;
    await act(async () => {
      statusSelect.value = "PENDING_PAYMENT";
      statusSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await flush();

    // Status change resets to page 1; Next advances to page 2.
    const nextButton = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "Next",
    );
    expect(nextButton).toBeTruthy();

    await act(async () => {
      nextButton?.click();
    });
    await flush();

    expect(listAdminOrdersMock).toHaveBeenLastCalledWith(
      "http://api.test",
      expect.objectContaining({ status: "PENDING_PAYMENT", page: 2, limit: 20 }),
    );
  });

  it("shows a loading state while the session is pending and does not fetch orders", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = true;
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const testRoot = createRoot(container);
    root = testRoot;
    await act(async () => {
      testRoot.render(<OrderManagement apiBaseUrl="http://api.test" />);
    });
    await flush();

    // Placeholder loading state, and no list request before auth is confirmed.
    expect(document.body.textContent).toContain("Loading orders");
    expect(listAdminOrdersMock).not.toHaveBeenCalled();

    // Resolve the session to an admin; a re-render should then fire the request.
    sessionMock.pending = false;
    await act(async () => {
      testRoot.render(<OrderManagement apiBaseUrl="http://api.test" />);
    });
    await flush();

    expect(listAdminOrdersMock).toHaveBeenCalledTimes(1);
  });

  it("redirects logged-out users to login with a callbackUrl", async () => {
    sessionMock.current = null;
    sessionMock.pending = false;
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).toHaveBeenCalledWith(
      "/login?callbackUrl=%2Fadmin%2Forders",
    );
    expect(listAdminOrdersMock).not.toHaveBeenCalled();
  });

  it("redirects an authenticated buyer to /unauthorized", async () => {
    sessionMock.current = {
      user: { id: "buyer-1", name: "Buyer", email: "buyer@example.com", role: "buyer", image: null },
    };
    sessionMock.pending = false;
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).toHaveBeenCalledWith("/unauthorized");
    expect(listAdminOrdersMock).not.toHaveBeenCalled();
  });

  it("redirects an authenticated seller to /unauthorized", async () => {
    sessionMock.current = {
      user: { id: "seller-1", name: "Seller", email: "seller@example.com", role: "seller", image: null },
    };
    sessionMock.pending = false;
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).toHaveBeenCalledWith("/unauthorized");
    expect(listAdminOrdersMock).not.toHaveBeenCalled();
  });

  it("renders orders for an admin without redirecting", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = false;
    listAdminOrdersMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).not.toHaveBeenCalled();
    expect(listAdminOrdersMock).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain("Ava Buyer");
  });
});