import { describe, expect, it } from "vitest";

import {
  formatProductDate,
  formatProductPrice,
  INITIAL_PRODUCT_LIST_UI_STATE,
  parseProductListStatusFilter,
  productListUiReducer,
} from "./product-list";

describe("productListUiReducer", () => {
  it("resets the page to 1 when the status filter changes", () => {
    const next = productListUiReducer(
      { page: 3, status: "PUBLISHED" },
      { type: "status-changed", status: "REJECTED" },
    );

    expect(next).toEqual({ page: 1, status: "REJECTED" });
  });

  it("clamps page changes to at least 1", () => {
    expect(
      productListUiReducer(INITIAL_PRODUCT_LIST_UI_STATE, {
        type: "page-changed",
        page: 4,
      }),
    ).toEqual({ page: 4, status: "" });

    expect(
      productListUiReducer(INITIAL_PRODUCT_LIST_UI_STATE, {
        type: "page-changed",
        page: 0,
      }),
    ).toEqual({ page: 1, status: "" });
  });

  it("decrements the page without dropping below 1", () => {
    expect(
      productListUiReducer({ page: 3, status: "DRAFT" }, { type: "page-decremented" }),
    ).toEqual({ page: 2, status: "DRAFT" });

    expect(
      productListUiReducer({ page: 1, status: "DRAFT" }, { type: "page-decremented" }),
    ).toEqual({ page: 1, status: "DRAFT" });
  });
});

describe("parseProductListStatusFilter", () => {
  it("accepts known product statuses and rejects unknown values", () => {
    expect(parseProductListStatusFilter("PENDING_REVIEW")).toBe("PENDING_REVIEW");
    expect(parseProductListStatusFilter("ARCHIVED")).toBe("ARCHIVED");
    expect(parseProductListStatusFilter("")).toBe("");
    expect(parseProductListStatusFilter("unknown")).toBe("");
  });
});

describe("product list formatting", () => {
  it("formats BDT prices with two decimals by default", () => {
    expect(formatProductPrice(29)).toBe("BDT 29.00");
    expect(formatProductPrice(19.5)).toBe("BDT 19.50");
  });

  it("formats an explicit non-BDT currency", () => {
    expect(formatProductPrice(29, "USD")).toBe("$29.00");
  });

  it("formats valid dates and handles invalid date values", () => {
    expect(formatProductDate("2026-01-01T12:00:00")).toBe("Jan 1, 2026");
    expect(formatProductDate("not-a-date")).toBe("Unknown date");
  });
});
