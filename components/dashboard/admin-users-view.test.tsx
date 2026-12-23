// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminUserListResult, AdminUserSummary, UserRole } from "@pixelmart/shared";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

const listUsersMock = vi.hoisted(() => vi.fn());
const changeUserRoleMock = vi.hoisted(() => vi.fn());
const setUserBlockedMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/users-api", () => ({
  listUsers: listUsersMock,
  changeUserRole: changeUserRoleMock,
  setUserBlocked: setUserBlockedMock,
  friendlyUsersError: (error: unknown) =>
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

import { AdminUsersView } from "./admin-users-view";

const adminSession = {
  user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin", image: null },
};

const buyer: AdminUserSummary = {
  id: "507f1f77bcf86cd799439012",
  name: "Ava Buyer",
  email: "ava@example.com",
  role: "buyer",
  blocked: false,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const seller: AdminUserSummary = {
  id: "507f1f77bcf86cd799439003",
  name: "Sam Seller",
  email: "sam@example.com",
  role: "seller",
  blocked: false,
  createdAt: "2026-02-01T00:00:00.000Z",
};

function list(users: AdminUserSummary[], page = 1, pageSize = 20, total = users.length) {
  return {
    users,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      hasNextPage: page * pageSize < total,
      hasPreviousPage: page > 1,
    },
  };
}

function render(): Promise<Root> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  return act(async () => {
    root.render(<AdminUsersView apiBaseUrl="http://api.test" />);
  }).then(() => root);
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

let root: Root | null = null;

beforeEach(() => {
  sessionMock.current = adminSession;
  sessionMock.pending = false;
  listUsersMock.mockReset();
  changeUserRoleMock.mockReset();
  setUserBlockedMock.mockReset();
});

afterEach(() => {
  const current = root;
  root = null;
  if (current) {
    act(() => current.unmount());
  }
  document.body.innerHTML = "";
});

describe("AdminUsersView", () => {
  it("renders a loading state initially", async () => {
    listUsersMock.mockReturnValue(new Promise(() => undefined)); // never resolves
    root = await render();
    await flush();

    expect(document.body.textContent).toContain("Loading users");
  });

  it("renders an empty state when there are no users", async () => {
    listUsersMock.mockResolvedValue(list([]));
    root = await render();
    await flush();

    expect(document.body.textContent).toContain("No users found.");
  });

  it("renders an error state when the request fails", async () => {
    listUsersMock.mockRejectedValue(new Error("boom"));
    root = await render();
    await flush();

    expect(document.body.textContent).toContain("boom");
  });

  const blockedBuyer: AdminUserSummary = {
  ...buyer,
  id: "507f1f77bcf86cd799439099",
  name: "Blocked Buyer",
  email: "blocked@example.com",
  blocked: true,
};

it("renders the user table with roles and status", async () => {
    listUsersMock.mockResolvedValue(list([buyer, seller, blockedBuyer], 1, 20, 3));
    root = await render();
    await flush();

    expect(document.body.textContent).toContain("Ava Buyer");
    expect(document.body.textContent).toContain("ava@example.com");
    expect(document.body.textContent).toContain("Sam Seller");
    expect(document.body.textContent).toContain("Blocked Buyer");
    expect(document.body.textContent).toContain("Blocked");
    // Active status shown for non-blocked
    expect(document.body.textContent).toContain("Active");
    // Pagination info
    expect(document.body.textContent).toContain("Page 1 of 1");
  });

  it("changes a role after confirmation", async () => {
    listUsersMock.mockResolvedValue(list([buyer]));
    changeUserRoleMock.mockResolvedValue({ user: { ...buyer, role: "seller" } });
    root = await render();
    await flush();

    const select = document.querySelector(
      'select[aria-label="Role for Ava Buyer"]',
    ) as HTMLSelectElement;
    expect(select).toBeTruthy();

    await act(async () => {
      select.value = "seller";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await flush();

    // Confirmation dialog should appear
    expect(document.body.textContent).toContain("Confirm action");

    const confirm = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "Confirm",
    );
    expect(confirm).toBeTruthy();

    await act(async () => {
      confirm?.click();
    });
    await flush();

    expect(changeUserRoleMock).toHaveBeenCalledWith(
      "http://api.test",
      buyer.id,
      "seller",
    );
  });

  it("blocks a user after confirmation", async () => {
    listUsersMock.mockResolvedValue(list([buyer]));
    setUserBlockedMock.mockResolvedValue({ user: { ...buyer, blocked: true } });
    root = await render();
    await flush();

    const blockButton = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "Block",
    );
    expect(blockButton).toBeTruthy();

    await act(async () => {
      blockButton?.click();
    });
    await flush();

    expect(document.body.textContent).toContain("Confirm action");

    const confirm = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent === "Confirm",
    );
    await act(async () => {
      confirm?.click();
    });
    await flush();

    expect(setUserBlockedMock).toHaveBeenCalledWith(
      "http://api.test",
      buyer.id,
      true,
    );
  });
});