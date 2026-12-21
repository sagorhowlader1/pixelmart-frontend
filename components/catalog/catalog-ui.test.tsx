import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CategoryView, PublicProductSummary } from "@pixelmart/shared";

import { CatalogFilters, CatalogGrid, CatalogPagination } from "./catalog-content";

const CATEGORY_ID = "507f1f77bcf86cd799439014";

const category: CategoryView = {
  id: CATEGORY_ID,
  name: "Templates",
  slug: "templates",
  description: "Reusable templates.",
  active: true,
  productCount: 2,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const product: PublicProductSummary = {
  id: "507f1f77bcf86cd799439011",
  categoryId: CATEGORY_ID,
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  shortDescription: "A compact description for creators.",
  thumbnail: {
    url: "https://example.com/thumb.png",
    alt: "Bundle cover",
  },
  regularPrice: 29,
  discountPrice: 19,
  tags: ["templates", "bundle"],
  fileType: "ZIP archive",
  createdAt: "2026-01-01T00:00:00.000Z",
};

function renderFilters(
  overrides: Partial<React.ComponentProps<typeof CatalogFilters>> = {},
): string {
  return renderToStaticMarkup(
    <CatalogFilters
      searchInput=""
      minPriceInput=""
      maxPriceInput=""
      categoryId=""
      sort="newest"
      categories={[category]}
      filterError={null}
      hasActiveFilters={false}
      onSearchInputChange={() => undefined}
      onClearSearch={() => undefined}
      onMinPriceChange={() => undefined}
      onMaxPriceChange={() => undefined}
      onCategoryChange={() => undefined}
      onSortChange={() => undefined}
      onSubmit={() => undefined}
      onClearFilters={() => undefined}
      {...overrides}
    />,
  );
}

function renderGrid(overrides: Partial<React.ComponentProps<typeof CatalogGrid>> = {}): string {
  return renderToStaticMarkup(
    <CatalogGrid
      products={[product]}
      categoryNames={{ [CATEGORY_ID]: "Templates" }}
      isLoading={false}
      error={null}
      hasActiveFilters={false}
      onRetry={() => undefined}
      onClearFilters={() => undefined}
      onAddToCart={() => undefined}
      addingProductIds={[]}
      cartNotice={null}
      {...overrides}
    />,
  );
}

function hasDisabledAttribute(html: string): boolean {
  return /\sdisabled(?:=""|(?=[\s>]))/.test(html);
}

describe("CatalogFilters", () => {
  it("renders search, category, sorting, and price controls", () => {
    const html = renderFilters();

    expect(html).toContain('id="catalogSearch"');
    expect(html).toContain("Search by name or description");
    expect(html).toContain("All categories");
    expect(html).toContain("Templates");
    expect(html).toContain("Newest first");
    expect(html).toContain("Oldest first");
    expect(html).toContain("Price: low to high");
    expect(html).toContain("Price: high to low");
    expect(html).toContain('id="catalogMinPrice"');
    expect(html).toContain('id="catalogMaxPrice"');
    expect(html).toContain("Apply filters");
    expect(html).not.toContain('aria-label="Clear search"');
    expect(html).not.toContain("Clear filters");
  });

  it("shows search clearing, active filter reset, and validation feedback", () => {
    const html = renderFilters({
      searchInput: "bundle",
      minPriceInput: "10",
      maxPriceInput: "50",
      categoryId: CATEGORY_ID,
      sort: "price-desc",
      filterError: "Maximum price must be greater than or equal to minimum price.",
      hasActiveFilters: true,
    });

    expect(html).toContain('value="bundle"');
    expect(html).toContain('aria-label="Clear search"');
    expect(html).toContain("Clear filters");
    expect(html).toContain('value="10"');
    expect(html).toContain('value="50"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Maximum price must be greater than or equal to minimum price.");
  });
});

describe("CatalogGrid", () => {
  it("renders the loading state", () => {
    const html = renderGrid({ isLoading: true, products: [] });

    expect(html).toContain('role="status"');
    expect(html).toContain("Loading products...");
  });

  it("renders the error state with retry action", () => {
    const html = renderGrid({ error: "The catalog is temporarily unavailable.", products: [] });

    expect(html).toContain("We couldn&#x27;t load the catalog.");
    expect(html).toContain("The catalog is temporarily unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders distinct empty states with and without filters", () => {
    const unfiltered = renderGrid({ products: [] });
    expect(unfiltered).toContain("No products published yet");
    expect(unfiltered).not.toContain("Clear filters");

    const filtered = renderGrid({ products: [], hasActiveFilters: true });
    expect(filtered).toContain("No products match your filters");
    expect(filtered).toContain("Clear filters");
  });

  it("renders product thumbnail, name, category, and discount and regular prices", () => {
    const html = renderGrid();

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("A compact description for creators.");
    expect(html).toContain("Templates");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain('alt="Bundle cover"');
    expect(html).toContain("BDT 19.00");
    expect(html).toContain("BDT 29.00");
    expect(html).toContain("#templates");
    expect(html).toContain("ZIP archive");
    expect(html).toContain("Add to cart");
    expect(html).toContain('aria-label="Add Pro Creator Bundle to cart"');
  });

  it("disables the add button with a pending label while that product is being added", () => {
    const html = renderGrid({ addingProductIds: [product.id] });

    expect(html).toContain("Adding…");
    const addButton =
      html.match(/<button[^>]*aria-label="Add Pro Creator Bundle to cart"[^>]*>/)?.[0] ?? "";
    expect(hasDisabledAttribute(addButton)).toBe(true);
  });

  it("renders success and error cart notices", () => {
    const success = renderGrid({
      cartNotice: { tone: "success", message: "Added to your cart. Cart now has 1 item." },
    });
    expect(success).toContain('role="status"');
    expect(success).toContain("Added to your cart. Cart now has 1 item.");

    const failure = renderGrid({
      cartNotice: { tone: "error", message: "This product is unavailable or does not exist." },
    });
    expect(failure).toContain('role="alert"');
    expect(failure).toContain("This product is unavailable or does not exist.");
  });

  it("shows only the regular price when there is no discount and falls back for unknown categories", () => {
    const html = renderGrid({
      products: [
        {
          ...product,
          categoryId: "507f1f77bcf86cd799439099",
          discountPrice: null,
          regularPrice: 45,
          tags: [],
        },
      ],
    });

    expect(html).toContain("Unknown category");
    expect(html).toContain("BDT 45.00");
    expect(html).not.toContain("line-through");
  });
});

describe("CatalogPagination", () => {
  it("renders range text and enabled navigation for a middle page", () => {
    const html = renderToStaticMarkup(
      <CatalogPagination
        pagination={{ page: 2, limit: 12, total: 30, totalPages: 3 }}
        isLoading={false}
        onPageChange={() => undefined}
      />,
    );

    expect(html).toContain("Showing 13–24 of 30 products");
    expect(html).toContain("Page 2 of 3");
    const previousButton = html.match(/<button[^>]*>Previous<\/button>/)?.[0] ?? "";
    const nextButton = html.match(/<button[^>]*>Next<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(previousButton)).toBe(false);
    expect(hasDisabledAttribute(nextButton)).toBe(false);
  });

  it("disables navigation at the boundaries and while loading", () => {
    const firstPage = renderToStaticMarkup(
      <CatalogPagination
        pagination={{ page: 1, limit: 12, total: 13, totalPages: 2 }}
        isLoading={false}
        onPageChange={() => undefined}
      />,
    );
    expect(firstPage).toContain("Showing 1–12 of 13 products");
    expect(firstPage).toContain("Page 1 of 2");
    const previousButton = firstPage.match(/<button[^>]*>Previous<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(previousButton)).toBe(true);

    const loading = renderToStaticMarkup(
      <CatalogPagination
        pagination={{ page: 1, limit: 12, total: 13, totalPages: 2 }}
        isLoading
        onPageChange={() => undefined}
      />,
    );
    const nextButton = loading.match(/<button[^>]*>Next<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(nextButton)).toBe(true);
  });

  it("renders nothing without results", () => {
    expect(
      renderToStaticMarkup(
        <CatalogPagination pagination={null} isLoading={false} onPageChange={() => undefined} />,
      ),
    ).toBe("");
    expect(
      renderToStaticMarkup(
        <CatalogPagination
          pagination={{ page: 1, limit: 12, total: 0, totalPages: 0 }}
          isLoading={false}
          onPageChange={() => undefined}
        />,
      ),
    ).toBe("");
  });
});
