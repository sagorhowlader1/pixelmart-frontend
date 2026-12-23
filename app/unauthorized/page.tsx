import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Unauthorized",
  description: "You do not have access to this page.",
};

export default function UnauthorizedPage(): React.JSX.Element {
  return (
    <div className="relative isolate overflow-hidden bg-background py-20 sm:py-28">
      <div className="grid-backdrop absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-xl px-4 sm:px-6">
        <Card className="border-border bg-card text-card-foreground shadow-xl">
          <CardHeader className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-electric">
              403 · Forbidden
            </p>
            <CardTitle className="text-2xl text-foreground">
              You don’t have access to that page
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Your account is signed in, but its role does not include this area. If you believe
              this is a mistake, contact an administrator.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/profile">Go to profile</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-input bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <Link href="/">Back to home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
