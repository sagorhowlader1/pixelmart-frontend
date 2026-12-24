import type { ReactNode } from "react";

import type { SellerStats } from "@pixelmart/shared";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  subtitle?: string;
}

function StatCard({ label, value, icon, subtitle }: StatCardProps): React.JSX.Element {
  return (
    <AnimatedCard whileInView className="overflow-hidden">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="space-y-1">
          <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </CardTitle>
          {subtitle ? <CardDescription className="text-xs">{subtitle}</CardDescription> : null}
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          {icon}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-2xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </AnimatedCard>
  );
}

function formatCurrency(value: number): string {
  return `BDT ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatRating(value: number | null): string {
  return value === null ? "—" : value.toFixed(1);
}

interface SellerStatsKpisProps {
  stats: SellerStats;
}

function SellerStatsKpis({ stats }: SellerStatsKpisProps): React.JSX.Element {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Total Products"
        value={stats.totalProducts}
        subtitle="All products you own"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M20 7 12 3 4 7v10l8 4 8-4V7Z" />
            <path d="M4 7l8 4 8-4M12 11v10" />
          </svg>
        }
      />
      <StatCard
        label="Published"
        value={stats.publishedProducts}
        subtitle="Live and visible"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.5 2.5 2.5 4.5-5" />
          </svg>
        }
      />
      <StatCard
        label="Pending Review"
        value={stats.pendingProducts}
        subtitle="Awaiting approval"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5V12l3 2" />
          </svg>
        }
      />
      <StatCard
        label="Rejected"
        value={stats.rejectedProducts}
        subtitle="Not approved"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M9 9l6 6M15 9l-6 6" />
          </svg>
        }
      />
      <StatCard
        label="Archived"
        value={stats.archivedProducts}
        subtitle="Archived products"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="5" rx="1" />
            <path d="M5 9v10h14V9M10 13h4" />
          </svg>
        }
      />
      <StatCard
        label="Total Orders"
        value={stats.totalOrders}
        subtitle="Orders containing your products"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
          </svg>
        }
      />
      <StatCard
        label="Completed Orders"
        value={stats.completedOrders}
        subtitle="Successfully fulfilled"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        }
      />
      <StatCard
        label="Sales Revenue"
        value={formatCurrency(stats.salesRevenue)}
        subtitle="Paid and completed sales"
        icon={
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M12 2v20M17 6.5 12 2 7 6.5M17 17.5 12 22l-5-5.5" />
          </svg>
        }
      />
    </div>
  );
}

interface SellerReviewStatsProps {
  reviewStats: SellerStats["reviewStats"];
}

function SellerReviewStats({ reviewStats }: SellerReviewStatsProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Review statistics</CardTitle>
        <CardDescription>
          Moderation status and average rating for your product reviews.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Active Reviews"
            value={reviewStats.totalActive}
            subtitle="Approved and visible"
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16 5a3 3 0 0 1 3 3c0 1.5-.9 2.3-2 3 .9.8 1.5 1.8 1.5 3a3 3 0 0 1-3 3H8" />
              </svg>
            }
          />
          <StatCard
            label="Removed Reviews"
            value={reviewStats.totalRemoved}
            subtitle="Moderator removed"
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
              </svg>
            }
          />
          <StatCard
            label="Average Rating"
            value={formatRating(reviewStats.averageRating)}
            subtitle="Out of 5"
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M12 2.5 14.9 9l7 .6-5.4 4.6 1.6 7-6.1-3.6-6.1 3.6 1.6-7L2.1 9.6l7-.6Z" />
              </svg>
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function SellerStatsSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-lg border bg-muted/50" />
        ))}
      </div>
      <div className="h-40 animate-pulse rounded-lg border bg-muted/50" />
      <p className="text-sm text-muted-foreground">Loading seller statistics…</p>
    </div>
  );
}

interface SellerStateProps {
  title: string;
  description: string;
  onRetry?: () => void;
}

function SellerStateCard({ title, description, onRetry }: SellerStateProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {onRetry ? (
          <Button onClick={onRetry} className="w-full sm:w-auto">
            Try Again
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function SellerStatsError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}): React.JSX.Element {
  return (
    <SellerStateCard title="Unable to Load Statistics" description={message} onRetry={onRetry} />
  );
}

export function SellerStatsNoData({ onRetry }: { onRetry: () => void }): React.JSX.Element {
  return (
    <SellerStateCard
      title="No Data Available"
      description="Dashboard statistics could not be retrieved."
      onRetry={onRetry}
    />
  );
}

export function SellerStatsEmpty({
  onAddProduct,
}: {
  onAddProduct: () => void;
}): React.JSX.Element {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p role="status" className="text-sm font-semibold">
            No activity yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Once you publish products and receive orders, your statistics will appear here.
          </p>
        </div>
        <Button onClick={onAddProduct} variant="outline">
          Add your first product
        </Button>
      </CardContent>
    </Card>
  );
}

export interface SellerDashboardOverviewProps {
  stats: SellerStats;
}

interface MonthlySalesChartProps {
  monthlySales: SellerStats["monthlySales"];
}

function MonthlySalesChart({ monthlySales }: MonthlySalesChartProps): React.JSX.Element {
  if (monthlySales.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Monthly sales and earnings</CardTitle>
          <CardDescription>
            Gross sales, platform commission, and net earnings per eligible (paid and completed)
            month.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p role="status" className="text-sm text-muted-foreground">
            No monthly sales data yet. Your chart will appear here once you have completed, paid
            orders.
          </p>
        </CardContent>
      </Card>
    );
  }

  const maxGross = Math.max(...monthlySales.map((row) => row.grossSales), 1);
  const chartHeight = 200;
  const barGroupWidth = 48;
  const gap = 16;
  const chartWidth = monthlySales.length * barGroupWidth + gap;
  const barWidth = 16;
  const netBarWidth = 16;
  const netOffset = barWidth + 4;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Monthly sales and earnings</CardTitle>
        <CardDescription>
          Gross sales, platform commission (10%), and net earnings (90%) per month.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto pb-2">
          <svg
            role="img"
            aria-label="Monthly gross sales and net earnings chart"
            viewBox={`0 0 ${chartWidth} ${chartHeight + 28}`}
            className="min-w-[320px]"
          >
            {/* baseline */}
            <line
              x1={0}
              y1={chartHeight}
              x2={chartWidth}
              y2={chartHeight}
              className="stroke-muted-foreground/30"
              strokeWidth={1}
            />
            {monthlySales.map((row, index) => {
              const groupX = index * barGroupWidth + gap;
              const grossHeight = (row.grossSales / maxGross) * (chartHeight - 8);
              const netHeight = (row.netEarnings / maxGross) * (chartHeight - 8);
              const grossY = chartHeight - grossHeight;
              const netY = chartHeight - netHeight;
              return (
                <g key={row.month}>
                  <rect
                    x={groupX}
                    y={grossY}
                    width={barWidth}
                    height={grossHeight}
                    rx={2}
                    className="fill-primary"
                  >
                    <title>{`${row.month}: Gross sales ${row.grossSales.toFixed(2)}`}</title>
                  </rect>
                  <rect
                    x={groupX + netOffset}
                    y={netY}
                    width={netBarWidth}
                    height={netHeight}
                    rx={2}
                    className="fill-emerald-600"
                  >
                    <title>{`${row.month}: Net earnings ${row.netEarnings.toFixed(2)}`}</title>
                  </rect>
                  <text
                    x={groupX + barGroupWidth / 2}
                    y={chartHeight + 14}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[10px]"
                  >
                    {row.month}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-primary" aria-hidden="true" /> Gross sales
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-emerald-600" aria-hidden="true" /> Net earnings
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-muted-foreground/30" aria-hidden="true" />{" "}
            Commission = gross − net (10%)
          </span>
        </div>
        <ul className="mt-3 space-y-1 text-xs">
          {monthlySales.map((row) => (
            <li key={row.month} className="flex justify-between gap-4">
              <span className="font-medium">{row.month}</span>
              <span className="text-muted-foreground">
                Gross {row.grossSales.toFixed(2)} · Commission {row.platformCommission.toFixed(2)} ·
                Net {row.netEarnings.toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function SellerDashboardOverview({
  stats,
}: SellerDashboardOverviewProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Seller Dashboard
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Overview</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            A summary of your products, orders, revenue, and customer reviews.
          </p>
        </div>
        <Badge>Seller</Badge>
      </div>

      <SellerStatsKpis stats={stats} />

      <MonthlySalesChart monthlySales={stats.monthlySales} />

      <SellerReviewStats reviewStats={stats.reviewStats} />
    </div>
  );
}
