"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  canEditSellerApplication,
  DEFAULT_USER_ROLE,
  isUserRole,
  SELLER_APPLICATION_CATEGORY_LABELS,
  SELLER_APPLICATION_STATUS_LABELS,
  SELLER_APPLICATION_STATUSES,
  sellerApplicationRejectSchema,
  type SellerApplicationStatus,
  type SellerApplicationView,
} from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import {
  approveApplication,
  friendlyApplicationError,
  listApplications,
  rejectApplication,
} from "@/lib/seller-applications-api";

interface SellerApplicationManagementProps {
  apiBaseUrl: string;
}

export function SellerApplicationManagement({
  apiBaseUrl,
}: SellerApplicationManagementProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [applications, setApplications] = useState<SellerApplicationView[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<SellerApplicationStatus | "all">("pending");
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const role = session ? (isUserRole(session.user.role) ? session.user.role : DEFAULT_USER_ROLE) : null;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/seller-applications")}`);
      return;
    }

    if (role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, role, router]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const result = await listApplications(
        apiBaseUrl,
        statusFilter === "all" ? undefined : statusFilter,
      );
      setApplications(result.applications);
      setSelectedId((current) => current ?? result.applications[0]?.id ?? null);
    } catch (error) {
      setLoadError(friendlyApplicationError(error));
    } finally {
      setIsLoading(false);
    }
  }, [apiBaseUrl, statusFilter]);

  useEffect(() => {
    if (isPending || role !== "admin") {
      return;
    }

    void load();
  }, [isPending, role, load]);

  const selected = applications.find((application) => application.id === selectedId) ?? null;

  async function handleDecision(decision: "approve" | "rejected"): Promise<void> {
    if (!selected) {
      return;
    }

    setActionError(null);
    setSuccessMessage(null);

    if (decision === "rejected") {
      const parsed = sellerApplicationRejectSchema.safeParse({ reason: rejectReason });
      if (!parsed.success) {
        setActionError(parsed.error.issues[0]?.message ?? "Enter a rejection reason.");
        return;
      }
    }

    setIsActing(true);

    try {
      const result =
        decision === "approve"
          ? await approveApplication(apiBaseUrl, selected.id)
          : await rejectApplication(apiBaseUrl, selected.id, rejectReason);

      setApplications((current) =>
        current.map((application) =>
          application.id === result.application.id ? result.application : application,
        ),
      );
      setSuccessMessage(
        decision === "approve" ? "Application approved. Seller role granted." : "Application rejected.",
      );
      setRejectReason("");
    } catch (error) {
      setActionError(friendlyApplicationError(error));
    } finally {
      setIsActing(false);
    }
  }

  if (isPending || role !== "admin") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          Admin review
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Seller applications</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Review store requests. Approval grants the Seller role and creates the Seller profile.
        </p>
      </div>

      {successMessage ? (
        <p role="status" className="mb-6 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">
          {successMessage}
        </p>
      ) : null}

      {loadError ? (
        <p role="alert" className="mb-6 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {loadError}
        </p>
      ) : null}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter applications by status">
          {(["all", ...SELLER_APPLICATION_STATUSES] as const).map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFilter === status ? "default" : "outline"}
              onClick={() => setStatusFilter(status)}
              disabled={isLoading}
            >
              {status === "all" ? "All" : SELLER_APPLICATION_STATUS_LABELS[status]}
            </Button>
          ))}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => void load()} disabled={isLoading}>
          {isLoading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {isLoading ? (
        <div role="status" aria-live="polite" className="h-64 animate-pulse rounded-lg border bg-muted/50" />
      ) : applications.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">No applications found</CardTitle>
            <CardDescription>There are no applications with the selected status.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-xl">Submitted applications</CardTitle>
              <CardDescription>Select an application to review its details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-6">
              {applications.map((application) => (
                <button
                  key={application.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(application.id);
                    setActionError(null);
                    setSuccessMessage(null);
                    setRejectReason("");
                  }}
                  aria-pressed={selectedId === application.id}
                  className={`w-full rounded-md border p-4 text-left transition hover:bg-accent ${
                    selectedId === application.id ? "border-primary bg-accent/60" : "bg-muted/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{application.storeName}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{application.applicantEmail}</p>
                    </div>
                    <Badge className={statusClass(application.status)}>
                      {SELLER_APPLICATION_STATUS_LABELS[application.status]}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Submitted {new Date(application.createdAt).toLocaleDateString()}
                  </p>
                </button>
              ))}
            </CardContent>
          </Card>

          {selected ? (
            <Card>
              <CardHeader className="border-b">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="text-xl">{selected.storeName}</CardTitle>
                    <CardDescription>
                      Applied by {selected.applicantName} ({selected.applicantEmail})
                    </CardDescription>
                  </div>
                  <Badge className={statusClass(selected.status)}>
                    {SELLER_APPLICATION_STATUS_LABELS[selected.status]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-6">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Category</dt>
                    <dd className="mt-1 text-sm font-semibold">
                      {SELLER_APPLICATION_CATEGORY_LABELS[selected.category]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Contact email</dt>
                    <dd className="mt-1 break-all text-sm font-semibold">{selected.contactEmail}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Contact phone</dt>
                    <dd className="mt-1 text-sm font-semibold">{selected.contactPhone ?? "Not provided"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Store URL</dt>
                    <dd className="mt-1 break-all text-sm font-semibold">{selected.storeUrl ?? "Not provided"}</dd>
                  </div>
                </dl>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Store description
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{selected.storeDescription}</p>
                </div>

                {selected.status === "rejected" && selected.rejectionReason ? (
                  <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900">
                    <span className="font-semibold">Rejection reason: </span>
                    {selected.rejectionReason}
                  </div>
                ) : null}

                {selected.reviewedAt ? (
                  <p className="text-xs text-muted-foreground">
                    Reviewed {new Date(selected.reviewedAt).toLocaleString()}
                  </p>
                ) : null}

                {actionError ? (
                  <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                    {actionError}
                  </p>
                ) : null}

                {selected.status === "pending" ? (
                  <div className="space-y-4 border-t pt-5">
                    <div className="space-y-2">
                      <label htmlFor="rejectReason" className="text-sm font-medium">
                        Rejection reason <span className="text-muted-foreground">(required to reject)</span>
                      </label>
                      <textarea
                        id="rejectReason"
                        rows={3}
                        value={rejectReason}
                        onChange={(event) => setRejectReason(event.target.value)}
                        disabled={isActing}
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                        placeholder="Explain what the applicant should change before resubmitting."
                      />
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Button
                        type="button"
                        onClick={() => void handleDecision("approve")}
                        disabled={isActing || selected.applicantId === session?.user.id}
                      >
                        {isActing ? "Saving..." : "Approve seller"}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => void handleDecision("rejected")}
                        disabled={isActing || selected.applicantId === session?.user.id}
                      >
                        Reject application
                      </Button>
                    </div>
                    {selected.applicantId === session?.user.id ? (
                      <p className="text-xs text-muted-foreground">You cannot review your own application.</p>
                    ) : null}
                  </div>
                ) : (
                  <p className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
                    This application has already been reviewed. Editing is
                    {canEditSellerApplication(selected.status) ? " allowed by the applicant." : " not available."}
                  </p>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}

function statusClass(status: SellerApplicationStatus): string {
  if (status === "approved") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700";
  }

  if (status === "rejected") {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700";
  }

  return "border-sky-500/30 bg-sky-500/10 text-sky-700";
}
