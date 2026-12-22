import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { BuyerStats } from "@pixelmart/shared";

import {
  BuyerDashboardStats,
  BuyerStatsEmpty,
  BuyerStatsError,
  BuyerStatsNoData,
  BuyerStatsSkeleton,
} from "./buyer-dashboard-stats";

const stats: BuyerStats = {
  totalOrders: 4,
  completedOrders: 2,
  pendingOrders: 1,
  cancelledOrders: 1,
  totalReviews: 3,
};

const emptyStats: BuyerStats = {
  totalOrders: 0,
  completedOrders: 0,
  pendingOrders: 0,
  cancelledOrders: 0,
  totalReviews: 0,
};

function renderStats(data: BuyerStats): string {
  return renderToStaticMarkup(<BuyerDashboardStats stats={data} />);
}

describe("BuyerDashboardStats", () => {
  it("renders the statistics heading", () => {
    const html = renderStats(stats);

    expect(html).toContain("Your activity");
    expect(html).toContain("Statistics");
  });

  it("renders all five available statistics with their values", () => {
    const html = renderStats(stats);

    expect(html).toContain("Total Orders");
    expect(html).toContain("Completed Orders");
    expect(html).toContain("Pending Orders");
    expect(html).toContain("Cancelled Orders");
    expect(html).toContain("Total Reviews");

    // Values are rendered into the markup (4, 2, 1, 1, 3)
    expect(html).toContain(">4<");
    expect(html).toContain(">2<");
    expect(html).toContain(">1<");
    expect(html).toContain(">3<");
  });

  it("does not display a spending field", () => {
    const html = renderStats(stats);
    expect(html.toLowerCase()).not.toContain("spending");
    expect(html.toLowerCase()).not.toContain("total spent");
  });
});

describe("buyer stats states", () => {
  it("renders a loading skeleton with a status", () => {
    const html = renderToStaticMarkup(<BuyerStatsSkeleton />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading your statistics");
  });

  it("renders an error state with a retry action", () => {
    const html = renderToStaticMarkup(
      <BuyerStatsError
        message="You do not have permission to view these dashboard statistics."
        onRetry={() => undefined}
      />,
    );
    expect(html).toContain("Unable to Load Statistics");
    expect(html).toContain("You do not have permission to view these dashboard statistics.");
    expect(html).toContain("Try Again");
  });

  it("renders a no-data state with a retry action", () => {
    const html = renderToStaticMarkup(<BuyerStatsNoData onRetry={() => undefined} />);
    expect(html).toContain("No Data Available");
    expect(html).toContain("Try Again");
  });

  it("renders an empty state with a browse action", () => {
    const html = renderToStaticMarkup(<BuyerStatsEmpty stats={emptyStats} />);
    expect(html).toContain("No activity yet");
    expect(html).toContain("Browse marketplace");
  });

  it("renders zero-value statistics without NaN", () => {
    const html = renderStats(emptyStats);
    expect(html).not.toContain("NaN");
  });
});
