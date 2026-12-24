"use client";

import { useCallback, useEffect, useState } from "react";

import type { AdminStats } from "@pixelmart/shared";

import { getAdminStats, friendlyDashboardStatsError } from "@/lib/dashboard-stats-api";
import { getWebApiBaseUrl } from "@/lib/env.browser";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  badge?: React.JSX.Element;
}

function StatCard({ title, value, subtitle, badge }: StatCardProps) {
  return (
    <AnimatedCard whileInView>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {badge && <Badge>{badge}</Badge>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </CardContent>
    </AnimatedCard>
  );
}

interface ListItemProps {
  label: string;
  value: number;
  status?: string;
}

function ListItem({ label, value, status }: ListItemProps) {
  return (
    <div className="flex items-center justify-between py-2 border-b last:border-b-0">
      <div className="flex items-center gap-2">
        {status && <span className="text-xs font-medium">{status}</span>}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}

interface AdminDashboardProps {
  stats: AdminStats;
}

function AdminDashboardContent({ stats }: AdminDashboardProps) {
  const {
    totalUsers,
    totalSellers,
    pendingSellerApplications,
    productsByStatus,
    ordersByStatus,
    totalRevenue,
    reviewStats,
  } = stats;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Admin Dashboard
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Overview</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Monitor platform activity, seller applications, and review moderation.
          </p>
        </div>
      </div>

      {/* Key metrics row */}
      <div className="grid gap-4 mb-8 lg:grid-cols-4">
        <StatCard title="Total Users" value={totalUsers} subtitle="Registered accounts" />
        <StatCard title="Total Sellers" value={totalSellers} subtitle="Approved sellers" />
        <StatCard
          title="Pending Applications"
          value={pendingSellerApplications}
          subtitle="Awaiting review"
        />
        <StatCard
          title="Total Revenue"
          value={`BDT ${totalRevenue.toLocaleString()}`}
          subtitle="From successful payments"
        />
      </div>

      {/* Products and Orders status */}
      <div className="grid gap-6 mb-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Products by Status</CardTitle>
            <CardDescription>
              Distribution of products across review and publication states.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-0">
              {productsByStatus.length > 0 ? (
                productsByStatus.map((item) => (
                  <ListItem
                    key={item.status}
                    label={item.status
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c: string) => c.toUpperCase())}
                    value={item.count}
                  />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No products found.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Orders by Status</CardTitle>
            <CardDescription>
              Distribution of customer orders across lifecycle states.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-0">
              {ordersByStatus.length > 0 ? (
                ordersByStatus.map((item) => (
                  <ListItem
                    key={item.status}
                    label={item.status
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c: string) => c.toUpperCase())}
                    value={item.count}
                  />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No orders found.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Review statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Review Statistics</CardTitle>
          <CardDescription>
            Moderation status and average rating for customer reviews.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 lg:grid-cols-3">
            <StatCard
              title="Active Reviews"
              value={reviewStats.totalActive}
              subtitle="Approved and visible"
            />
            <StatCard
              title="Removed Reviews"
              value={reviewStats.totalRemoved}
              subtitle="Moderator removed"
            />
            <StatCard
              title="Average Rating"
              value={
                reviewStats.averageRating !== null ? reviewStats.averageRating.toFixed(1) : "—"
              }
              subtitle="Out of 5"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminDashboardPage(): React.JSX.Element {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const stats = await getAdminStats(getWebApiBaseUrl());
      setStats(stats);
    } catch (err) {
      setError(friendlyDashboardStatsError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-3 border-primary" />
          <p className="mt-4 text-sm text-muted-foreground">Loading dashboard statistics…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Unable to Load Statistics</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={fetchStats} className="w-full sm:w-auto">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">No Data Available</CardTitle>
            <CardDescription>Dashboard statistics could not be retrieved.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={fetchStats} className="w-full sm:w-auto">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AdminDashboardContent stats={stats} />;
}
