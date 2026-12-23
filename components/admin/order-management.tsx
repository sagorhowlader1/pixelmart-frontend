"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  DEFAULT_USER_ROLE,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  isUserRole,
  type AdminOrderDetail,
  type AdminOrderListResult,
  type AdminOrderSummary,
  type OrderStatus,
} from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  friendlyAdminOrdersError,
  getAdminOrder,
  listAdminOrders,
} from "@/lib/admin-orders-api";
import { authClient } from "@/lib/auth-client";

const STATUS_OPTIONS: Array<{ value: OrderStatus | "all"; label: string }> = [
  { value: "all", label: "All statuses" },
  ...ORDER_STATUSES.map((status) => ({ value: status, label: ORDER_STATUS_LABELS[status] })),
];

const PAGE_SIZES = [10, 20, 50];

interface AdminOrdersViewProps {
  apiBaseUrl: string;
}

function statusBadge(status: string): React.JSX.Element {
  const className =
    status === "COMPLETED"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
      : status === "PENDING_PAYMENT"
        ? "border-amber-500/30 bg-amber-500/10 text-amber-700"
        : "border-destructive/30 bg-destructive/10 text-destructive";
  return <Badge className={className}>{status}</Badge>;
}

function paymentBadge(paymentStatus: string): React.JSX.Element {
  const className =
    paymentStatus === "PAID"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
      : paymentStatus === "REFUNDED"
        ? "border-destructive/30 bg-destructive/10 text-destructive"
        : "border-amber-500/30 bg-amber-500/10 text-amber-700";
  return <Badge className={className}>{paymentStatus}</Badge>;
}

export function OrderManagement({ apiBaseUrl }: AdminOrdersViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const SEARCH_DEBOUNCE_MS = 300;

  const role: "admin" | "seller" | "buyer" | null = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;

  const [result, setResult] = useState<AdminOrderListResult | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminOrderDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Monotonic request sequence guards: only the latest request may commit state,
  // so a slower earlier response can never overwrite a newer one.
  const listRequestId = useRef(0);
  const detailRequestId = useRef(0);

  // Debounce the search input. The initial value is applied immediately; later
  // keystrokes settle after SEARCH_DEBOUNCE_MS so we don't fire per-character.
  const searchDebouncedOnMount = useRef(false);
  useEffect(() => {
    if (!searchDebouncedOnMount.current) {
      searchDebouncedOnMount.current = true;
      setDebouncedSearch(search);
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // Changing the (debounced) search resets to page 1; status and page-size
  // handlers reset immediately via setPage(1) below.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  // Client-side access boundary: while the session is pending, wait; once known,
  // redirect logged-out users to login and non-admins to /unauthorized. The
  // backend verifyToken/verifyAdmin middleware remains the authoritative gate.
  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/orders")}`);
      return;
    }

    if (role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, role, router]);

  const load = useCallback(async () => {
    const requestId = ++listRequestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await listAdminOrders(apiBaseUrl, {
        search: debouncedSearch.trim() || undefined,
        status: status === "all" ? undefined : status,
        page,
        limit,
      });
      if (requestId !== listRequestId.current) {
        return; // Superseded by a newer request; ignore the stale response.
      }
      setResult(data);
    } catch (caught) {
      if (requestId !== listRequestId.current) {
        return; // Ignore errors from superseded requests.
      }
      setError(friendlyAdminOrdersError(caught));
      setResult(null);
    } finally {
      if (requestId === listRequestId.current) {
        setIsLoading(false);
      }
    }
  }, [apiBaseUrl, debouncedSearch, status, page, limit]);

  useEffect(() => {
    if (isPending || role !== "admin") {
      return;
    }
    void load();
  }, [load, isPending, role]);

  async function openDetail(orderId: string): Promise<void> {
    if (isPending || role !== "admin") {
      return;
    }
    const requestId = ++detailRequestId.current;
    setIsLoadingDetail(true);
    setDetailError(null);
    setSelected(null);
    try {
      const { order } = await getAdminOrder(apiBaseUrl, orderId);
      if (requestId !== detailRequestId.current) {
        return; // A newer detail request superseded this one.
      }
      setSelected(order);
    } catch (caught) {
      if (requestId !== detailRequestId.current) {
        return;
      }
      setDetailError(friendlyAdminOrdersError(caught));
    } finally {
      if (requestId === detailRequestId.current) {
        setIsLoadingDetail(false);
      }
    }
  }

  function applySearch(): void {
    setPage(1);
  }

  function handleSearchChange(value: string): void {
    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(value: string): void {
    setStatus(value as OrderStatus | "all");
    setPage(1);
  }

  function handleLimitChange(value: number): void {
    setLimit(value);
    setPage(1);
  }

  function orders(): AdminOrderSummary[] {
    return result?.orders ?? [];
  }

  // Client-side access boundary: render a loading placeholder until the session
  // is known and the user is confirmed Admin. The server remains authoritative.
  if (isPending || role !== "admin") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-sm text-muted-foreground">Loading orders...</p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Orders</CardTitle>
        <CardDescription>
          Search orders by order ID or buyer email, filter by status, and open details to review
          items and payment information.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="admin-order-search" className="mb-1 block text-sm font-medium">
              Search order ID or buyer email
            </label>
            <div className="flex gap-2">
              <input
                id="admin-order-search"
                type="search"
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    applySearch();
                  }
                }}
                placeholder="e.g. 507f1f77bcf86cd799439011 or ava@example.com"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <Button type="button" variant="outline" onClick={applySearch}>
                Search
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="admin-order-status" className="text-sm font-medium">
              Status
            </label>
            <select
              id="admin-order-status"
              value={status}
              onChange={(event) => handleStatusChange(event.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="admin-order-limit" className="text-sm font-medium">
              Per page
            </label>
            <select
              id="admin-order-limit"
              value={limit}
              onChange={(event) => handleLimitChange(Number(event.target.value))}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-live="polite" className="space-y-2">
            <div className="h-12 animate-pulse rounded-md bg-muted/50" />
            <div className="h-12 animate-pulse rounded-md bg-muted/50" />
            <div className="h-12 animate-pulse rounded-md bg-muted/50" />
            <p className="text-sm text-muted-foreground">Loading orders...</p>
          </div>
        ) : orders().length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Order</th>
                  <th className="px-3 py-2 font-medium">Buyer</th>
                  <th className="px-3 py-2 font-medium">Total</th>
                  <th className="px-3 py-2 font-medium">Order status</th>
                  <th className="px-3 py-2 font-medium">Payment status</th>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {orders().map((order) => (
                  <tr key={order.id} className="border-b">
                    <td className="px-3 py-2 font-mono text-xs">{order.id}</td>
                    <td className="px-3 py-2">
                      <div>{order.buyer.name}</div>
                      <div className="text-xs text-muted-foreground">{order.buyer.email}</div>
                    </td>
                    <td className="px-3 py-2">
                      {order.total} {order.currency}
                    </td>
                    <td className="px-3 py-2">{statusBadge(order.orderStatus)}</td>
                    <td className="px-3 py-2">{paymentBadge(order.paymentStatus)}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void openDetail(order.id)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            No orders found.
          </p>
        )}

        {result ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Page {result.pagination.page} of {result.pagination.totalPages || 1} ·{" "}
              {result.pagination.total} order{result.pagination.total === 1 ? "" : "s"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLoading || !result.pagination.hasPreviousPage}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLoading || !result.pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>

      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-order-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg border bg-card p-5 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <h2 id="admin-order-detail-title" className="text-lg font-semibold">
                Order {selected.id}
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <p>
                <span className="font-medium">Buyer:</span> {selected.buyer.name} ({selected.buyer.email})
              </p>
              <p>
                <span className="font-medium">Status:</span> {selected.orderStatus} / {selected.paymentStatus}
              </p>
              <p>
                <span className="font-medium">Subtotal:</span> {selected.subtotal} {selected.currency}
              </p>
              <p>
                <span className="font-medium">Discount:</span> {selected.discount} {selected.currency}
              </p>
              <p>
                <span className="font-medium">Total:</span> {selected.total} {selected.currency}
              </p>
              <p>
                <span className="font-medium">Items:</span> {selected.itemCount}
              </p>
              <p>
                <span className="font-medium">Created:</span>{" "}
                {new Date(selected.createdAt).toLocaleString()}
              </p>
              <p>
                <span className="font-medium">Updated:</span>{" "}
                {new Date(selected.updatedAt).toLocaleString()}
              </p>
            </div>

            {selected.payment ? (
              <div className="mt-4 rounded-md border p-3 text-sm">
                <p className="font-medium">Payment</p>
                <p>Status: {selected.payment.status}</p>
                <p>
                  Amount: {selected.payment.amount} {selected.payment.currency}
                </p>
                <p>Paid at: {selected.payment.paidAt ? new Date(selected.payment.paidAt).toLocaleString() : "—"}</p>
                <p className="break-all text-xs text-muted-foreground">
                  Checkout session: {selected.payment.checkoutSessionId ?? "—"}
                </p>
                <p className="break-all text-xs text-muted-foreground">
                  Payment intent: {selected.payment.paymentIntentId ?? "—"}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">No payment record available.</p>
            )}

            {selected.items.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-2 py-1 font-medium">Product</th>
                      <th className="px-2 py-1 font-medium">Qty</th>
                      <th className="px-2 py-1 font-medium">Unit</th>
                      <th className="px-2 py-1 font-medium">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.items.map((item) => (
                      <tr key={item.productId} className="border-b">
                        <td className="px-2 py-1">{item.name}</td>
                        <td className="px-2 py-1">{item.quantity}</td>
                        <td className="px-2 py-1">
                          {item.unitPrice} {selected.currency}
                        </td>
                        <td className="px-2 py-1">
                          {item.lineTotal} {selected.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {isLoadingDetail && !selected ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4"
        >
          <div className="rounded-md border bg-card p-4 text-sm shadow-lg">Loading order details...</div>
        </div>
      ) : null}

      {detailError ? (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 z-50 w-max max-w-md -translate-x-1/2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive shadow-lg"
        >
          {detailError}
        </div>
      ) : null}
    </Card>
  );
}