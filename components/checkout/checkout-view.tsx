"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole, type CartView as CartData } from "@pixelmart/shared";

import { CheckoutContent } from "@/components/checkout/checkout-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { getCart } from "@/lib/cart-api";
import { notifyCartUpdated } from "@/lib/cart-events";
import { OrdersApiError, checkout, friendlyOrderError } from "@/lib/orders-api";

interface CheckoutViewProps {
  apiBaseUrl: string;
}

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `checkout-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

function isCartStateError(error: unknown): boolean {
  return (
    error instanceof OrdersApiError &&
    (error.code === "EMPTY_CART" ||
      error.code === "PRODUCT_UNAVAILABLE" ||
      error.code === "INVALID_CART_ITEM")
  );
}

export function CheckoutView({ apiBaseUrl }: CheckoutViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  const [cart, setCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      router.replace(`/login?callbackUrl=${encodeURIComponent("/checkout")}`);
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
    setLoadError(null);

    getCart(apiBaseUrl)
      .then(({ cart: nextCart }) => {
        if (active) {
          setCart(nextCart);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCart(null);
          setLoadError(friendlyOrderError(error));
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
  }, [apiBaseUrl, isPending, refreshKey, role, userId]);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handlePlaceOrder = useCallback((): void => {
    if (submittingRef.current) {
      return;
    }

    // One key per checkout attempt sequence: retries after a network failure
    // reuse the key and return the same order instead of creating a duplicate.
    idempotencyKeyRef.current ??= newIdempotencyKey();
    submittingRef.current = true;
    setIsSubmitting(true);
    setActionError(null);

    checkout(apiBaseUrl, idempotencyKeyRef.current)
      .then(({ order }) => {
        notifyCartUpdated();
        router.replace(`/orders/${order.id}`);
      })
      .catch((error: unknown) => {
        setActionError(friendlyOrderError(error));
        if (isCartStateError(error)) {
          setRefreshKey((current) => current + 1);
        }
      })
      .finally(() => {
        submittingRef.current = false;
        setIsSubmitting(false);
      });
  }, [apiBaseUrl, router]);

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
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-200">Checkout</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Review and place your order
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            PixelMart re-checks every product and price on the server before creating your order.
            Orders are created as pending payment; you&apos;ll pay securely with Stripe from the
            order page.
          </p>
        </div>
      </section>

      <div className="mt-8">
        {isBuyerReady ? (
          <CheckoutContent
            cart={cart}
            isLoading={isLoading}
            error={loadError}
            actionError={actionError}
            isSubmitting={isSubmitting}
            onRetry={handleRetry}
            onPlaceOrder={handlePlaceOrder}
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
                  <Link href={`/login?callbackUrl=${encodeURIComponent("/checkout")}`}>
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
