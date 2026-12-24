import { describe, expect, it } from "vitest";

import {
  CATALOG_PAGE_SIZE,
  CATALOG_SORT_OPTIONS,
  hasActiveCatalogFilters,
  parseCatalogPriceFilters,
  parseCatalogSort,
} from "./catalog";

describe("catalog helpers", () => {
  it("uses the shared default page size and exposes every sort option", () => {
    expect(CATALOG_PAGE_SIZE).toBe(12);
    expect(CATALOG_SORT_OPTIONS.map((option) => option.value)).toEqual([
      "newest",
      "oldest",
      "price-asc",
      "price-desc",
      "popular",
    ]);
    expect(CATALOG_SORT_OPTIONS.map((option) => option.label)).toEqual([
      "Newest first",
      "Oldest first",
      "Price: low to high",
      "Price: high to low",
      "Most popular",
    ]);
  });

  it("parses optional minimum and maximum price inputs", () => {
    expect(parseCatalogPriceFilters("", "")).toEqual({ error: null });
    expect(parseCatalogPriceFilters("  ", "  ")).toEqual({ error: null });
    expect(parseCatalogPriceFilters("0", "49.95")).toEqual({
      minPrice: 0,
      maxPrice: 49.95,
      error: null,
    });
    expect(parseCatalogPriceFilters("15", "")).toEqual({ minPrice: 15, error: null });
    expect(parseCatalogPriceFilters("", "20")).toEqual({ maxPrice: 20, error: null });
  });

  it("rejects negative, non-numeric, and inverted price ranges", () => {
    expect(parseCatalogPriceFilters("-1", "")).toEqual({
      error: "Minimum price must be a non-negative number.",
    });
    expect(parseCatalogPriceFilters("", "abc")).toEqual({
      error: "Maximum price must be a non-negative number.",
    });
    expect(parseCatalogPriceFilters("Infinity", "")).toEqual({
      error: "Minimum price must be a non-negative number.",
    });
    expect(parseCatalogPriceFilters("50", "10")).toEqual({
      error: "Maximum price must be greater than or equal to minimum price.",
    });
  });

  it("accepts known sorts and falls back to newest for unknown values", () => {
    expect(parseCatalogSort("price-asc")).toBe("price-asc");
    expect(parseCatalogSort("price-desc")).toBe("price-desc");
    expect(parseCatalogSort("oldest")).toBe("oldest");
    expect(parseCatalogSort("newest")).toBe("newest");
    expect(parseCatalogSort("popular")).toBe("popular");
    expect(parseCatalogSort("")).toBe("newest");
  });

  it("detects active catalog filters", () => {
    expect(hasActiveCatalogFilters({})).toBe(false);
    expect(hasActiveCatalogFilters({ search: "   ", categoryId: "" })).toBe(false);
    expect(hasActiveCatalogFilters({ search: "bundle" })).toBe(true);
    expect(hasActiveCatalogFilters({ categoryId: "507f1f77bcf86cd799439014" })).toBe(true);
    expect(hasActiveCatalogFilters({ minPrice: 0 })).toBe(true);
    expect(hasActiveCatalogFilters({ maxPrice: 0 })).toBe(true);
  });
});
