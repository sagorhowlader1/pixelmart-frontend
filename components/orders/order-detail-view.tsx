"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole, type OrderView } from "@pixelmart/shared";

import { OrderDetailContent } from "@/components/orders/order-detail-content";
import { PageHero } from "@/components/shared/page-hero";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import {
  friendlyOrderError,
  getOrder,
  initiatePayment,
  isTrustedGatewayUrl,
} from "@/lib/orders-api";
import { paymentReturnHint } from "@/lib/orders";

interface OrderDetailViewProps {
  apiBaseUrl: string;
  orderId: string;
  paymentHint?: string | null;
}

export function OrderDetailView({
  apiBaseUrl,
  orderId,
  paymentHint = null,
}: OrderDetailViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [order, setOrder] = useState<OrderView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [paymentActionError, setPaymentActionError] = useState<string | null>(null);
  const startingPaymentRef = useRef(false);

  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;
  const userId = session?.user.id ?? null;
  const callbackUrl = `/orders/${orderId}`;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    if (role !== "buyer") {
      router.replace("/unauthorized");
    }
  }, [callbackUrl, isPending, role, router, session]);

  useEffect(() => {
    if (isPending || !userId || role !== "buyer") {
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    getOrder(apiBaseUrl, orderId)
      .then(({ order: nextOrder }) => {
        if (active) {
          setOrder(nextOrder);
        }
      })
      .catch((fetchError: unknown) => {
        if (active) {
          setOrder(null);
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
  }, [apiBaseUrl, isPending, orderId, refreshKey, role, userId]);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleStartPayment = useCallback((): void => {
    if (startingPaymentRef.current) {
      return;
    }

    startingPaymentRef.current = true;
    setIsStartingPayment(true);
    setPaymentActionError(null);

    initiatePayment(apiBaseUrl, orderId)
      .then(({ payment }) => {
        if (!isTrustedGatewayUrl(payment.gatewayUrl)) {
          throw new Error("Untrusted gateway URL");
        }
        // Full-page redirect to the Stripe hosted checkout. The return hint is
        // never shown as success — this page re-reads the order from the server.
        window.location.assign(payment.gatewayUrl);
      })
      .catch((error: unknown) => {
        startingPaymentRef.current = false;
        setIsStartingPayment(false);
        setPaymentActionError(
          error instanceof Error && error.message === "Untrusted gateway URL"
            ? "Payment could not be started safely. Try again."
            : friendlyOrderError(error),
        );
      });
  }, [apiBaseUrl, orderId]);

  const isBuyerReady = !isPending && Boolean(userId) && role === "buyer";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <PageHero eyebrow="Order details" title="Your order">
        Purchase-time items and totals for this order. Pay securely with Stripe when you&apos;re
        ready.
      </PageHero>

      <div className="mt-8">
        {isBuyerReady ? (
          <OrderDetailContent
            order={order}
            isLoading={isLoading}
            error={error}
            onRetry={handleRetry}
            paymentHint={paymentReturnHint(paymentHint)}
            isStartingPayment={isStartingPayment}
            paymentActionError={paymentActionError}
            onStartPayment={handleStartPayment}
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
                  <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
                    Sign in
                  </Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
