"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { BuyerStats } from "@pixelmart/shared";
import { DEFAULT_USER_ROLE, isUserRole, USER_ROLE_LABELS } from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BuyerDashboardStats,
  BuyerStatsEmpty,
  BuyerStatsError,
  BuyerStatsNoData,
  BuyerStatsSkeleton,
} from "@/components/dashboard/buyer-dashboard-stats";
import { friendlyDashboardStatsError, getBuyerStats } from "@/lib/dashboard-stats-api";
import { getWebApiBaseUrl } from "@/lib/env.browser";
import { authClient } from "@/lib/auth-client";

function isEmptyStats(stats: BuyerStats): boolean {
  return stats.totalOrders === 0 && stats.totalReviews === 0;
}

export function BuyerDashboard(): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [stats, setStats] = useState<BuyerStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  const isBuyer = session?.user.role === "buyer";
  const runStatsRequest = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setIsLoadingStats(true);
    setStatsError(null);

    try {
      const data = await getBuyerStats(getWebApiBaseUrl(), { signal });
      if (signal?.aborted) {
        return;
      }
      setStats(data);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setStatsError(friendlyDashboardStatsError(err));
    } finally {
      if (!signal?.aborted) {
        setIsLoadingStats(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isPending || !session || !isBuyer) {
      return;
    }

    const controller = new AbortController();
    void runStatsRequest(controller.signal);

    return () => {
      controller.abort();
    };
  }, [isPending, session, isBuyer, runStatsRequest]);

  const handleRetry = useCallback((): void => {
    if (isPending || !session || !isBuyer) {
      return;
    }
    void runStatsRequest();
  }, [isPending, session, isBuyer, runStatsRequest]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/dashboard/buyer")}`);
      return;
    }

    const role = isUserRole(session.user.role) ? session.user.role : DEFAULT_USER_ROLE;
    if (role !== "buyer") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {isPending ? "Checking your session..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  const user = session.user;
  const userRole = isUserRole(user.role) ? user.role : DEFAULT_USER_ROLE;

  if (userRole !== "buyer") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <p className="text-center text-sm text-muted-foreground">Redirecting...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Buyer Dashboard
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome back, {user.name}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Your PixelMart buyer account is active. Review your activity below.
          </p>
        </div>
        <Badge>{USER_ROLE_LABELS[userRole]}</Badge>
      </div>

      <section aria-label="Buyer statistics">
        {isLoadingStats ? (
          <BuyerStatsSkeleton />
        ) : statsError ? (
          <BuyerStatsError message={statsError} onRetry={handleRetry} />
        ) : !stats ? (
          <BuyerStatsNoData onRetry={handleRetry} />
        ) : isEmptyStats(stats) ? (
          <div className="space-y-4">
            <BuyerDashboardStats stats={stats} />
            <BuyerStatsEmpty stats={stats} />
          </div>
        ) : (
          <BuyerDashboardStats stats={stats} />
        )}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b">
            <CardTitle className="text-xl">Account overview</CardTitle>
            <CardDescription>Your signed-in buyer account details.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-md border bg-muted/30 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Name
                </dt>
                <dd className="mt-1 text-sm font-semibold">{user.name}</dd>
              </div>
              <div className="rounded-md border bg-muted/30 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Email
                </dt>
                <dd className="mt-1 break-all text-sm font-semibold">{user.email}</dd>
              </div>
              <div className="rounded-md border bg-muted/30 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Role
                </dt>
                <dd className="mt-1 text-sm font-semibold">{USER_ROLE_LABELS[userRole]}</dd>
              </div>
              <div className="rounded-md border bg-muted/30 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Profile photo
                </dt>
                <dd className="mt-1 break-all text-sm font-semibold">
                  {user.image ?? "Not provided"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Quick actions</CardTitle>
            <CardDescription>Manage your PixelMart account.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button asChild>
              <Link href="/profile">View profile</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/seller/apply">Apply to become a seller</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/buyer/reviews">My reviews</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Browse marketplace</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
