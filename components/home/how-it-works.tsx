import { FeatureCard } from "@/components/shared/feature-card";
import { Reveal, Stagger, StaggerItem } from "@/components/animation/Reveal";
import { SectionHeading } from "@/components/shared/section-heading";

const steps = [
  {
    index: "01",
    title: "Browse Products",
    description: "Explore the available digital products.",
  },
  {
    index: "02",
    title: "Add to Cart",
    description: "Choose products and add them to your cart.",
  },
  {
    index: "03",
    title: "Secure Checkout",
    description:
      "Complete checkout through the existing Stripe-powered payment flow.",
  },
  {
    index: "04",
    title: "Order Confirmation",
    description: "Review your order details after checkout.",
  },
];

export function HowItWorks(): React.JSX.Element {
  return (
    <section
      id="how-it-works"
      aria-label="How It Works"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <Reveal>
        <SectionHeading
          eyebrow="How it works"
          title="How It Works"
          description="From browsing to order confirmation, buying a digital product on PixelMart is simple and transparent."
        />
      </Reveal>
      <Stagger className="mt-10 grid gap-5 sm:grid-cols-2">
        {steps.map((step) => (
          <StaggerItem key={step.index}>
            <FeatureCard {...step} />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}