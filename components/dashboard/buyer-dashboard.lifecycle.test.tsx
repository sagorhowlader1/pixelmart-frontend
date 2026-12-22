// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BuyerStats } from "@pixelmart/shared";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

const getBuyerStatsMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/env.browser", () => ({
  getWebApiBaseUrl: () => "http://api.test",
}));

vi.mock("@/lib/dashboard-stats-api", () => ({
  getBuyerStats: getBuyerStatsMock,
  friendlyDashboardStatsError: (error: unknown) =>
    error instanceof Error
      ? error.message
      : "We couldn't load that dashboard statistic. Try again.",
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

import { BuyerDashboard } from "./buyer-dashboard";

const buyerStats: BuyerStats = {
  totalOrders: 4,
  completedOrders: 2,
  pendingOrders: 1,
  cancelledOrders: 1,
  totalReviews: 3,
};

const buyerSession = {
  user: { id: "buyer-1", name: "Ava Buyer", email: "ava@example.com", role: "buyer", image: null },
};

async function render(): Promise<Root> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<BuyerDashboard />);
  });
  return root;
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

function tryAgainButtons(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll("button")).filter(
    (button) => button.textContent === "Try Again",
  ) as HTMLButtonElement[];
}

let root: Root | null = null;

beforeEach(() => {
  sessionMock.current = null;
  sessionMock.pending = false;
  getBuyerStatsMock.mockReset();
});

afterEach(() => {
  if (root) {
    const current = root;
    act(() => current.unmount());
    root = null;
  }
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("BuyerDashboard fetch lifecycle", () => {
  it("does not request while authentication is pending", async () => {
    sessionMock.pending = true;
    sessionMock.current = null;
    root = await render();
    await flush();

    expect(getBuyerStatsMock).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Checking your session");
  });

  it("does not request for an unauthenticated user", async () => {
    sessionMock.pending = false;
    sessionMock.current = null;
    root = await render();
    await flush();

    expect(getBuyerStatsMock).not.toHaveBeenCalled();
  });

  it("does not request for a non-buyer user", async () => {
    sessionMock.pending = false;
    sessionMock.current = {
      user: { id: "seller-1", name: "S", email: "s@example.com", role: "seller", image: null },
    };
    root = await render();
    await flush();

    expect(getBuyerStatsMock).not.toHaveBeenCalled();
  });

  it("requests exactly once after a buyer session is ready and shows statistics", async () => {
    sessionMock.pending = false;
    sessionMock.current = buyerSession;
    getBuyerStatsMock.mockResolvedValue(buyerStats);

    root = await render();
    await flush();
    await flush();

    expect(getBuyerStatsMock).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain("Total Orders");
    expect(document.body.textContent).toContain("4");
    expect(document.body.textContent).toContain("Total Reviews");
  });

  it("displays the error state and retries with a fresh request", async () => {
    sessionMock.pending = false;
    sessionMock.current = buyerSession;
    getBuyerStatsMock.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(buyerStats);

    root = await render();
    await flush();

    expect(document.body.textContent).toContain("Unable to Load Statistics");

    const retry = tryAgainButtons()[0];
    expect(retry).toBeDefined();

    await act(async () => {
      retry?.click();
    });
    await flush();
    await flush();

    expect(getBuyerStatsMock).toHaveBeenCalledTimes(2);
    expect(document.body.textContent).toContain("Total Orders");
  });

  it("aborts the in-flight request on unmount and ignores a late resolution", async () => {
    sessionMock.pending = false;
    sessionMock.current = buyerSession;

    const abortSpy = vi.fn();
    const originalAbort = AbortController.prototype.abort;
    AbortController.prototype.abort = function (this: AbortController) {
      abortSpy();
      return originalAbort.call(this);
    };

    let resolveRequest!: (value: BuyerStats) => void;
    getBuyerStatsMock.mockImplementation(
      (_url: string, options?: { signal?: AbortSignal }) =>
        new Promise<BuyerStats>((resolve) => {
          void options?.signal;
          resolveRequest = resolve;
        }),
    );

    root = await render();
    await flush();
    expect(getBuyerStatsMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      root?.unmount();
    });
    root = null;
    await act(async () => {
      await Promise.resolve();
    });

    expect(abortSpy).toHaveBeenCalled();

    await act(async () => {
      resolveRequest(buyerStats);
    });
    expect(document.body.textContent).not.toContain("Total Orders");
    expect(document.body.textContent).not.toContain("Your activity");
  });
});
