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
  monthlySales: [
    {
      month: "2026-01",
      grossSales: 3000,
      platformCommission: 300,
      netEarnings: 2700,
    },
    {
      month: "2026-02",
      grossSales: 2000,
      platformCommission: 200,
      netEarnings: 1800,
    },
  ],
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
  monthlySales: [],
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

  it("renders the monthly sales and earnings chart with gross, commission, and net", () => {
    const html = renderOverview(stats);

    expect(html).toContain("Monthly sales and earnings");
    expect(html).toContain("Gross sales");
    expect(html).toContain("Net earnings");
    expect(html).toContain("Commission = gross − net (10%)");
    // Month labels and per-row breakdown
    expect(html).toContain("2026-01");
    expect(html).toContain("2026-02");
    expect(html).toContain("Gross 3000.00 · Commission 300.00 · Net 2700.00");
    expect(html).toContain("Gross 2000.00 · Commission 200.00 · Net 1800.00");
    // SVG chart present
    expect(html).toContain('aria-label="Monthly gross sales and net earnings chart"');
  });

  it("renders an empty monthly sales message when there is no data", () => {
    const html = renderOverview(emptyStats);
    expect(html).toContain("No monthly sales data yet");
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
