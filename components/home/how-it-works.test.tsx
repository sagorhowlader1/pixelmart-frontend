import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HowItWorks } from "./how-it-works";

function render(): string {
  return renderToStaticMarkup(<HowItWorks />);
}

describe("HowItWorks", () => {
  it("renders the section heading and description", () => {
    const html = render();

    expect(html).toContain("How it works");
    expect(html).toContain("How It Works");
    expect(html).toContain(
      "From browsing to order confirmation, buying a digital product on PixelMart is simple and transparent.",
    );
  });

  it("renders all four steps with their titles and descriptions", () => {
    const html = render();

    expect(html).toContain("Browse Products");
    expect(html).toContain("Explore the available digital products.");

    expect(html).toContain("Add to Cart");
    expect(html).toContain("Choose products and add them to your cart.");

    expect(html).toContain("Secure Checkout");
    expect(html).toContain(
      "Complete checkout through the existing Stripe-powered payment flow.",
    );

    expect(html).toContain("Order Confirmation");
    expect(html).toContain("Review your order details after checkout.");
  });

  it("does not falsely advertise digital downloads as available", () => {
    const html = render();

    // No download/deliver/file-availability claims or links anywhere in the section.
    expect(html.toLowerCase()).not.toContain("download");
    expect(html.toLowerCase()).not.toContain("download now");
    expect(html.toLowerCase()).not.toContain("get instant access");
    expect(html.toLowerCase()).not.toContain("instant download");
    expect(html).not.toContain(".zip");
    // No anchor links (the card markup uses <article>, not <a>); assert no actual links.
    expect(html).not.toMatch(/<a[\s>]/);
  });

  it("remains accessible with an accessible section name and heading", () => {
    const html = render();

    expect(html).toContain('id="how-it-works"');
    expect(html).toContain('aria-label="How It Works"');
    // The visible heading is present as the section's heading content.
    expect(html).toContain(">How It Works</h2>");
  });
});