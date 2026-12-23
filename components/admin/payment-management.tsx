"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  DEFAULT_USER_ROLE,
  PAYMENT_ATTEMPT_STATUSES,
  isUserRole,
  type AdminPaymentDetail,
  type AdminPaymentListResult,
  type AdminPaymentSummary,
  type PaymentAttemptStatus,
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
  friendlyAdminPaymentsError,
  getAdminPayment,
  listAdminPayments,
} from "@/lib/admin-payments-api";
import { authClient } from "@/lib/auth-client";

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  INITIATED: "Initiated",
  SUCCESS: "Successful",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "all", label: "All statuses" },
  ...PAYMENT_ATTEMPT_STATUSES.map((status) => ({
    value: status,
    label: PAYMENT_STATUS_LABELS[status] ?? status,
  })),
];

const PAGE_SIZES = [10, 20, 50];

interface AdminPaymentsViewProps {
  apiBaseUrl: string;
}

function statusBadge(status: string): React.JSX.Element {
  const className =
    status === "SUCCESS"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
      : status === "FAILED" || status === "CANCELLED"
        ? "border-destructive/30 bg-destructive/10 text-destructive"
        : "border-amber-500/30 bg-amber-500/10 text-amber-700";
  return <Badge className={className}>{PAYMENT_STATUS_LABELS[status] ?? status}</Badge>;
}

export function PaymentManagement({ apiBaseUrl }: AdminPaymentsViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const role: "admin" | "seller" | "buyer" | null = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;

  const SEARCH_DEBOUNCE_MS = 300;

  const [result, setResult] = useState<AdminPaymentListResult | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<"all" | PaymentAttemptStatus>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminPaymentDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const listRequestId = useRef(0);
  const detailRequestId = useRef(0);
  const searchDebouncedOnMount = useRef(false);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/payments")}`);
      return;
    }

    if (role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, role, router]);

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

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const load = useCallback(async () => {
    const requestId = ++listRequestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await listAdminPayments(apiBaseUrl, {
        search: debouncedSearch.trim() || undefined,
        status: status === "all" ? undefined : status,
        page,
        limit,
      });
      if (requestId !== listRequestId.current) {
        return;
      }
      setResult(data);
    } catch (caught) {
      if (requestId !== listRequestId.current) {
        return;
      }
      setError(friendlyAdminPaymentsError(caught));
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

  async function openDetail(paymentId: string): Promise<void> {
    if (isPending || role !== "admin") {
      return;
    }
    const requestId = ++detailRequestId.current;
    setIsLoadingDetail(true);
    setDetailError(null);
    setSelected(null);
    try {
      const { payment } = await getAdminPayment(apiBaseUrl, paymentId);
      if (requestId !== detailRequestId.current) {
        return;
      }
      setSelected(payment);
    } catch (caught) {
      if (requestId !== detailRequestId.current) {
        return;
      }
      setDetailError(friendlyAdminPaymentsError(caught));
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
    setStatus(value as "all" | PaymentAttemptStatus);
    setPage(1);
  }

  function handleLimitChange(value: number): void {
    setLimit(value);
    setPage(1);
  }

  function payments(): AdminPaymentSummary[] {
    return result?.payments ?? [];
  }

  if (isPending || role !== "admin") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-sm text-muted-foreground">Loading payments...</p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Payments</CardTitle>
        <CardDescription>
          Search payments by transaction id, order id, or buyer email, filter by status, and open
          details to review references and the linked order. Payment confirmation is governed by
          the verified Stripe webhook; this view is read-only.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="admin-payment-search" className="mb-1 block text-sm font-medium">
              Search transaction id, order id, or buyer email
            </label>
            <div className="flex gap-2">
              <input
                id="admin-payment-search"
                type="search"
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    applySearch();
                  }
                }}
                placeholder="e.g. cs_test_123, 507f1f77bcf86cd799439011, or ava@example.com"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <Button type="button" variant="outline" onClick={applySearch}>
                Search
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="admin-payment-status" className="text-sm font-medium">
              Status
            </label>
            <select
              id="admin-payment-status"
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
            <label htmlFor="admin-payment-limit" className="text-sm font-medium">
              Per page
            </label>
            <select
              id="admin-payment-limit"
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
            <p className="text-sm text-muted-foreground">Loading payments...</p>
          </div>
        ) : payments().length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Transaction</th>
                  <th className="px-3 py-2 font-medium">Order</th>
                  <th className="px-3 py-2 font-medium">Buyer</th>
                  <th className="px-3 py-2 font-medium">Gateway</th>
                  <th className="px-3 py-2 font-medium">Amount</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Created</th>
                  <th className="px-3 py-2 font-medium">Paid</th>
                  <th className="px-3 py-2 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {payments().map((payment) => (
                  <tr key={payment.id} className="border-b">
                    <td className="px-3 py-2 font-mono text-xs">{payment.id}</td>
                    <td className="px-3 py-2 font-mono text-xs">{payment.orderId}</td>
                    <td className="px-3 py-2">
                      <div>{payment.buyer.name}</div>
                      <div className="text-xs text-muted-foreground">{payment.buyer.email}</div>
                    </td>
                    <td className="px-3 py-2">{payment.gateway}</td>
                    <td className="px-3 py-2">
                      {payment.amount} {payment.currency}
                    </td>
                    <td className="px-3 py-2">{statusBadge(payment.status)}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {new Date(payment.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void openDetail(payment.id)}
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
            No payments found.
          </p>
        )}

        {result ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Page {result.pagination.page} of {result.pagination.totalPages || 1} ·{" "}
              {result.pagination.total} payment{result.pagination.total === 1 ? "" : "s"}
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
          aria-labelledby="admin-payment-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg border bg-card p-5 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <h2 id="admin-payment-detail-title" className="text-lg font-semibold">
                Payment {selected.id}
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
                <span className="font-medium">Order:</span> {selected.orderId}
              </p>
              <p>
                <span className="font-medium">Buyer:</span> {selected.buyer.name} ({selected.buyer.email})
              </p>
              <p>
                <span className="font-medium">Gateway:</span> {selected.gateway}
              </p>
              <p>
                <span className="font-medium">Status:</span> {selected.status}
              </p>
              <p>
                <span className="font-medium">Amount:</span> {selected.amount} {selected.currency}
              </p>
              <p>
                <span className="font-medium">Created:</span>{" "}
                {new Date(selected.createdAt).toLocaleString()}
              </p>
              <p>
                <span className="font-medium">Paid at:</span>{" "}
                {selected.paidAt ? new Date(selected.paidAt).toLocaleString() : "—"}
              </p>
              <p>
                <span className="font-medium">Updated:</span>{" "}
                {new Date(selected.updatedAt).toLocaleString()}
              </p>
            </div>

            <div className="mt-4 rounded-md border p-3 text-sm">
              <p className="font-medium">References</p>
              <p className="break-all text-xs">
                Checkout session: {selected.checkoutSessionId ?? "—"}
              </p>
              <p className="break-all text-xs">
                Payment intent: {selected.paymentIntentId ?? "—"}
              </p>
              <p className="break-all text-xs">Failure reason: {selected.failureReason ?? "—"}</p>
            </div>

            {selected.order ? (
              <div className="mt-4 rounded-md border p-3 text-sm">
                <p className="font-medium">Linked order</p>
                <p>
                  {selected.order.id} — {selected.order.status}
                </p>
                <p>
                  Total: {selected.order.total} {selected.order.currency}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">No linked order found.</p>
            )}
          </div>
        </div>
      ) : null}

      {isLoadingDetail && !selected ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4"
        >
          <div className="rounded-md border bg-card p-4 text-sm shadow-lg">Loading payment details...</div>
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