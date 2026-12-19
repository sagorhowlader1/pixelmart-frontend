"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { DEFAULT_USER_ROLE, isUserRole } from "@pixelmart/shared";

import { authClient } from "@/lib/auth-client";

export function DashboardRedirect(): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/dashboard")}`);
      return;
    }

    const role = isUserRole(session.user.role) ? session.user.role : DEFAULT_USER_ROLE;
    if (role === "buyer") {
      router.replace("/dashboard/buyer");
      return;
    }

    if (role === "admin") {
      router.replace("/admin/seller-applications");
      return;
    }

    router.replace("/dashboard/seller/products");
  }, [isPending, session, router]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
      <div className="h-40 animate-pulse rounded-lg border bg-muted/50" />
      <p className="mt-4 text-center text-sm text-muted-foreground">Opening your dashboard...</p>
    </div>
  );
}
