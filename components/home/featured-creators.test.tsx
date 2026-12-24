// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PublicCreator } from "@pixelmart/shared";

import { FeaturedCreators } from "./featured-creators";

const listFeaturedCreatorsMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/creators-api", () => ({
  listFeaturedCreators: listFeaturedCreatorsMock,
  friendlyCreatorsError: (error: unknown) =>
    error instanceof Error ? error.message : "We couldn't load creators. Please try again.",
}));

const CREATOR_ID = "507f1f77bcf86cd799439011";

function creator(overrides: Partial<PublicCreator> = {}): PublicCreator {
  return {
    id: CREATOR_ID,
    displayName: "Ava Seller",
    profileImage: "https://example.com/ava.png",
    publishedProductCount: 12,
    ...overrides,
  };
}

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function render(): Promise<void> {
  return new Promise((resolve) => {
    act(() => {
      container = document.createElement("div");
      document.body.appendChild(container);
      root = createRoot(container);
      root.render(<FeaturedCreators apiBaseUrl="http://localhost:4000" />);
    });
    resolve();
  });
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = null;
  container?.remove();
  container = null;
  vi.clearAllMocks();
});

describe("FeaturedCreators", () => {
  it("requests 6 creators and renders cards with image, name, and count", async () => {
    listFeaturedCreatorsMock.mockResolvedValue({
      creators: [
        creator(),
        creator({
          id: "507f1f77bcf86cd799439022",
          displayName: "Bob Builder",
          profileImage: null,
          publishedProductCount: 1,
        }),
      ],
      limit: 6,
    });

    await render();
    await flush();

    expect(listFeaturedCreatorsMock).toHaveBeenCalledWith("http://localhost:4000", 6);

    // Two cards rendered.
    const nameElements = Array.from(container!.querySelectorAll("p")).filter((p) =>
      ["Ava Seller", "Bob Builder"].includes(p.textContent ?? ""),
    );
    expect(nameElements.length).toBeGreaterThanOrEqual(2);

    // Profile image rendered when present.
    const images = Array.from(container!.querySelectorAll("img"));
    expect(images.some((img) => img.getAttribute("src") === "https://example.com/ava.png")).toBe(true);

    // Published counts shown (with the pluralization).
    expect(container!.textContent).toContain("12 published products");
    expect(container!.textContent).toContain("1 published product");

    // Section heading present.
    expect(container!.textContent).toContain("Featured Creators");
  });

  it("renders a fallback avatar when the profile image is missing", async () => {
    listFeaturedCreatorsMock.mockResolvedValue({
      creators: [creator({ profileImage: null, displayName: "Zoe Zulu" })],
      limit: 6,
    });

    await render();
    await flush();

    expect(container!.querySelectorAll("img").length).toBe(0);
    expect(container!.textContent).toContain("Zoe Zulu");
    expect(container!.textContent).toContain("Z");
  });

  it("shows a loading state while the request is in flight", async () => {
    let resolveCreators!: (value: unknown) => void;
    listFeaturedCreatorsMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCreators = resolve;
      }),
    );

    await render();

    expect(container!.textContent).toContain("Featured Creators");
    expect(container!.querySelectorAll('[role="status"]').length).toBeGreaterThan(0);

    resolveCreators({ creators: [], limit: 6 });
    await flush();
  });

  it("shows an empty state when there are no creators", async () => {
    listFeaturedCreatorsMock.mockResolvedValue({ creators: [], limit: 6 });

    await render();
    await flush();

    expect(container!.textContent).toMatch(/No featured creators are available/i);
  });

  it("shows an error state with retry", async () => {
    listFeaturedCreatorsMock.mockRejectedValue(new Error("network down"));

    await render();
    await flush();

    expect(container!.textContent).toContain("We couldn't load featured creators.");
    expect(container!.textContent).toContain("network down");

    const retry = Array.from(container!.querySelectorAll("button")).find(
      (button) => button.textContent === "Try again",
    );
    expect(retry).toBeDefined();

    retry?.click();
    // After retry it re-issues the request; let it settle.
    await flush();
    expect(listFeaturedCreatorsMock).toHaveBeenCalledTimes(2);
  });
});