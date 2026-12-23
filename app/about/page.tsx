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
  title: "About PixelMart",
  description:
    "Learn what PixelMart is, who it is for, and the marketplace features available today.",
};

const highlights = [
  {
    title: "A curated marketplace",
    description:
      "PixelMart is a place for creators to present digital products and for buyers to discover assets with a clearer, more intentional shopping experience.",
  },
  {
    title: "Built for the foundation first",
    description:
      "This release establishes the visual and technical foundation: browsing published products, managing a cart, checking out, and reviewing orders.",
  },
  {
    title: "Creators and sellers in progress",
    description:
      "Seller applications can be submitted and reviewed today. Full seller storefronts and a broader seller workflow are on the roadmap.",
  },
];

export default function AboutPage(): React.JSX.Element {
  return (
    <div className="relative isolate overflow-hidden bg-background py-16 sm:py-24">
      <div className="grid-backdrop absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="space-y-4 text-foreground">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-electric">
            About PixelMart
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            A sharper home for <span className="text-gradient">digital products.</span>
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            PixelMart is being built as a premium marketplace where creators present their best
            work and buyers discover assets with confidence. This section explains what the
            platform is today and what it is working toward.
          </p>
        </header>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {highlights.map((item) => (
            <Card
              key={item.title}
              className="border-border bg-card text-card-foreground shadow-sm"
            >
              <CardHeader>
                <CardTitle className="text-lg text-foreground">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-6 text-muted-foreground">
                  {item.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-6 border-border bg-card text-card-foreground shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">What you can do today</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-muted-foreground">
            <p>· Browse and search published digital products on the Explore page.</p>
            <p>· Add items to your cart and check out with supported payment methods.</p>
            <p>· Review your orders and their purchase-time pricing.</p>
            <p>· Submit a seller application, which can be reviewed by an administrator.</p>
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/explore">Explore products</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-input bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>

        <p className="mt-8 text-sm leading-6 text-muted-foreground">
          PixelMart is an active project. Some capabilities are still in progress, and this page
          describes the current state rather than future commitments.
        </p>
      </div>
    </div>
  );
}