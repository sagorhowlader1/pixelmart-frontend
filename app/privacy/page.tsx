import type { Metadata } from "next";

import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PixelMart handles account and order information.",
};

const sections = [
  {
    title: "Information we collect",
    body: "When you create an account or use PixelMart, we store account details such as your name, email address, and an optional profile image. Your account role and whether your account is blocked are managed by the platform. If you sign in with a supported social provider, that provider may supply your name and email. When you place an order, we keep information about the products, pricing, and payment needed to fulfill and record that order.",
  },
  {
    title: "How we use information",
    body: "We use account information to operate your account, manage authentication, and provide access to PixelMart. Order and payment information is used to process purchases, record transaction state, and provide order history. We do not sell personal account information.",
  },
  {
    title: "How information is stored",
    body: "Account data is stored in a MongoDB database. Authentication, sessions, and secure tokens are handled by the platform's authentication provider. Payment processing is handled by a payment provider so that card details are not collected or stored by PixelMart directly.",
  },
  {
    title: "Cookies and sessions",
    body: "PixelMart uses cookies and session tokens to keep you signed in and to protect requests. These are necessary for the service to function while you use it.",
  },
  {
    title: "Third-party services",
    body: "PixelMart relies on third-party services for authentication, database hosting, payments, and hosting. These providers process information as needed to operate the platform.",
  },
  {
    title: "Retention and access",
    body: "We keep information only as long as needed to operate the platform, fulfill orders, meet legal obligations, and resolve disputes. You can contact us to request access to or correction of your account information.",
  },
  {
    title: "Your choices",
    body: "You can use your account, update your profile where available, and contact us with questions or requests about your information. If you believe your data has been handled incorrectly, please reach out.",
  },
  {
    title: "Changes to this policy",
    body: "This policy may be updated as PixelMart changes. The current version is posted on this page.",
  },
];

export default function PrivacyPage(): React.JSX.Element {
  return (
    <div className="relative isolate overflow-hidden bg-background py-16 sm:py-24">
      <div className="grid-backdrop absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6">
        <header className="space-y-4 text-foreground">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-electric">
            Legal
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Privacy <span className="text-gradient">Policy.</span>
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            This policy explains how PixelMart handles account and order information. It is
            based on how the current platform is built.
          </p>
        </header>

        <div className="mt-8 space-y-4">
          {sections.map((section) => (
            <Card
              key={section.title}
              className="border-border bg-card text-card-foreground shadow-sm"
            >
              <CardHeader>
                <CardTitle className="text-lg text-foreground">{section.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted-foreground">{section.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="mt-6 text-sm leading-6 text-muted-foreground">
          For questions about this policy, contact{" "}
          <a
            href="mailto:pixelmart@gmail.com"
            className="font-medium text-electric underline underline-offset-2"
          >
            pixelmart@gmail.com
          </a>
          .
        </p>

        <div className="mt-8">
          <Link
            href="/"
            className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}