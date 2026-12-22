"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { SellerStats } from "@pixelmart/shared";

import {
  SellerDashboardOverview,
  SellerStatsEmpty,
  SellerStatsError,
  SellerStatsNoData,
  SellerStatsSkeleton,
} from "@/components/dashboard/seller-dashboard-overview";
import { friendlyDashboardStatsError, getSellerStats } from "@/lib/dashboard-stats-api";
import { getWebApiBaseUrl } from "@/lib/env.browser";

function isEmptyStats(stats: SellerStats): boolean {
  return (
    stats.totalProducts === 0 &&
    stats.totalOrders === 0 &&
    stats.reviewStats.totalActive === 0 &&
    stats.reviewStats.totalRemoved === 0
  );
}

export default function SellerDashboardPage(): React.JSX.Element {
  const router = useRouter();
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      setStats(await getSellerStats(getWebApiBaseUrl()));
    } catch (err) {
      setError(friendlyDashboardStatsError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  if (isLoading) {
    return <SellerStatsSkeleton />;
  }

  if (error) {
    return (
      <div className="space-y-6">
        <SellerStatsError message={error} onRetry={() => void fetchStats()} />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="space-y-6">
        <SellerStatsNoData onRetry={() => void fetchStats()} />
      </div>
    );
  }

  if (isEmptyStats(stats)) {
    return (
      <div className="space-y-6">
        <SellerDashboardOverview stats={stats} />
        <SellerStatsEmpty onAddProduct={() => router.push("/dashboard/seller/products/add")} />
      </div>
    );
  }

  return <SellerDashboardOverview stats={stats} />;
}
