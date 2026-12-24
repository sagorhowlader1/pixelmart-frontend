"use client";

import Link from "next/link";

import { type CartView } from "@pixelmart/shared";

import { cartItemCountLabel } from "@/lib/cart";

import { AnimatedCard } from "@/components/animation/AnimatedCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { canCheckout } from "@/lib/orders";
import { formatProductPrice } from "@/lib/product-list";

export interface CheckoutContentProps {
  cart: CartView | null;
  isLoading: boolean;
  error: string | null;
  actionError: string | null;
  isSubmitting: boolean;
  onRetry: () => void;
  onPlaceOrder: () => void;
}

export function CheckoutContent({
  cart,
  isLoading,
  error,
  actionError,
  isSubmitting,
  onRetry,
  onPlaceOrder,
}: CheckoutContentProps): React.JSX.Element {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="status" className="text-sm text-muted-foreground">
            Loading checkout...
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!cart) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {error ?? "Your checkout could not be loaded. Try again."}
          </div>
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (cart.items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6">
          <div>
            <h2 className="text-lg font-semibold">Your cart is empty</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a product before placing an order.
            </p>
          </div>
          <Button asChild>
            <Link href="/explore">Browse products</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const checkoutAllowed = canCheckout(cart);
  const currency = cart.currency ?? "BDT";
  const serverTotal = cart.total ?? cart.subtotal;

  return (
    <div className="space-y-6">
      {actionError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {cart.hasUnavailableItems ? (
        <div
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900"
        >
          Some items in your cart are no longer available. Remove them from your{" "}
          <Link href="/cart" className="font-semibold underline">
            cart
          </Link>{" "}
          before checking out.
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <AnimatedCard whileInView>
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>
              Prices are confirmed by PixelMart when your order is placed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4" aria-label="Checkout items">
              {cart.items.map((item) => (
                <li key={item.productId} className="flex items-center gap-4">
                  {item.available && item.product ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.product.thumbnail.url}
                      alt={item.product.thumbnail.alt ?? item.product.name}
                      className="h-14 w-14 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
                      N/A
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {item.available && item.product ? item.product.name : "Unavailable product"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.available && item.unitPrice !== null
                        ? `${item.quantity} × ${formatProductPrice(item.unitPrice, currency)}`
                        : `Quantity in cart: ${item.quantity}`}
                    </p>
                    {!item.available ? (
                      <Badge className="mt-1 border-amber-500/40 bg-amber-500/10 text-amber-900">
                        Unavailable
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold">
                    {item.lineTotal !== null ? formatProductPrice(item.lineTotal, currency) : "—"}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </AnimatedCard>

        <aside aria-label="Order summary" className="lg:sticky lg:top-24 lg:self-start">
          <AnimatedCard whileInView>
            <CardHeader>
              <CardTitle>Order summary</CardTitle>
              <CardDescription>Server-side pricing from your cart.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Items</span>
                <span className="font-medium">{cartItemCountLabel(cart.itemCount)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatProductPrice(cart.subtotal, currency)}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-3 text-base font-semibold">
                <span>Total</span>
                <span>{formatProductPrice(serverTotal, currency)}</span>
              </div>

              <div
                role="status"
                className="rounded-md border border-sky-500/30 bg-sky-500/10 p-3 text-xs leading-5 text-sky-900"
              >
                Placing this order creates it as pending payment. You&apos;ll pay securely with
                Stripe from the order page — no payment is taken on this step and no downloads are
                included yet.
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={onPlaceOrder}
                disabled={!checkoutAllowed || isSubmitting}
              >
                {isSubmitting ? "Placing order…" : "Place order"}
              </Button>
              {!checkoutAllowed && !isSubmitting ? (
                <p className="text-xs text-muted-foreground">
                  Remove unavailable items from your cart to continue.
                </p>
              ) : null}
            </CardContent>
          </AnimatedCard>
        </aside>
      </div>
    </div>
  );
}
