"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole, USER_ROLE_LABELS, type UserRole } from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { friendlyAuthError } from "@/lib/auth-errors";

export function ProfileView(): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
    }
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6" role="status" aria-live="polite">
        <div className="h-64 animate-pulse rounded-lg border bg-muted/50" />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {isPending ? "Checking your session…" : "Redirecting to sign in…"}
        </p>
      </div>
    );
  }

  const user = session.user;
  const role: UserRole = isUserRole(user.role) ? user.role : DEFAULT_USER_ROLE;

  async function handleSignOut(): Promise<void> {
    setSignOutError(null);
    setIsSigningOut(true);

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(friendlyAuthError(result.error.message));
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setSignOutError("We couldn’t sign you out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          Your account
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Profile</h1>
        <p className="text-sm text-muted-foreground">
          This page is available only while you have an active PixelMart session.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {user.image ? (
                // Arbitrary user-supplied photo URL; Next image remote patterns are not configured.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={`${user.name}'s profile photo`}
                  className="h-16 w-16 rounded-full border bg-muted object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary"
                  aria-hidden="true"
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div>
                <CardTitle className="text-xl">{user.name}</CardTitle>
                <CardDescription>{user.email}</CardDescription>
              </div>
            </div>
            <Badge>{USER_ROLE_LABELS[role]}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-6">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-md border bg-muted/30 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Name
              </dt>
              <dd className="mt-1 text-sm font-semibold">{user.name}</dd>
            </div>
            <div className="rounded-md border bg-muted/30 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Email
              </dt>
              <dd className="mt-1 break-all text-sm font-semibold">{user.email}</dd>
            </div>
            <div className="rounded-md border bg-muted/30 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Role
              </dt>
              <dd className="mt-1 text-sm font-semibold">{USER_ROLE_LABELS[role]}</dd>
            </div>
            <div className="rounded-md border bg-muted/30 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Profile photo
              </dt>
              <dd className="mt-1 break-all text-sm font-semibold">
                {user.image ?? "Not provided"}
              </dd>
            </div>
          </dl>

          {signOutError ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {signOutError}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row">
            <Button type="button" onClick={() => void handleSignOut()} disabled={isSigningOut}>
              {isSigningOut ? "Signing out…" : "Sign out"}
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
