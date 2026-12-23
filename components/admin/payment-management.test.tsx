// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  AdminPaymentDetail,
  AdminPaymentListResult,
  AdminPaymentSummary,
} from "@pixelmart/shared";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

const replaceMock = vi.hoisted(() => vi.fn());

const listAdminPaymentsMock = vi.hoisted(() => vi.fn());
const getAdminPaymentMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}));

vi.mock("@/lib/admin-payments-api", () => ({
  listAdminPayments: listAdminPaymentsMock,
  getAdminPayment: getAdminPaymentMock,
  friendlyAdminPaymentsError: (error: unknown) =>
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

import { PaymentManagement } from "./payment-management";

const adminSession = {
  user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin", image: null },
};

const buyerId = "507f1f77bcf86cd799439012";
const orderId = "507f1f77bcf86cd799439011";
const paymentId = "507f1f77bcf86cd799439030";

function summary(overrides: Partial<AdminPaymentSummary> = {}): AdminPaymentSummary {
  return {
    id: paymentId,
    orderId,
    buyer: { id: buyerId, name: "Ava Buyer", email: "ava@example.com" },
    gateway: "stripe",
    amount: 1400,
    currency: "BDT",
    status: "SUCCESS",
    createdAt: "2026-01-01T00:00:00.000Z",
    paidAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function detail(overrides: Partial<AdminPaymentDetail> = {}): AdminPaymentDetail {
  return {
    ...summary(),
    checkoutSessionId: "cs_test_123",
    paymentIntentId: "pi_test_123",
    failureReason: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    order: { id: orderId, status: "COMPLETED", total: 1400, currency: "BDT" },
    ...overrides,
  };
}

function listResult(
  payments: AdminPaymentSummary[],
  overrides: Partial<AdminPaymentListResult["pagination"]> = {},
): AdminPaymentListResult {
  return {
    payments,
    pagination: {
      page: 1,
      limit: 20,
      total: payments.length,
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
    nextRoot.render(<PaymentManagement apiBaseUrl="http://api.test" />);
  });
  await flush();
}

function setSearchInput(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  sessionMock.current = adminSession;
  sessionMock.pending = false;
  replaceMock.mockReset();
  listAdminPaymentsMock.mockReset();
  getAdminPaymentMock.mockReset();
});

afterEach(() => {
  const current = root;
  root = null;
  if (current) {
    act(() => current.unmount());
  }
  document.body.innerHTML = "";
});

describe("PaymentManagement", () => {
  it("renders a loading state while the session is pending and does not fetch payments", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = true;
    listAdminPaymentsMock.mockResolvedValue(listResult([summary()]));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const testRoot = createRoot(container);
    root = testRoot;
    await act(async () => {
      testRoot.render(<PaymentManagement apiBaseUrl="http://api.test" />);
    });
    await flush();

    expect(document.body.textContent).toContain("Loading payments");
    expect(listAdminPaymentsMock).not.toHaveBeenCalled();

    sessionMock.pending = false;
    await act(async () => {
      testRoot.render(<PaymentManagement apiBaseUrl="http://api.test" />);
    });
    await flush();

    expect(listAdminPaymentsMock).toHaveBeenCalledTimes(1);
  });

  it("redirects logged-out users to login with a callbackUrl", async () => {
    sessionMock.current = null;
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).toHaveBeenCalledWith("/login?callbackUrl=%2Fadmin%2Fpayments");
    expect(listAdminPaymentsMock).not.toHaveBeenCalled();
  });

  it("redirects an authenticated buyer to /unauthorized", async () => {
    sessionMock.current = {
      user: { id: "buyer-1", name: "Buyer", email: "buyer@example.com", role: "buyer", image: null },
    };
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).toHaveBeenCalledWith("/unauthorized");
    expect(listAdminPaymentsMock).not.toHaveBeenCalled();
  });

  it("redirects an authenticated seller to /unauthorized", async () => {
    sessionMock.current = {
      user: { id: "seller-1", name: "Seller", email: "seller@example.com", role: "seller", image: null },
    };
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(listResult([summary()]));

    await render();

    expect(replaceMock).toHaveBeenCalledWith("/unauthorized");
    expect(listAdminPaymentsMock).not.toHaveBeenCalled();
  });

  it("renders payments for an admin without redirecting", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(
      listResult([summary(), summary({ id: "507f1f77bcf86cd799439031", status: "FAILED", paidAt: null })]),
    );
    await render();

    expect(replaceMock).not.toHaveBeenCalled();
    expect(listAdminPaymentsMock).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain("Ava Buyer");
    expect(document.body.textContent).toContain("1400 BDT");
    expect(document.body.textContent).toContain("Successful");
    expect(document.body.textContent).toContain("Failed");
  });

  it("renders an empty state when there are no payments", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(listResult([]));
    await render();
    expect(document.body.textContent).toContain("No payments found.");
  });

  it("renders an error state when the request fails", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = false;
    listAdminPaymentsMock.mockRejectedValue(new Error("boom"));
    await render();
    expect(document.body.textContent).toContain("boom");
  });

  it("debounces rapid search input into a single request after the debounce", async () => {
    vi.useFakeTimers();
    try {
      listAdminPaymentsMock.mockResolvedValue(listResult([summary()]));
      await render();
      listAdminPaymentsMock.mockClear();

      const input = document.getElementById("admin-payment-search") as HTMLInputElement;
      expect(input).toBeTruthy();

      await act(async () => {
        setSearchInput(input, "cs");
      });
      await act(async () => {
        setSearchInput(input, "cs_test");
      });
      await act(async () => {
        setSearchInput(input, "cs_test_123");
      });

      await act(async () => {
        vi.advanceTimersByTime(299);
      });
      const callsBefore = listAdminPaymentsMock.mock.calls.length;

      await act(async () => {
        vi.advanceTimersByTime(1);
      });
      await flush();

      expect(listAdminPaymentsMock.mock.calls.length).toBe(callsBefore + 1);
      expect(listAdminPaymentsMock).toHaveBeenLastCalledWith(
        "http://api.test",
        expect.objectContaining({ search: "cs_test_123", page: 1 }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores an older payment response that resolves after a newer one", async () => {
    vi.useFakeTimers();
    try {
      let resolveFirst: (value: AdminPaymentListResult) => void = () => undefined;
      listAdminPaymentsMock
        .mockImplementationOnce(
          () =>
            new Promise<AdminPaymentListResult>((resolve) => {
              resolveFirst = resolve;
            }),
        )
        .mockResolvedValue(
          listResult([summary({ id: "507f1f77bcf86cd799439040", buyer: { id: buyerId, name: "New", email: "new@example.com" } })]),
        );

      await render();

      const input = document.getElementById("admin-payment-search") as HTMLInputElement;
      expect(input).toBeTruthy();
      await act(async () => {
        setSearchInput(input, "ava@example.com");
      });
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      await flush();

      expect(listAdminPaymentsMock).toHaveBeenCalledTimes(2);

      await act(async () => {
        resolveFirst(listResult([summary({ id: "507f1f77bcf86cd799439050", buyer: { id: buyerId, name: "Stale", email: "stale@example.com" } })]));
        await flush();
      });

      expect(document.body.textContent).toContain("new@example.com");
      expect(document.body.textContent).not.toContain("Stale");
      expect(document.body.textContent).not.toContain("stale@example.com");
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens payment details in a dialog with references and linked order", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(listResult([summary()]));
    getAdminPaymentMock.mockResolvedValue({ payment: detail() });
    await render();

    const viewButton = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "View",
    );
    expect(viewButton).toBeTruthy();

    await act(async () => {
      viewButton?.click();
    });
    await flush();

    expect(getAdminPaymentMock).toHaveBeenCalledWith("http://api.test", paymentId);
    expect(document.body.textContent).toContain("Payment 507f1f77bcf86cd799439030");
    expect(document.body.textContent).toContain("cs_test_123");
    expect(document.body.textContent).toContain("pi_test_123");
    expect(document.body.textContent).toContain("Linked order");
  });

  it("keeps pagination and status filtering working together", async () => {
    sessionMock.current = adminSession;
    sessionMock.pending = false;
    listAdminPaymentsMock.mockResolvedValue(
      listResult([summary()], { page: 2, limit: 20, total: 25, totalPages: 3, hasNextPage: true, hasPreviousPage: true }),
    );
    await render();

    const statusSelect = document.getElementById("admin-payment-status") as HTMLSelectElement;
    await act(async () => {
      statusSelect.value = "FAILED";
      statusSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await flush();

    const nextButton = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "Next",
    );
    expect(nextButton).toBeTruthy();

    await act(async () => {
      nextButton?.click();
    });
    await flush();

    expect(listAdminPaymentsMock).toHaveBeenLastCalledWith(
      "http://api.test",
      expect.objectContaining({ status: "FAILED", page: 2, limit: 20 }),
    );
  });
});