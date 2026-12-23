// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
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

import { SiteHeader } from "./site-header";
import { ThemeProvider } from "@/lib/theme-provider";

const adminSession = {
  user: { id: "admin-1", name: "Admin", email: "admin@example.com", role: "admin", image: null },
};

let root: Root | null = null;

async function renderHeader(): Promise<void> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const nextRoot = createRoot(container);
  root = nextRoot;
  await act(async () => {
    nextRoot.render(
      <ThemeProvider>
        <SiteHeader apiBaseUrl="http://api.test" />
      </ThemeProvider>,
    );
  });
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  sessionMock.current = adminSession;
  sessionMock.pending = false;
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

afterEach(() => {
  const current = root;
  root = null;
  if (current) {
    act(() => current.unmount());
  }
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("SiteHeader theme toggle", () => {
  it("renders a theme toggle with an accessible label", async () => {
    await renderHeader();
    const button = document.querySelector<HTMLButtonElement>('button[aria-label^="Switch to"]');
    expect(button).toBeTruthy();
    expect(button?.getAttribute("aria-label")).toBe("Switch to dark mode");
  });

  it("toggles the theme from the header and applies the dark class", async () => {
    await renderHeader();
    const button = document.querySelector<HTMLButtonElement>('button[aria-label^="Switch to"]');
    expect(button).toBeTruthy();

    await act(async () => {
      button?.click();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    const after = document.querySelector<HTMLButtonElement>('button[aria-label^="Switch to"]');
    expect(after?.getAttribute("aria-label")).toBe("Switch to light mode");
  });

  it("renders the toggle in the mobile header controls", async () => {
    await renderHeader();
    const toggles = document.querySelectorAll('button[aria-label^="Switch to"]');
    expect(toggles.length).toBeGreaterThanOrEqual(1);
  });
});