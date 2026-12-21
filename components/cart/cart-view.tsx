"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole, type CartView as CartData } from "@pixelmart/shared";

import { CartContent, type CartItemPendingAction } from "@/components/cart/cart-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { authClient } from "@/lib/auth-client";
import { cartClearDescription } from "@/lib/cart";
import {
  CartApiError,
  clearCart,
  friendlyCartError,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
} from "@/lib/cart-api";
import { notifyCartUpdated } from "@/lib/cart-events";

interface CartViewProps {
  apiBaseUrl: string;
}

function isStaleCartItemError(error: unknown): boolean {
  return (
    error instanceof CartApiError &&
    (error.code === "PRODUCT_UNAVAILABLE" || error.code === "CART_ITEM_NOT_FOUND")
  );
}

export function CartView({ apiBaseUrl }: CartViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const inFlightItems = useRef<Set<string>>(new Set());
  const clearingRef = useRef(false);

  const [cart, setCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingItems, setPendingItems] = useState<Record<string, CartItemPendingAction>>({});
  const [isClearing, setIsClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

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
      router.replace(`/login?callbackUrl=${encodeURIComponent("/cart")}`);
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
          setLoadError(friendlyCartError(error));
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

  const markPending = useCallback((productId: string, action: CartItemPendingAction): void => {
    setPendingItems((current) => ({ ...current, [productId]: action }));
  }, []);

  const clearPending = useCallback((productId: string): void => {
    setPendingItems((current) => {
      const next = { ...current };
      delete next[productId];
      return next;
    });
  }, []);

  const handleRetry = useCallback((): void => {
    setRefreshKey((current) => current + 1);
  }, []);

  const handleUpdateQuantity = useCallback(
    (productId: string, quantity: number): void => {
      if (inFlightItems.current.has(productId) || clearingRef.current) {
        return;
      }

      inFlightItems.current.add(productId);
      markPending(productId, "update");
      setActionError(null);

      updateCartItemQuantity(apiBaseUrl, productId, { quantity })
        .then(({ cart: nextCart }) => {
          setCart(nextCart);
          notifyCartUpdated();
        })
        .catch((error: unknown) => {
          setActionError(friendlyCartError(error));
          if (isStaleCartItemError(error)) {
            setRefreshKey((current) => current + 1);
          }
        })
        .finally(() => {
          inFlightItems.current.delete(productId);
          clearPending(productId);
        });
    },
    [apiBaseUrl, clearPending, markPending],
  );

  const handleRemoveItem = useCallback(
    (productId: string): void => {
      if (inFlightItems.current.has(productId) || clearingRef.current) {
        return;
      }

      inFlightItems.current.add(productId);
      markPending(productId, "remove");
      setActionError(null);

      removeCartItem(apiBaseUrl, productId)
        .then(({ cart: nextCart }) => {
          setCart(nextCart);
          notifyCartUpdated();
        })
        .catch((error: unknown) => {
          setActionError(friendlyCartError(error));
          if (isStaleCartItemError(error)) {
            setRefreshKey((current) => current + 1);
          }
        })
        .finally(() => {
          inFlightItems.current.delete(productId);
          clearPending(productId);
        });
    },
    [apiBaseUrl, clearPending, markPending],
  );

  const handleClearCartRequest = useCallback((): void => {
    if (clearingRef.current || inFlightItems.current.size > 0) {
      return;
    }

    setConfirmClearOpen(true);
  }, []);

  const handleClearCartCancel = useCallback((): void => {
    if (!clearingRef.current) {
      setConfirmClearOpen(false);
    }
  }, []);

  const handleConfirmClear = useCallback((): void => {
    if (clearingRef.current) {
      return;
    }

    clearingRef.current = true;
    setIsClearing(true);
    setActionError(null);

    clearCart(apiBaseUrl)
      .then(({ cart: nextCart }) => {
        setCart(nextCart);
        setConfirmClearOpen(false);
        notifyCartUpdated();
      })
      .catch((error: unknown) => {
        setActionError(friendlyCartError(error));
        setConfirmClearOpen(false);
      })
      .finally(() => {
        clearingRef.current = false;
        setIsClearing(false);
      });
  }, [apiBaseUrl]);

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
            Shopping cart
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Your cart</h1>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            Review the digital products you have chosen, adjust quantities, and confirm the latest
            server-side pricing before you continue browsing.
          </p>
        </div>
      </section>

      <div className="mt-8">
        {isBuyerReady ? (
          <CartContent
            cart={cart}
            isLoading={isLoading}
            error={loadError}
            actionError={actionError}
            pendingItems={pendingItems}
            isClearing={isClearing}
            onRetry={handleRetry}
            onRemoveItem={handleRemoveItem}
            onUpdateQuantity={handleUpdateQuantity}
            onClearCart={handleClearCartRequest}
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
                  <Link href={`/login?callbackUrl=${encodeURIComponent("/cart")}`}>Sign in</Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear cart"
        description={cartClearDescription(cart?.itemCount ?? 0)}
        confirmLabel="Clear cart"
        busyLabel="Clearing…"
        isBusy={isClearing}
        onConfirm={handleConfirmClear}
        onCancel={handleClearCartCancel}
      />
    </div>
  );
}
