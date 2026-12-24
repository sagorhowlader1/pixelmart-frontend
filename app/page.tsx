import { AiRecommendations } from "@/components/home/ai-recommendations";
import { FeaturedCreators } from "@/components/home/featured-creators";
import { BecomeASeller } from "@/components/home/become-a-seller";
import { HowItWorks } from "@/components/home/how-it-works";
import { TrendingProducts } from "@/components/home/trending-products";
import { FeaturedProducts } from "@/components/home/featured-products";
import { HeroSearch } from "@/components/home/hero-search";
import { RecentReviews } from "@/components/home/recent-reviews";
import { Reveal, Stagger, StaggerItem } from "@/components/animation/Reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FeatureCard } from "@/components/shared/feature-card";
import { SectionHeading } from "@/components/shared/section-heading";
import { getWebApiBaseUrl } from "@/lib/env";

const foundations = [
  {
    index: "01",
    title: "Secure Purchases",
    description:
      "Pay through Stripe-powered checkout with payment processing handled securely.",
  },
  {
    index: "02",
    title: "Instant Downloads — Coming Soon",
    description: "Secure access to purchased digital files is coming soon.",
  },
  {
    index: "03",
    title: "Creator-Friendly Selling Tools",
    description:
      "Manage your digital products and track sales from your seller dashboard.",
  },
  {
    index: "04",
    title: "Transparent Product Information",
    description:
      "Explore clear descriptions, pricing, categories, and seller details before you buy.",
  },
];

export default function HomePage(): React.JSX.Element {
  return (
    <div id="top">
      <section className="relative overflow-hidden bg-background text-foreground dark:bg-charcoal dark:text-white">
        <div className="absolute inset-0 grid-backdrop opacity-40" aria-hidden="true" />
        <div
          className="absolute -left-40 top-24 h-96 w-96 rounded-full bg-electric/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-28">
          <Reveal className="flex flex-col justify-center">
            <Badge className="w-fit border-border bg-muted text-primary">
              Phase 1 foundation
            </Badge>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              A sharper home for <span className="text-gradient">digital products.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              PixelMart is being built as a premium marketplace where creators present their best
              work and buyers discover assets with confidence. This initial release establishes the
              visual and technical foundation.
            </p>
            <div className="mt-8">
              <HeroSearch />
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <a href="#marketplace">Explore the foundation</a>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-input bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground"
                asChild
              >
                <a href="#coming-soon">Sell on PixelMart</a>
              </Button>
            </div>
            <p id="coming-soon" className="mt-4 text-xs text-slate-500">
              Marketplace workflows arrive in a later phase.
            </p>
          </Reveal>

          <Reveal className="relative flex items-center justify-center" delay={0.1}>
            <div id="marketplace" className="w-full max-w-md rotate-1 rounded-2xl border border-border bg-card p-6 text-foreground shadow-xl dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Foundation preview
                  </p>
                  <p className="mt-2 text-xl font-semibold">Built to feel intentional</p>
                </div>
                <span className="h-10 w-10 rounded-xl bg-electric/20 ring-1 ring-electric/40" />
              </div>
              <div className="mt-8 space-y-3">
                <div className="h-28 rounded-xl bg-gradient-to-br from-electric/30 via-sky-400/10 to-transparent" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-20 rounded-xl bg-muted" />
                  <div className="h-20 rounded-xl bg-muted" />
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <span className="h-8 w-8 rounded-full bg-muted-foreground/40" />
                  <div className="space-y-2">
                    <div className="h-2.5 w-24 rounded bg-muted-foreground/40" />
                    <div className="h-2.5 w-16 rounded bg-muted-foreground/30" />
                  </div>
                </div>
</div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-b bg-background py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div>
            <p className="text-3xl font-bold text-foreground">TypeScript</p>
            <p className="mt-1 text-sm text-muted-foreground">Across the monorepo</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">Native driver</p>
            <p className="mt-1 text-sm text-muted-foreground">No ODM in the data layer</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">App Router</p>
            <p className="mt-1 text-sm text-muted-foreground">Modern Next.js foundation</p>
          </div>
        </div>
      </section>

      <FeaturedProducts apiBaseUrl={getWebApiBaseUrl()} />

      <TrendingProducts apiBaseUrl={getWebApiBaseUrl()} />

      <FeaturedCreators apiBaseUrl={getWebApiBaseUrl()} />

      <section id="why" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Why PixelMart"
            title="Why Choose PixelMart?"
            description="A marketplace designed to make digital buying clearer and selling simpler."
          />
        </Reveal>
        <Stagger className="mt-10 grid gap-5 sm:grid-cols-2">
          {foundations.map((item) => (
            <StaggerItem key={item.index}>
              <FeatureCard {...item} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section id="creators" className="bg-background py-20 text-foreground dark:bg-navy dark:text-white">
        <Reveal className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <SectionHeading
            inverted
            eyebrow="For independent makers"
            title="Your work deserves a storefront with standards"
            description="Seller tools, public profiles, and product storytelling are planned as dedicated modules rather than afterthoughts."
          />
          <div className="rounded-2xl border border-border bg-card p-8 text-foreground">
            <p className="text-sm leading-7 text-muted-foreground">
              The current build contains no marketplace data. It establishes the routing shell,
              design tokens, component conventions, API health monitoring, and shared contracts
              needed for the next phase.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                Next.js
              </span>
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                Express
              </span>
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                MongoDB
              </span>
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                Zod
              </span>
            </div>
          </div>
          </Reveal>
      </section>

      <HowItWorks />

      <Reveal>
        <RecentReviews apiBaseUrl={getWebApiBaseUrl()} />
      </Reveal>

      <Reveal>
        <AiRecommendations apiBaseUrl={getWebApiBaseUrl()} />
      </Reveal>

      <BecomeASeller />

      <Reveal className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-gradient-to-br from-electric to-sky-500 px-6 py-12 text-center text-white sm:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
            Next phase
          </p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
            From foundation to full marketplace
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/90">
            Catalog, authentication, seller workflows, reviews, payments, and dashboards will be
            added as focused phases on top of this verified foundation.
          </p>
        </div>
        </Reveal>
      </div>
  );
}
