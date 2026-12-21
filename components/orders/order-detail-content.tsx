"use client";

import Link from "next/link";

import type { OrderView } from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cartItemCountLabel } from "@/lib/cart";
import {
  canPayOrder,
  formatOrderDate,
  orderReference,
  orderStatusLabel,
  paymentStatusLabel,
} from "@/lib/orders";
import { formatProductPrice } from "@/lib/product-list";

export interface OrderDetailContentProps {
  order: OrderView | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  /** Hint from the Stripe return URL. Never treated as proof of payment on its own. */
  paymentHint?: string | null;
  isStartingPayment?: boolean;
  paymentActionError?: string | null;
  onStartPayment?: () => void;
}

export function OrderDetailContent({
  order,
  isLoading,
  error,
  onRetry,
  paymentHint = null,
  isStartingPayment = false,
  paymentActionError = null,
  onStartPayment,
}: OrderDetailContentProps): React.JSX.Element {
  const currency = order?.currency ?? "BDT";

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="status" className="text-sm text-muted-foreground">
            Loading your order...
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!order) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {error ?? "This order could not be loaded. Try again."}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={onRetry}>
              Try again
            </Button>
            <Button asChild variant="outline">
              <Link href="/orders">Back to orders</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-bold">Order {orderReference(order.id)}</h2>
        <Badge className="border-slate-200 bg-muted text-slate-600">
          {orderStatusLabel(order.orderStatus)}
        </Badge>
        <Badge className="border-slate-200 bg-muted text-slate-600">
          {paymentStatusLabel(order.paymentStatus)}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Placed {formatOrderDate(order.createdAt)} · {cartItemCountLabel(order.itemCount)}
      </p>

      {order.paymentStatus === "PAID" ? (
        <div
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-900"
        >
          Payment received and confirmed by Stripe. Download access is not included yet.
        </div>
      ) : paymentHint === "success" ? (
        <div
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900"
        >
          We&apos;re confirming your payment with Stripe. This page shows the server-confirmed
          status — refresh in a moment if it still looks unpaid.{" "}
          <button type="button" className="font-semibold underline" onClick={onRetry}>
            Refresh status
          </button>
        </div>
      ) : paymentHint === "failed" || order.paymentStatus === "FAILED" ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
        >
          Your last payment attempt did not complete. This order is still unpaid — you can try
          paying again.
        </div>
      ) : paymentHint === "cancelled" ? (
        <div
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900"
        >
          Payment was cancelled. This order is still unpaid — you can pay whenever you&apos;re
          ready.
        </div>
      ) : order.paymentStatus === "UNPAID" ? (
        <div
          role="status"
          className="rounded-md border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-900"
        >
          This order is unpaid. Pay securely with Stripe when you&apos;re ready — no download access
          is included yet.
        </div>
      ) : null}

      {paymentActionError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
        >
          {paymentActionError}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>Prices captured when this order was placed.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4" aria-label="Order items">
              {order.items.map((item) => (
                <li key={item.productId} className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail.url}
                    alt={item.thumbnail.alt ?? item.name}
                    className="h-14 w-14 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.fileType} · {item.quantity} ×{" "}
                      {formatProductPrice(item.unitPrice, currency)}
                    </p>
                    {item.discountPrice !== null ? (
                      <p className="text-xs text-muted-foreground">
                        <span className="line-through">
                          {formatProductPrice(item.regularPrice, currency)}
                        </span>{" "}
                        each at purchase
                      </p>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold">
                    {formatProductPrice(item.lineTotal, currency)}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <aside aria-label="Order totals" className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Totals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatProductPrice(order.subtotal, currency)}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-3 text-base font-semibold">
                <span>Total</span>
                <span>{formatProductPrice(order.total, currency)}</span>
              </div>
              <dl className="space-y-2 border-t pt-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Order status</dt>
                  <dd className="font-medium">{orderStatusLabel(order.orderStatus)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Payment status</dt>
                  <dd className="font-medium">{paymentStatusLabel(order.paymentStatus)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Currency</dt>
                  <dd className="font-medium">{order.currency}</dd>
                </div>
              </dl>
              {canPayOrder(order) && onStartPayment ? (
                <Button
                  type="button"
                  className="w-full"
                  onClick={onStartPayment}
                  disabled={isStartingPayment}
                >
                  {isStartingPayment
                    ? "Starting payment…"
                    : order.paymentStatus === "FAILED"
                      ? "Retry payment with Stripe"
                      : "Pay with Stripe"}
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>

      <Button asChild variant="outline">
        <Link href="/orders">Back to orders</Link>
      </Button>
    </div>
  );
}
