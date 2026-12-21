"use client";

import Link from "next/link";

import type { OrderListResult } from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cartItemCountLabel } from "@/lib/cart";
import {
  formatOrderDate,
  orderReference,
  orderStatusLabel,
  paymentStatusLabel,
} from "@/lib/orders";
import { formatProductPrice } from "@/lib/product-list";

export interface OrdersContentProps {
  result: OrderListResult | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

export function OrdersContent({
  result,
  isLoading,
  error,
  onRetry,
  onPageChange,
}: OrdersContentProps): React.JSX.Element {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p role="status" className="text-sm text-muted-foreground">
            Loading your orders...
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!result) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {error ?? "Your orders could not be loaded. Try again."}
          </div>
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (result.orders.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6">
          <div>
            <h2 className="text-lg font-semibold">No orders yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              When you place an order, it will appear here with its purchase-time pricing.
            </p>
          </div>
          <Button asChild>
            <Link href="/explore">Browse products</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const hasPreviousPage = result.page > 1;
  const hasNextPage = result.page < result.totalPages;

  return (
    <div className="space-y-6">
      <ul className="space-y-4" aria-label="Your orders">
        {result.orders.map((order) => (
          <li key={order.id}>
            <Card>
              <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="font-semibold text-electric hover:underline"
                    >
                      Order {orderReference(order.id)}
                    </Link>
                    <Badge className="border-slate-200 bg-muted text-slate-600">
                      {orderStatusLabel(order.orderStatus)}
                    </Badge>
                    <Badge className="border-slate-200 bg-muted text-slate-600">
                      {paymentStatusLabel(order.paymentStatus)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Placed {formatOrderDate(order.createdAt)} ·{" "}
                    {cartItemCountLabel(order.itemCount)} ·{" "}
                    {order.items.map((item) => item.name).join(", ")}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <p className="text-lg font-bold">
                    {formatProductPrice(order.total, order.currency)}
                  </p>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/orders/${order.id}`}
                      aria-label={`View order ${orderReference(order.id)} details`}
                    >
                      View details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {result.totalPages > 1 ? (
        <nav aria-label="Orders pagination" className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={!hasPreviousPage}
            onClick={() => onPageChange(result.page - 1)}
          >
            Previous
          </Button>
          <p className="text-sm text-muted-foreground">
            Page {result.page} of {result.totalPages}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={!hasNextPage}
            onClick={() => onPageChange(result.page + 1)}
          >
            Next
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
