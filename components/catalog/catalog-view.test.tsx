// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PublicProductListResult, PublicProductSummary } from "@pixelmart/shared";

import { CatalogView } from "./catalog-view";

const state = vi.hoisted(() => ({
  params: new URLSearchParams(),
  replace: vi.fn(),
  push: vi.fn(),
  pathname: "/explore",
}));

const listPublicProductsMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: state.push,
    replace: state.replace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => state.pathname,
  useSearchParams: () => state.params,
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({ data: null, isPending: false }),
  },
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

vi.mock("@/lib/catalog-api", () => ({
  listPublicProducts: listPublicProductsMock,
  friendlyCatalogError: (error: unknown) =>
    error instanceof Error ? error.message : "Catalog failed.",
}));

vi.mock("@/lib/categories-api", () => ({
  listActiveCategories: vi.fn(async () => ({ categories: [] })),
  friendlyCategoryError: (error: unknown) =>
    error instanceof Error ? error.message : "Categories failed.",
}));

vi.mock("@/lib/cart-api", () => ({
  addCartItem: vi.fn(),
  friendlyCartError: (error: unknown) =>
    error instanceof Error ? error.message : "Cart failed.",
}));

vi.mock("@/lib/cart-events", () => ({ notifyCartUpdated: vi.fn() }));

const PRODUCT_ID = "507f1f77bcf86cd799439011";

function product(id: string, name: string): PublicProductSummary {
  return {
    id,
    categoryId: "507f1f77bcf86cd799439014",
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    shortDescription: `${name} description`,
    thumbnail: { url: `https://example.com/${id}.png`, alt: `${name} thumb` },
    regularPrice: 10,
    discountPrice: null,
    tags: [],
    fileType: "ZIP",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

function page(products: PublicProductSummary[], total: number): PublicProductListResult {
  return {
    products,
    total,
    page: 1,
    limit: 12,
    totalPages: total > 12 ? 2 : 1,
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
      root.render(<CatalogView apiBaseUrl="http://localhost:4000" />);
    });
    resolve();
  });
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

function setInputValue(id: string, value: string): void {
  const element = container!.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
  const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")!.set!;
  setter.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

function changeSelect(id: string, value: string): void {
  const element = container!.querySelector<HTMLSelectElement>(`#${id}`)!;
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!;
  setter.call(element, value);
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

async function submitFilters(): Promise<void> {
  const form = container!.querySelector("form[role='search']")!;
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await flush();
}

async function setParams(next: URLSearchParams): Promise<void> {
  state.params = next;
  await act(async () => {
    root!.render(<CatalogView apiBaseUrl="http://localhost:4000" />);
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
  state.params = new URLSearchParams();
  state.replace.mockClear();
  state.push.mockClear();
  listPublicProductsMock.mockClear();
});

describe("CatalogView URL synchronization", () => {
  it("reads search from the URL and fetches with it", async () => {
    state.params = new URLSearchParams("search=bundle&page=2&sort=price-asc&limit=12");
    listPublicProductsMock.mockResolvedValueOnce(page([product(PRODUCT_ID, "Bundle")], 25));
    await render();
    await flush();

    expect(listPublicProductsMock).toHaveBeenCalledWith(
      "http://localhost:4000",
      expect.objectContaining({ search: "bundle", page: 2, sort: "price-asc", limit: 12 }),
    );
    expect(container!.querySelector<HTMLInputElement>("#catalogSearch")!.value).toBe("bundle");
    expect(container!.querySelector<HTMLSelectElement>("#catalogSort")!.value).toBe("price-asc");
  });

  it("submits a new search and updates the URL, resetting to page 1 and preserving other params", async () => {
    state.params = new URLSearchParams("categoryId=507f1f77bcf86cd799439014&sort=price-desc&limit=12&page=3");
    listPublicProductsMock.mockResolvedValue(page([], 0));
    await render();
    await flush();

    setInputValue("catalogSearch", "  workflow  ");
    await submitFilters();

    expect(state.replace).toHaveBeenCalledTimes(1);
    const url = state.replace.mock.calls[0]?.[0] as string;
    expect(url).toContain("search=workflow");
    expect(url).toContain("categoryId=507f1f77bcf86cd799439014");
    expect(url).toContain("sort=price-desc");
    expect(url).toContain("limit=12");
    expect(url).not.toContain("page=");
  });

  it("clears search by removing the search param and resetting page", async () => {
    state.params = new URLSearchParams("search=workflow&page=4&sort=newest");
    listPublicProductsMock.mockResolvedValue(page([], 0));
    await render();
    await flush();

    // Click the Clear search button (shown when the input has a value).
    const clear = Array.from(container!.querySelectorAll("button")).find(
      (button) => button.textContent === "Clear",
    );
    expect(clear).toBeDefined();
    await act(async () => {
      clear!.click();
    });
    await flush();

    const url = state.replace.mock.calls[0]?.[0] as string;
    expect(url).not.toContain("search=");
    expect(url).not.toContain("page=");
    expect(url).toContain("sort=newest");
  });

  it("changes sort and resets pagination in the URL", async () => {
    state.params = new URLSearchParams("page=5&sort=newest");
    listPublicProductsMock.mockResolvedValue(page([], 0));
    await render();
    await flush();

    changeSelect("catalogSort", "price-asc");
    await flush();

    const url = state.replace.mock.calls[0]?.[0] as string;
    expect(url).toContain("sort=price-asc");
    expect(url).not.toContain("page=");
  });

  it("restores catalog state when the URL changes (Back/Forward)", async () => {
    state.params = new URLSearchParams("search=alpha&page=1");
    listPublicProductsMock.mockResolvedValueOnce(page([product(PRODUCT_ID, "Alpha")], 1));
    await render();
    await flush();
    expect(listPublicProductsMock).toHaveBeenLastCalledWith(
      "http://localhost:4000",
      expect.objectContaining({ search: "alpha", page: 1 }),
    );

    // Simulate Back/Forward to a URL with a different search/page.
    listPublicProductsMock.mockResolvedValueOnce(page([product("507f1f77bcf86cd799439022", "Beta")], 1));
    await setParams(new URLSearchParams("search=beta&page=2"));

    expect(container!.querySelector<HTMLInputElement>("#catalogSearch")!.value).toBe("beta");
    expect(listPublicProductsMock).toHaveBeenLastCalledWith(
      "http://localhost:4000",
      expect.objectContaining({ search: "beta", page: 2 }),
    );
  });
});