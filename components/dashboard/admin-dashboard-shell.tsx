"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { DEFAULT_USER_ROLE, isUserRole } from "@pixelmart/shared";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const adminNavigation = [
  { label: "Orders", href: "/admin/orders" },
  { label: "Payments", href: "/admin/payments" },
  { label: "User management", href: "/dashboard/admin/users" },
  { label: "Review Moderation", href: "/dashboard/admin/reviews" },
];

interface AdminDashboardShellProps {
  children: ReactNode;
}

export function AdminDashboardShell({ children }: AdminDashboardShellProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/dashboard/admin/reviews")}`);
      return;
    }

    const role = isUserRole(session.user.role) ? session.user.role : DEFAULT_USER_ROLE;
    if (role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {isPending ? "Checking your session..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  const role = isUserRole(session.user.role) ? session.user.role : DEFAULT_USER_ROLE;
  if (role !== "admin") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <p className="text-center text-sm text-muted-foreground">Redirecting...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <aside className="lg:w-64 lg:flex-shrink-0">
          <nav
            aria-label="Admin dashboard navigation"
            className="rounded-lg border bg-card p-3 shadow-sm"
          >
            <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Admin dashboard
            </p>
            <ul className="flex gap-1 overflow-x-auto lg:flex-col">
              {adminNavigation.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href} className="min-w-max lg:min-w-0">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block rounded-md px-3 py-2 text-sm font-medium transition",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
