// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PublicProductSummary } from "@pixelmart/shared";

import { TrendingProducts } from "./trending-products";

const listPublicProductsMock = vi.hoisted(() => vi.fn());
const listActiveCategoriesMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/catalog-api", () => ({
  listPublicProducts: listPublicProductsMock,
}));

vi.mock("@/lib/categories-api", () => ({
  listActiveCategories: listActiveCategoriesMock,
}));

const PRODUCT_ID = "507f1f77bcf86cd799439011";

function product(id: string, name: string, discountPrice: number | null): PublicProductSummary {
  return {
    id,
    categoryId: "507f1f77bcf86cd799439014",
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    shortDescription: `${name} description`,
    thumbnail: { url: `https://example.com/${id}.png`, alt: `${name} thumb` },
    regularPrice: 100,
    discountPrice,
    sellerName: "Ava Seller",
    tags: [],
    fileType: "ZIP",
    createdAt: "2026-01-01T00:00:00.000Z",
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
      root.render(<TrendingProducts apiBaseUrl="http://localhost:4000" />);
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

function mockRating(averageRating: number | null, total: number): void {
  global.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/reviews/products/")) {
      return new Response(JSON.stringify({ success: true, data: { averageRating, total } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ success: false }), { status: 500 });
  }) as unknown as typeof fetch;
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

describe("TrendingProducts", () => {
  it("requests sort=popular with limit=6 and renders cards with details links", async () => {
    listPublicProductsMock.mockResolvedValue({
      products: [
        product(PRODUCT_ID, "Pro Creator Bundle", 40),
        product("507f1f77bcf86cd799439022", "Workflow Pack", null),
      ],
      total: 2,
      page: 1,
      limit: 6,
      totalPages: 1,
    });
    listActiveCategoriesMock.mockResolvedValue({
      categories: [{ id: "507f1f77bcf86cd799439014", name: "Design", slug: "design", active: true }],
    });
    mockRating(4.5, 12);

    await render();
    await flush();

    // Popularity sort and the frontend limit of 6.
    expect(listPublicProductsMock).toHaveBeenCalledWith("http://localhost:4000", {
      sort: "popular",
      limit: 6,
    });

    // Each product has a thumbnail link and a View Details button (2 per card).
    const cards = container!.querySelectorAll('[aria-label^="View details for"]');
    expect(cards.length).toBe(4);

    // View Details links point to the existing product details route.
    const links = Array.from(container!.querySelectorAll('a[href^="/explore/"]'));
    expect(links.some((a) => a.getAttribute("href") === `/explore/${PRODUCT_ID}`)).toBe(true);

    // Seller name, category, and rating are rendered.
    expect(container!.textContent).toContain("Sold by Ava Seller");
    expect(container!.textContent).toContain("Design");
    expect(container!.textContent).toContain("4.5");

    // Discount price is shown when available.
    expect(container!.textContent).toContain("BDT 40");

    // View All Products link navigates to /explore.
    expect(container!.textContent).toContain("View All Products");
    const allLink = Array.from(container!.querySelectorAll("a")).find(
      (a) => a.textContent === "View All Products",
    );
    expect(allLink?.getAttribute("href")).toBe("/explore");
  });

  it("shows a loading state while the request is in flight", async () => {
    let resolveProducts!: (value: unknown) => void;
    listPublicProductsMock.mockReturnValue(
      new Promise((resolve) => {
        resolveProducts = resolve;
      }),
    );
    listActiveCategoriesMock.mockResolvedValue({ categories: [] });

    await render();

    expect(container!.textContent).toContain("Trending Products");
    expect(container!.querySelectorAll('[role="status"]').length).toBeGreaterThan(0);

    resolveProducts({
      products: [],
      total: 0,
      page: 1,
      limit: 6,
      totalPages: 0,
    });
    await flush();
  });

  it("shows an empty state when there are no trending products", async () => {
    listPublicProductsMock.mockResolvedValue({
      products: [],
      total: 0,
      page: 1,
      limit: 6,
      totalPages: 0,
    });
    listActiveCategoriesMock.mockResolvedValue({ categories: [] });

    await render();
    await flush();

    expect(container!.textContent).toMatch(/No trending products are available/i);
  });

  it("shows an error state when the products request fails", async () => {
    listPublicProductsMock.mockRejectedValue(new Error("network down"));
    listActiveCategoriesMock.mockResolvedValue({ categories: [] });

    await render();
    await flush();

    expect(container!.textContent).toContain("We couldn't load trending products.");
  });
});