// @vitest-environment jsdom
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "@/components/theme-toggle";
import {
  ThemeProvider,
  useTheme,
  THEME_STORAGE_KEY,
} from "@/lib/theme-provider";

function ThemeDisplay(): React.JSX.Element {
  const { theme, resolution, setTheme, setResolution, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="resolution">{resolution}</span>
      <button
        type="button"
        data-testid="set-light"
        onClick={() => setTheme("light")}
      >
        light
      </button>
      <button
        type="button"
        data-testid="set-dark"
        onClick={() => setTheme("dark")}
      >
        dark
      </button>
      <button
        type="button"
        data-testid="set-system"
        onClick={() => setResolution("system")}
      >
        system
      </button>
      <button type="button" data-testid="toggle" onClick={toggleTheme}>
        toggle
      </button>
    </div>
  );
}

let root: Root | null = null;

async function render(): Promise<Root> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const nextRoot = createRoot(container);
  root = nextRoot;
  await act(async () => {
    nextRoot.render(
      <ThemeProvider>
        <ThemeDisplay />
      </ThemeProvider>,
    );
  });
  await act(async () => {
    await Promise.resolve();
  });
  return nextRoot;
}

function testId(id: string): HTMLElement {
  return document.querySelector(`[data-testid="${id}"]`) as HTMLElement;
}

function click(el: HTMLElement): Promise<void> {
  return act(async () => {
    el.click();
  });
}

let mediaListeners: Array<(e: { matches: boolean }) => void> = [];
let mediaMatches = false;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
  mediaListeners = [];
  mediaMatches = false;
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: mediaMatches,
      media: query,
      addEventListener: (_type: string, cb: (e: { matches: boolean }) => void) => {
        mediaListeners.push(cb);
      },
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

describe("ThemeProvider", () => {
  it("defaults to the system preference (light) when no stored value exists", async () => {
    await render();
    expect(testId("theme").textContent).toBe("light");
    expect(testId("resolution").textContent).toBe("system");
  });

  it("resolves a stored dark preference on mount", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    await render();
    expect(testId("theme").textContent).toBe("dark");
    expect(testId("resolution").textContent).toBe("dark");
  });

  it("applies the dark class and data-theme attribute to the document root", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    await render();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("persists an explicit theme to localStorage and applies it", async () => {
    await render();
    await click(testId("set-dark"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(testId("theme").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("toggles between light and dark and persists the choice", async () => {
    await render();
    expect(testId("theme").textContent).toBe("light");

    await click(testId("toggle"));
    expect(testId("theme").textContent).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await click(testId("toggle"));
    expect(testId("theme").textContent).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("follows system preference changes while resolution is system", async () => {
    await render();
    expect(testId("theme").textContent).toBe("light");

    mediaMatches = true;
    await act(async () => {
      mediaListeners.forEach((cb) => cb({ matches: true }));
      await Promise.resolve();
    });

    expect(testId("theme").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("reads the pre-paint data-theme attribute set by the init script", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    document.documentElement.classList.add("dark");
    await render();
    expect(testId("theme").textContent).toBe("dark");
    expect(testId("resolution").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("does not follow system changes once an explicit theme is set", async () => {
    await render();
    await click(testId("set-dark"));
    expect(testId("theme").textContent).toBe("dark");

    mediaMatches = false;
    await act(async () => {
      await Promise.resolve();
    });

    expect(testId("theme").textContent).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});

describe("ThemeToggle accessibility", () => {
  it("exposes an accessible label reflecting the next theme", async () => {
    const { ThemeToggle } = await import("@/components/theme-toggle");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const nextRoot = createRoot(container);
    root = nextRoot;
    await act(async () => {
      nextRoot.render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>,
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    const button = document.querySelector("button");
    expect(button).toBeTruthy();
    expect(button?.getAttribute("aria-label")).toBe("Switch to dark mode");
    expect(button?.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("ThemeToggle hydration (SSR markup matches first client render)", () => {
  let hydrateRootApi: ReturnType<typeof hydrateRoot> | null = null;

  function toggleSnapshot(): string {
    const button = document.querySelector("button");
    if (!button) return "missing";
    return `${button.getAttribute("aria-label")}|${button.getAttribute("aria-pressed")}`;
  }

  // Hydrate synchronously so the first client render is observable before the
  // mount effect flips the toggle from the placeholder to the real control.
  function hydrateNow(container: HTMLElement): void {
    hydrateRootApi = hydrateRoot(container, <ThemeProvider><ThemeToggle /></ThemeProvider>);
  }

  afterEach(async () => {
    const current = hydrateRootApi;
    hydrateRootApi = null;
    if (current) {
      await act(async () => {
        current.unmount();
        await Promise.resolve();
      });
    }
    document.body.innerHTML = "";
    document.documentElement.classList.remove("dark");
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("first render matches SSR when OS is light (no stored preference)", async () => {
    vi.stubGlobal("matchMedia", vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    localStorage.removeItem(THEME_STORAGE_KEY);
    // No attribute -> mount resolves system -> light.
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.classList.remove("dark");
    const serverHtml = renderToString(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    hydrateNow(container);
    // First client render equals SSR: a neutral placeholder (no moon/sun, no
    // theme-dependent label), so the wrong icon/label never renders pre-resolution.
    expect(toggleSnapshot()).toBe("Toggle color theme|null");
    expect(document.querySelector("button svg")).toBeNull();
    await act(async () => { await Promise.resolve(); });
    // After mount, the correct light-state control appears.
    expect(toggleSnapshot()).toBe("Switch to dark mode|false");
  });

  it("first render matches SSR when OS is dark (no stored preference)", async () => {
    vi.stubGlobal("matchMedia", vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.classList.remove("dark");
    // Simulate init script setting dark from OS.
    document.documentElement.classList.add("dark");
    document.documentElement.setAttribute("data-theme", "dark");

    const serverHtml = renderToString(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    hydrateNow(container);

    // First client render is the neutral placeholder (matches SSR), not dark.
    expect(toggleSnapshot()).toBe("Toggle color theme|null");
    expect(document.querySelector("button svg")).toBeNull();

    await act(async () => { await Promise.resolve(); });
    // After mount, dark is applied with the correct sun icon/label.
    expect(toggleSnapshot()).toBe("Switch to light mode|true");
  });

  it("first render matches SSR with a stored dark preference", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    document.documentElement.classList.add("dark");
    document.documentElement.setAttribute("data-theme", "dark");
    const serverHtml = renderToString(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    hydrateNow(container);
    expect(toggleSnapshot()).toBe("Toggle color theme|null");
    expect(document.querySelector("button svg")).toBeNull();
    await act(async () => { await Promise.resolve(); });
    expect(toggleSnapshot()).toBe("Switch to light mode|true");
  });

  it("first render matches SSR with a stored light preference", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "light");
    const serverHtml = renderToString(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    hydrateNow(container);
    expect(toggleSnapshot()).toBe("Toggle color theme|null");
    expect(document.querySelector("button svg")).toBeNull();
    await act(async () => { await Promise.resolve(); });
    expect(toggleSnapshot()).toBe("Switch to dark mode|false");
  });

  it("toggle after mounting switches theme and updates aria attributes", async () => {
    vi.stubGlobal("matchMedia", vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.classList.remove("dark");
    const serverHtml = renderToString(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    hydrateNow(container);
    await act(async () => { await Promise.resolve(); });
    expect(toggleSnapshot()).toBe("Switch to dark mode|false");

    await act(async () => {
      document.querySelector("button")?.click();
    });
    expect(toggleSnapshot()).toBe("Switch to light mode|true");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});

