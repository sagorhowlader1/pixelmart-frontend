"use client";

import Link from "next/link";

import { DEFAULT_USER_ROLE, isUserRole } from "@pixelmart/shared";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/animation/Reveal";
import { SectionHeading } from "@/components/shared/section-heading";
import { authClient } from "@/lib/auth-client";

const SELLER_APPLY_PATH = "/seller/apply";
const SELLER_DASHBOARD_PATH = "/dashboard/seller/products";
const ADMIN_DASHBOARD_PATH = "/dashboard/admin/reviews";
const LOGIN_CALLBACK = `/login?callbackUrl=${encodeURIComponent(SELLER_APPLY_PATH)}`;

interface SellerCta {
  href: string;
  label: string;
}

function resolveSellerCta(
  session: unknown,
  isPending: boolean,
): { cta: SellerCta | null; isLoading: boolean } {
  if (isPending) {
    return { cta: null, isLoading: true };
  }

  if (!session || typeof session !== "object") {
    return { cta: { href: LOGIN_CALLBACK, label: "Apply to Become a Seller" }, isLoading: false };
  }

  const rawRole = (session as { user?: { role?: unknown } }).user?.role;
  const role = isUserRole(rawRole) ? rawRole : DEFAULT_USER_ROLE;

  if (role === "admin") {
    return { cta: { href: ADMIN_DASHBOARD_PATH, label: "Open admin dashboard" }, isLoading: false };
  }

  if (role === "seller") {
    return { cta: { href: SELLER_DASHBOARD_PATH, label: "Open seller dashboard" }, isLoading: false };
  }

  return { cta: { href: SELLER_APPLY_PATH, label: "Apply to Become a Seller" }, isLoading: false };
}

export function BecomeASeller(): React.JSX.Element {
  const { data: session, isPending } = authClient.useSession();
  const { cta, isLoading } = resolveSellerCta(session, isPending);

  return (
    <section
      aria-label="Become a Seller on PixelMart"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <Reveal>
        <Card className="overflow-hidden">
          <CardContent className="grid gap-8 py-10 sm:grid-cols-[1.2fr_0.8fr] sm:items-center sm:py-12">
            <div>
              <SectionHeading
                eyebrow="For creators"
                title="Turn Your Digital Creations Into Opportunities"
                description="Have digital products to share? Apply to become a PixelMart seller and bring your creations to a marketplace built for digital products."
              />
              <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
                <li>Apply online and submit your details for review.</li>
                <li>Manage your products and track sales from your seller dashboard.</li>
                <li>Reach buyers shopping for digital products.</li>
              </ul>
            </div>
            <div className="flex flex-col items-start gap-3 sm:items-end">
              {isLoading ? (
                <p role="status" className="text-sm font-medium text-muted-foreground">
                  Checking your account...
                </p>
              ) : (
                <Button asChild size="lg">
                  <Link href={cta?.href ?? SELLER_APPLY_PATH}>
                    {cta?.label ?? "Apply to Become a Seller"}
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </Reveal>
    </section>
  );
}