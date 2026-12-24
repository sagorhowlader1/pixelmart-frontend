import type { Metadata } from "next";

import { resolveSafeCallbackUrl } from "@pixelmart/shared";

import { Reveal } from "@/components/animation/Reveal";
import { RegisterForm } from "@/components/auth/register-form";
import { getWebAuthBaseUrl, isGoogleAuthConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a PixelMart account as a Buyer.",
};

interface RegisterPageProps {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps): Promise<React.JSX.Element> {
  const params = await searchParams;
  const requested = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;
  const callbackUrl = resolveSafeCallbackUrl(requested, getWebAuthBaseUrl(), "/dashboard");

  return (
    <div className="relative isolate overflow-hidden bg-background py-16 sm:py-24">
      <div className="grid-backdrop absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Reveal className="space-y-5 text-foreground">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Get started
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Join the next wave of <span className="text-gradient">digital makers.</span>
          </h1>
          <p className="max-w-md text-base leading-7 text-muted-foreground">
            Create your account in a minute. Every new PixelMart account starts as a Buyer, with
            seller tools coming in a later phase.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <RegisterForm callbackUrl={callbackUrl} googleEnabled={isGoogleAuthConfigured()} />
        </Reveal>
      </div>
    </div>
  );
}
