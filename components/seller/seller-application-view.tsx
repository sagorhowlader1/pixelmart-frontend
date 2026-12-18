"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  canEditSellerApplication,
  DEFAULT_USER_ROLE,
  isUserRole,
  SELLER_APPLICATION_CATEGORY_LABELS,
  SELLER_APPLICATION_STATUS_LABELS,
  type SellerApplicationView,
} from "@pixelmart/shared";

import { SellerApplicationForm } from "@/components/seller/seller-application-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import {
  friendlyApplicationError,
  getMyApplication,
} from "@/lib/seller-applications-api";

interface SellerApplicationViewProps {
  apiBaseUrl: string;
}

export function SellerApplicationPageView({ apiBaseUrl }: SellerApplicationViewProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [application, setApplication] = useState<SellerApplicationView | null>(null);
  const [isLoadingApplication, setIsLoadingApplication] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const role = session ? (isUserRole(session.user.role) ? session.user.role : DEFAULT_USER_ROLE) : null;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/seller/apply")}`);
      return;
    }

    if (role !== "buyer" && role !== "seller") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, role, router]);

  useEffect(() => {
    if (isPending || (role !== "buyer" && role !== "seller")) {
      return;
    }

    let active = true;
    setIsLoadingApplication(true);

    getMyApplication(apiBaseUrl)
      .then((result) => {
        if (!active) {
          return;
        }

        setApplication(result.application);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setLoadError(friendlyApplicationError(error));
      })
      .finally(() => {
        if (active) {
          setIsLoadingApplication(false);
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, isPending, role]);

  const handleSaved = useCallback((saved: SellerApplicationView, message: string) => {
    setApplication(saved);
    setSuccessMessage(message);
    setLoadError(null);
  }, []);

  if (isPending || (role !== "buyer" && role !== "seller")) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Seller application
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Sell on PixelMart</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Tell us about the store you want to open. An administrator reviews every application.
          </p>
        </div>
        {application ? (
          <Badge className={statusClass(application.status)}>
            {SELLER_APPLICATION_STATUS_LABELS[application.status]}
          </Badge>
        ) : null}
      </div>

      <div className="space-y-6">
        {successMessage ? (
          <p role="status" className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">
            {successMessage}
          </p>
        ) : null}

        {loadError ? (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {loadError}
          </p>
        ) : null}

        {isLoadingApplication ? (
          <div role="status" aria-live="polite" className="space-y-4">
            <div className="h-40 animate-pulse rounded-lg border bg-muted/50" />
            <p className="text-center text-sm text-muted-foreground">Loading your application...</p>
          </div>
        ) : (
          <>
            {application ? (
              <Card>
                <CardHeader className="border-b">
                  <CardTitle className="text-xl">Application status</CardTitle>
                  <CardDescription>
                    Submitted {new Date(application.createdAt).toLocaleString()} · Last updated{" "}
                    {new Date(application.updatedAt).toLocaleString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Store name</dt>
                      <dd className="mt-1 text-sm font-semibold">{application.storeName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Category</dt>
                      <dd className="mt-1 text-sm font-semibold">
                        {SELLER_APPLICATION_CATEGORY_LABELS[application.category]}
                      </dd>
                    </div>
                  </dl>

                  {application.status === "rejected" && application.rejectionReason ? (
                    <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4">
                      <p className="text-sm font-semibold text-amber-800">Reviewer feedback</p>
                      <p className="mt-1 text-sm text-amber-900">{application.rejectionReason}</p>
                      <p className="mt-2 text-xs text-amber-800">
                        You can update the details below and resubmit for another review.
                      </p>
                    </div>
                  ) : null}

                  {application.status === "approved" ? (
                    <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">
                      Your application was approved. Seller tools will be available in the next phase.
                    </p>
                  ) : null}

                  {application.reviewedAt ? (
                    <p className="text-xs text-muted-foreground">
                      Reviewed {new Date(application.reviewedAt).toLocaleString()}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">No application yet</CardTitle>
                  <CardDescription>
                    Submit the form below to request Seller access. Buyers may have one active application.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}

            <SellerApplicationForm
              apiBaseUrl={apiBaseUrl}
              existing={application}
              canEdit={role === "buyer" && (!application || canEditSellerApplication(application.status))}
              onSaved={handleSaved}
            />

            <Button asChild variant="outline">
              <Link href="/dashboard/buyer">Back to Buyer Dashboard</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function statusClass(status: SellerApplicationView["status"]): string {
  if (status === "approved") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700";
  }

  if (status === "rejected") {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700";
  }

  return "border-sky-500/30 bg-sky-500/10 text-sky-700";
}
