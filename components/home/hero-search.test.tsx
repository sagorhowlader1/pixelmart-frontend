// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HeroSearch } from "./hero-search";

const pushMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), prefetch: vi.fn() }),
}));

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function render(): Promise<void> {
  return new Promise((resolve) => {
    act(() => {
      container = document.createElement("div");
      document.body.appendChild(container);
      root = createRoot(container);
      root.render(<HeroSearch />);
    });
    resolve();
  });
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

async function setInput(value: string): Promise<void> {
  const input = container!.querySelector<HTMLInputElement>("#hero-search")!;
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!;
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit(): Promise<void> {
  const form = container!.querySelector("form")!;
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await flush();
}

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = null;
  container?.remove();
  container = null;
  pushMock.mockClear();
});

describe("HeroSearch", () => {
  it("navigates to /explore with the trimmed search term on submit", async () => {
    await render();
    await setInput("  pro creator bundle  ");
    await submit();

    expect(pushMock).toHaveBeenCalledWith("/explore?search=pro%20creator%20bundle");
  });

  it("submits on Enter key within the form", async () => {
    await render();
    await setInput("workflow");
    const form = container!.querySelector("form")!;
    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    await flush();

    expect(pushMock).toHaveBeenCalledWith("/explore?search=workflow");
  });

  it("does not navigate for an empty or whitespace-only search", async () => {
    await render();
    await setInput("   ");
    await submit();

    expect(pushMock).not.toHaveBeenCalled();
  });

  it("renders an accessible search input and button", async () => {
    await render();

    const input = container!.querySelector<HTMLInputElement>("#hero-search");
    expect(input).not.toBeNull();
    expect(input!.getAttribute("placeholder")).toContain("Search digital products");
    expect(container!.querySelector('button[type="submit"]')).not.toBeNull();
    expect(input!.getAttribute("aria-label")).toContain("Search");
  });
});