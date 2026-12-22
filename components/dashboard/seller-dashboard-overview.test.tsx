import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { SellerStats } from "@pixelmart/shared";

import {
  SellerDashboardOverview,
  SellerStatsEmpty,
  SellerStatsError,
  SellerStatsNoData,
  SellerStatsSkeleton,
} from "./seller-dashboard-overview";

const stats: SellerStats = {
  totalProducts: 4,
  publishedProducts: 2,
  pendingProducts: 1,
  rejectedProducts: 1,
  archivedProducts: 0,
  totalOrders: 3,
  completedOrders: 2,
  salesRevenue: 5000,
  reviewStats: { totalActive: 3, totalRemoved: 1, averageRating: 4.5 },
};

const emptyStats: SellerStats = {
  totalProducts: 0,
  publishedProducts: 0,
  pendingProducts: 0,
  rejectedProducts: 0,
  archivedProducts: 0,
  totalOrders: 0,
  completedOrders: 0,
  salesRevenue: 0,
  reviewStats: { totalActive: 0, totalRemoved: 0, averageRating: null },
};

function renderOverview(data: SellerStats): string {
  return renderToStaticMarkup(<SellerDashboardOverview stats={data} />);
}

describe("SellerDashboardOverview", () => {
  it("renders the overview heading and seller badge", () => {
    const html = renderOverview(stats);

    expect(html).toContain("Seller Dashboard");
    expect(html).toContain("Overview");
    expect(html).toContain(">Seller<");
  });

  it("renders all overview KPI values", () => {
    const html = renderOverview(stats);

    expect(html).toContain("Total Products");
    expect(html).toContain("Published");
    expect(html).toContain("Pending Review");
    expect(html).toContain("Rejected");
    expect(html).toContain("Archived");
    expect(html).toContain("Total Orders");
    expect(html).toContain("Completed Orders");
    expect(html).toContain("Sales Revenue");

    // KPI values are present (numbers rendered into the markup)
    expect(html).toContain(">4<");
    expect(html).toContain(">2<");
    expect(html).toContain(">1<");
    expect(html).toContain(">3<");
  });

  it("formats sales revenue with BDT and two decimals", () => {
    const html = renderOverview(stats);
    expect(html).toContain("BDT 5,000.00");
  });

  it("renders review statistics including average rating", () => {
    const html = renderOverview(stats);

    expect(html).toContain("Review statistics");
    expect(html).toContain("Active Reviews");
    expect(html).toContain("Removed Reviews");
    expect(html).toContain("Average Rating");
    expect(html).toContain("4.5");
  });

  it("renders a dash for a null average rating", () => {
    const html = renderOverview(emptyStats);
    expect(html).toContain("—");
  });
});

describe("seller stats loading/error/empty/no-data states", () => {
  it("renders a loading skeleton with a status", () => {
    const html = renderToStaticMarkup(<SellerStatsSkeleton />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading seller statistics");
  });

  it("renders an error state with a retry action", () => {
    const html = renderToStaticMarkup(
      <SellerStatsError
        message="You do not have permission to view these dashboard statistics."
        onRetry={() => undefined}
      />,
    );
    expect(html).toContain("Unable to Load Statistics");
    expect(html).toContain("You do not have permission to view these dashboard statistics.");
    expect(html).toContain("Try Again");
  });

  it("renders a no-data state with a retry action", () => {
    const html = renderToStaticMarkup(<SellerStatsNoData onRetry={() => undefined} />);
    expect(html).toContain("No Data Available");
    expect(html).toContain("Try Again");
  });

  it("renders an empty state with an add-product action", () => {
    const html = renderToStaticMarkup(<SellerStatsEmpty onAddProduct={() => undefined} />);
    expect(html).toContain("No activity yet");
    expect(html).toContain("Add your first product");
  });

  it("renders zero-value KPIs without NaN", () => {
    const html = renderOverview(emptyStats);
    expect(html).not.toContain("NaN");
    expect(html).toContain("BDT 0.00");
  });
});
