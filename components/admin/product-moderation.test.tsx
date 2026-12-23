// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminProductSummary, AdminProductView } from "@pixelmart/shared";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

const replaceMock = vi.hoisted(() => vi.fn());

const listPendingAdminProductsMock = vi.hoisted(() => vi.fn());
const getAdminProductMock = vi.hoisted(() => vi.fn());
const rejectAdminProductMock = vi.hoisted(() => vi.fn());
const approveAdminProductMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}));

vi.mock("@/lib/admin-products-api", () => ({
  listPendingAdminProducts: listPendingAdminProductsMock,
  getAdminProduct: getAdminProductMock,
  rejectAdminProduct: rejectAdminProductMock,
  approveAdminProduct: approveAdminProductMock,
  friendlyAdminProductError: (error: unknown) =>
    error instanceof Error ? error.message : "Something went wrong.",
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

import { ProductModeration } from "./product-moderation";

const adminSession = {
  user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin", image: null },
};

const summary: AdminProductSummary = {
  id: "507f1f77bcf86cd799439011",
  sellerId: "507f1f77bcf86cd799439012",
  seller: { id: "507f1f77bcf86cd799439012", name: "Ava Seller", email: "seller@example.com" },
  categoryId: "507f1f77bcf86cd799439013",
  category: { id: "507f1f77bcf86cd799439013", name: "Templates", slug: "templates", active: true },
  name: "Marvin Zimmerman Product",
  slug: "marvin-zimmerman-product",
  thumbnail: {
    url: "https://example.com/thumb.png",
    storageKey: "imgbb/thumb",
    mimeType: "image/png",
    size: 1024,
  },
  regularPrice: 29,
  discountPrice: 19,
  status: "PENDING_REVIEW",
  rejectionReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const detail: AdminProductView = {
  ...summary,
  shortDescription: "A compact description.",
  fullDescription: "A longer description of everything included in the bundle.",
  previewImages: [],
  digitalFile: { originalName: "bundle.zip", mimeType: "application/zip", size: 2048 },
  tags: ["templates"],
  fileType: "ZIP archive",
  fileSize: 2048,
  reviewedBy: null,
  reviewedAt: null,
};

const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

let root: Root | null = null;

async function render(): Promise<void> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const nextRoot = createRoot(container);
  root = nextRoot;
  await act(async () => {
    nextRoot.render(<ProductModeration apiBaseUrl="http://api.test" />);
  });
  await flush();
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

function setReason(textarea: HTMLTextAreaElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    "value",
  )?.set;
  setter?.call(textarea, value);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function rejectButton(): HTMLButtonElement | undefined {
  return Array.from(document.querySelectorAll("button")).find(
    (button) => button.textContent === "Reject product",
  ) as HTMLButtonElement | undefined;
}

async function selectProduct(): Promise<void> {
  // The list selects the first pending product on load; wait for its detail.
  const appeared = await waitForVisible(() => document.getElementById("productRejectReason") !== null, 50);
  if (appeared) {
    return;
  }
  const selectButton = Array.from(document.querySelectorAll("button")).find((button) =>
    button.textContent?.includes("Marvin Zimmerman Product"),
  );
  expect(selectButton).toBeTruthy();
  await act(async () => {
    selectButton?.click();
  });
  await waitFor(() => document.getElementById("productRejectReason") !== null, 100);
}

async function waitForVisible(predicate: () => boolean, attempts: number): Promise<boolean> {
  for (let i = 0; i < attempts; i += 1) {
    if (predicate()) {
      return true;
    }
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
  return predicate();
}

async function waitFor(predicate: () => boolean, attempts = 100): Promise<void> {
  for (let i = 0; i < attempts; i += 1) {
    if (predicate()) {
      return;
    }
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
  expect(predicate()).toBe(true);
}

beforeEach(() => {
  sessionMock.current = adminSession;
  sessionMock.pending = false;
  replaceMock.mockReset();
  getAdminProductMock.mockReset();
  approveAdminProductMock.mockReset();

  listPendingAdminProductsMock.mockReset();
  getAdminProductMock.mockReset();
  rejectAdminProductMock.mockReset();
  approveAdminProductMock.mockReset();

  listPendingAdminProductsMock.mockImplementation(async () => ({
    products: [summary],
    pagination,
  }));
  getAdminProductMock.mockImplementation(async () => ({ product: detail }));
  rejectAdminProductMock.mockImplementation(async () => ({ product: detail }));
  approveAdminProductMock.mockImplementation(async () => ({ product: detail }));
});

afterEach(() => {
  const current = root;
  root = null;
  if (current) {
    act(() => current.unmount());
  }
  document.body.innerHTML = "";
});

describe("ProductModeration rejection validation", () => {
  it("does not open the confirmation dialog or call rejectAdminProduct for an empty reason", async () => {
    await render();
    await selectProduct();

    await waitFor(() => document.getElementById("productRejectReason") !== null);
    const textarea = document.getElementById("productRejectReason") as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    setReason(textarea, "");

    await act(async () => {
      rejectButton()?.click();
    });
    await flush();

    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(rejectAdminProductMock).not.toHaveBeenCalled();
  });

  it("does not open the confirmation dialog or call rejectAdminProduct for a whitespace-only reason", async () => {
    await render();
    await selectProduct();

    await waitFor(() => document.getElementById("productRejectReason") !== null);
    const textarea = document.getElementById("productRejectReason") as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    setReason(textarea, "   \t  ");

    await act(async () => {
      rejectButton()?.click();
    });
    await flush();

    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(rejectAdminProductMock).not.toHaveBeenCalled();
  });

  it("opens the confirmation dialog with the trimmed reason and submits the trimmed reason", async () => {
    await render();
    await selectProduct();

    await waitFor(() => document.getElementById("productRejectReason") !== null);
    const textarea = document.getElementById("productRejectReason") as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    setReason(textarea, "  Missing license information.  ");

    await act(async () => {
      rejectButton()?.click();
    });
    await flush();

    await waitFor(() => document.querySelector('[role="dialog"]') !== null);
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    const dialogElement = dialog as HTMLElement;
    expect(dialogElement.textContent).toContain("Missing license information.");
    expect(dialogElement.textContent).not.toContain("  Missing license information.  ");

    // Confirm submits the trimmed reason. Scope to the dialog so we click the
    // dialog's confirm button, not the (disabled) panel button.
    const confirm = Array.from(dialogElement.querySelectorAll("button")).find(
      (button) => button.textContent === "Reject product",
    );
    expect(confirm).toBeTruthy();

    await act(async () => {
      confirm?.click();
    });
    await flush();

    expect(rejectAdminProductMock).toHaveBeenCalledWith(
      "http://api.test",
      summary.id,
      "Missing license information.",
    );
  });
});