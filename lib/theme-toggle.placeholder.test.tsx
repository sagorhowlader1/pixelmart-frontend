// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockState = { isInitialized: false, theme: "light" as "light" | "dark" };

vi.mock("@/lib/theme-provider", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/theme-provider")>();
  return {
    ...actual,
    useTheme: () => ({
      theme: mockState.theme,
      resolution: "system" as const,
      isInitialized: mockState.isInitialized,
      setTheme: vi.fn(),
      setResolution: vi.fn(),
      toggleTheme: vi.fn(),
    }),
  };
});

import { ThemeToggle } from "@/components/theme-toggle";

let root: Root | null = null;

async function renderToggle(): Promise<void> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  const nextRoot = root;
  await act(async () => {
    nextRoot.render(<ThemeToggle />);
  });
}

function snapshot() {
  const button = document.querySelector("button");
  if (!button) return { label: null, pressed: null, hasIcon: false, cls: "" };
  return {
    label: button.getAttribute("aria-label"),
    pressed: button.getAttribute("aria-pressed"),
    hasIcon: !!button.querySelector("svg"),
    cls: button.className,
  };
}

afterEach(() => {
  const current = root;
  root = null;
  if (current) {
    act(() => current.unmount());
  }
  document.body.innerHTML = "";
  mockState.isInitialized = false;
  mockState.theme = "light";
});

describe("ThemeToggle placeholder (not initialized)", () => {
  it("renders a neutral placeholder with no icon and a stable label before initialization", async () => {
    mockState.isInitialized = false;
    mockState.theme = "dark";
    await renderToggle();

    expect(snapshot().label).toBe("Toggle color theme");
    expect(snapshot().hasIcon).toBe(false);
    expect(snapshot().pressed).toBeNull();
  });

  it("preserves the button size/type while in the placeholder", async () => {
    mockState.isInitialized = false;
    await renderToggle();
    const button = document.querySelector("button") as HTMLButtonElement;
    expect(button.className).toContain("h-9");
    expect(button.className).toContain("w-9");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.tabIndex).not.toBe(-1);
  });

  it("shows the correct icon/label/pressed after initialization (light)", async () => {
    mockState.isInitialized = true;
    mockState.theme = "light";
    await renderToggle();

    expect(snapshot().label).toBe("Switch to dark mode");
    expect(snapshot().pressed).toBe("false");
    expect(snapshot().hasIcon).toBe(true);
  });

  it("shows the correct icon/label/pressed after initialization (dark)", async () => {
    mockState.isInitialized = true;
    mockState.theme = "dark";
    await renderToggle();

    expect(snapshot().label).toBe("Switch to light mode");
    expect(snapshot().pressed).toBe("true");
    expect(snapshot().hasIcon).toBe(true);
  });
});