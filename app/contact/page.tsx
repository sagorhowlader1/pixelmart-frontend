import type { Metadata } from "next";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the PixelMart support team by email.",
};

const SUPPORT_EMAIL = "pixelmart@gmail.com";

export default function ContactPage(): React.JSX.Element {
  return (
    <div className="relative isolate overflow-hidden bg-background py-16 sm:py-24">
      <div className="grid-backdrop absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-2xl px-4 sm:px-6">
        <header className="space-y-4 text-foreground">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-electric">
            Contact
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Get in <span className="text-gradient">touch.</span>
          </h1>
          <p className="max-w-xl text-base leading-7 text-muted-foreground">
            For questions about your account, an order, or the PixelMart marketplace, reach the
            support team by email.
          </p>
        </header>

        <Card className="mt-8 border-border bg-card text-card-foreground shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">Support email</CardTitle>
            <CardDescription className="text-muted-foreground">
              Send a note and include any relevant order or account details so we can help
              faster.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Email:{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-medium text-electric underline underline-offset-2"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
            <Button asChild>
              <a href={`mailto:${SUPPORT_EMAIL}`}>Email support</a>
            </Button>
          </CardContent>
        </Card>

        <p className="mt-6 text-sm leading-6 text-muted-foreground">
          This contact channel is by email. Phone numbers and office addresses are not provided
          at this time.
        </p>

        <div className="mt-8">
          <Button
            asChild
            variant="outline"
            className="border-input bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}