"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole, type OrderListResult } from "@pixelmart/shared";

import { OrdersContent } from "@/components/orders/orders-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { friendlyOrderError, getOrders } from "@/lib/orders-api";

interface OrdersViewProps {
  apiBaseUrl: string;
}

const PAGE_LIMIT = 12;

export function OrdersView({ apiBaseUrl }: OrdersViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [result, setResult] = useState<OrderListResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/orders")}`);
      return;
    }

    if (role !== "buyer") {
      router.replace("/unauthorized");
    }
  }, [isPending, role, router, session]);

  useEffect(() => {
    if (isPending || !userId || role !== "buyer") {
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    getOrders(apiBaseUrl, { page, limit: PAGE_LIMIT })
      .then((nextResult) => {
        if (active) {
          setResult(nextResult);
        }
      })
      .catch((fetchError: unknown) => {
        if (active) {
          setResult(null);
          setError(friendlyOrderError(fetchError));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, isPending, page, refreshKey, role, userId]);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handlePageChange = useCallback((nextPage: number): void => {
    setPage(nextPage);
  }, []);

  const isBuyerReady = !isPending && Boolean(userId) && role === "buyer";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="relative overflow-hidden rounded-2xl bg-charcoal px-6 py-10 text-white sm:px-10">
        <div className="absolute inset-0 grid-backdrop opacity-40" aria-hidden="true" />
        <div
          className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-electric/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-200">
            Order history
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Your orders</h1>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            Every order keeps the prices from the moment you placed it, even if a product changes
            later.
          </p>
        </div>
      </section>

      <div className="mt-8">
        {isBuyerReady ? (
          <OrdersContent
            result={result}
            isLoading={isLoading}
            error={error}
            onRetry={handleRetry}
            onPageChange={handlePageChange}
          />
        ) : (
          <Card>
            <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <p role="status" className="text-sm text-muted-foreground">
                {isPending || !session
                  ? "Checking your account…"
                  : "Redirecting you to a page you can access…"}
              </p>
              {!isPending && !session ? (
                <Button asChild variant="outline">
                  <Link href={`/login?callbackUrl=${encodeURIComponent("/orders")}`}>Sign in</Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
