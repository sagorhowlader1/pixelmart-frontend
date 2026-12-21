import { isProductStatus, type ProductStatus } from "@pixelmart/shared";

export const PRODUCT_LIST_PAGE_SIZE = 10;

export type ProductListStatusFilter = ProductStatus | "";

export interface ProductListUiState {
  page: number;
  status: ProductListStatusFilter;
}

export type ProductListUiAction =
  | { type: "status-changed"; status: ProductListStatusFilter }
  | { type: "page-changed"; page: number }
  | { type: "page-decremented" };

export const INITIAL_PRODUCT_LIST_UI_STATE: ProductListUiState = {
  page: 1,
  status: "",
};

export function productListUiReducer(
  state: ProductListUiState,
  action: ProductListUiAction,
): ProductListUiState {
  switch (action.type) {
    case "status-changed":
      return { status: action.status, page: 1 };
    case "page-changed":
      return { ...state, page: Math.max(1, action.page) };
    case "page-decremented":
      return { ...state, page: Math.max(1, state.page - 1) };
  }
}

export function parseProductListStatusFilter(value: string): ProductListStatusFilter {
  return isProductStatus(value) ? value : "";
}

export function formatProductPrice(value: number, currency = "BDT"): string {
  const normalizedCurrency = currency.trim().toUpperCase();
  const formattedNumber = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

  if (normalizedCurrency === "BDT") {
    return `BDT ${formattedNumber}`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: normalizedCurrency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatProductDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
