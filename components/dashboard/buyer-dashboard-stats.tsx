import type { ReactNode } from "react";

import type { BuyerStats } from "@pixelmart/shared";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: number;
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

function OrdersIcon(): React.JSX.Element {
  return (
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
  );
}

function CheckIcon(): React.JSX.Element {
  return (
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
  );
}

function ClockIcon(): React.JSX.Element {
  return (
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
  );
}

function CancelIcon(): React.JSX.Element {
  return (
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
  );
}

function ReviewIcon(): React.JSX.Element {
  return (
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
  );
}

export interface BuyerStatsKpisProps {
  stats: BuyerStats;
}

export function BuyerStatsKpis({ stats }: BuyerStatsKpisProps): React.JSX.Element {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatCard
        label="Total Orders"
        value={stats.totalOrders}
        subtitle="All your orders"
        icon={<OrdersIcon />}
      />
      <StatCard
        label="Completed Orders"
        value={stats.completedOrders}
        subtitle="Successfully fulfilled"
        icon={<CheckIcon />}
      />
      <StatCard
        label="Pending Orders"
        value={stats.pendingOrders}
        subtitle="Awaiting payment"
        icon={<ClockIcon />}
      />
      <StatCard
        label="Cancelled Orders"
        value={stats.cancelledOrders}
        subtitle="Cancelled orders"
        icon={<CancelIcon />}
      />
      <StatCard
        label="Total Reviews"
        value={stats.totalReviews}
        subtitle="Reviews you have written"
        icon={<ReviewIcon />}
      />
    </div>
  );
}

export function BuyerStatsSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-lg border bg-muted/50" />
        ))}
      </div>
      <p className="text-sm text-muted-foreground">Loading your statistics…</p>
    </div>
  );
}

interface BuyerStateProps {
  title: string;
  description: string;
  onRetry: () => void;
}

function BuyerStateCard({ title, description, onRetry }: BuyerStateProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={onRetry} className="w-full sm:w-auto">
          Try Again
        </Button>
      </CardContent>
    </Card>
  );
}

export function BuyerStatsError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}): React.JSX.Element {
  return (
    <BuyerStateCard title="Unable to Load Statistics" description={message} onRetry={onRetry} />
  );
}

export function BuyerStatsNoData({ onRetry }: { onRetry: () => void }): React.JSX.Element {
  return (
    <BuyerStateCard
      title="No Data Available"
      description="Dashboard statistics could not be retrieved."
      onRetry={onRetry}
    />
  );
}

export function BuyerStatsEmpty({ stats }: { stats: BuyerStats }): React.JSX.Element {
  const hasNoActivity = stats.totalOrders === 0 && stats.totalReviews === 0;

  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p role="status" className="text-sm font-semibold">
            {hasNoActivity ? "No activity yet" : "No recent activity"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasNoActivity
              ? "Once you place orders and write reviews, your statistics will appear here."
              : "Your recent activity is empty. New orders and reviews will show up here."}
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/">Browse marketplace</a>
        </Button>
      </CardContent>
    </Card>
  );
}

export interface BuyerDashboardStatsProps {
  stats: BuyerStats;
}

export function BuyerDashboardStats({ stats }: BuyerDashboardStatsProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Your activity
          </p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Statistics</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            A summary of your orders and reviews.
          </p>
        </div>
      </div>

      <BuyerStatsKpis stats={stats} />
    </div>
  );
}
