import type { Metadata } from "next";

import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The rules for using PixelMart.",
};

const sections = [
  {
    title: "Acceptance of terms",
    body: "By accessing or using PixelMart, you agree to these terms. If you do not agree, please do not use the platform.",
  },
  {
    title: "Accounts",
    body: "New accounts start with the Buyer role. Account information must be accurate, and you are responsible for keeping your credentials secure. Administrators may change account roles or block accounts as needed to operate and moderate the platform.",
  },
  {
    title: "Sellers and seller applications",
    body: "Anyone can submit a seller application, which is reviewed by an administrator. Being approved to sell is not automatic and remains subject to platform review. Selling features and seller storefronts are being developed.",
  },
  {
    title: "Products and pricing",
    body: "Product listings, descriptions, and prices are provided by creators and managed through the platform. Order totals are calculated by the platform at checkout so that displayed pricing and fees are consistent.",
  },
  {
    title: "Orders and payments",
    body: "Purchases are processed through a payment provider. Payment is subject to that provider's processing and the platform's order workflow. Order fulfillment and digital delivery depend on the product and payment state recorded by the platform.",
  },
  {
    title: "Reviews and moderation",
    body: "Customers can leave reviews on products. Reviews may be moderated, and administrators can remove content that does not meet platform expectations. Sellers may respond to reviews where that feature is available.",
  },
  {
    title: "Acceptable use",
    body: "You agree not to use PixelMart for unlawful activity, to interfere with the platform's operation, or to misuse accounts, reviews, or marketplace features.",
  },
  {
    title: "Limitation of liability",
    body: "The platform is provided as-is to the extent permitted by law. PixelMart is not responsible for third-party payment providers or for events outside its control, except where required by law.",
  },
  {
    title: "Changes to these terms",
    body: "These terms may be updated as PixelMart evolves. The current version is posted on this page.",
  },
];

export default function TermsPage(): React.JSX.Element {
  return (
    <div className="relative isolate overflow-hidden bg-background py-16 sm:py-24">
      <div className="grid-backdrop absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6">
        <header className="space-y-4 text-foreground">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-electric">
            Legal
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Terms &amp; <span className="text-gradient">Conditions.</span>
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            These terms govern your use of PixelMart. They describe the current marketplace
            model and platform behavior.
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
          For questions about these terms, contact{" "}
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