// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import AboutPage from "@/app/about/page";
import ContactPage from "@/app/contact/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";

describe("public content pages render", () => {
  it("renders the About page", () => {
    const markup = renderToStaticMarkup(<AboutPage />);
    expect(markup).toContain("About PixelMart");
    expect(markup).toContain("Explore products");
  });

  it("renders the Contact page with the support email", () => {
    const markup = renderToStaticMarkup(<ContactPage />);
    expect(markup).toContain("pixelmart@gmail.com");
    expect(markup).toContain("mailto:pixelmart@gmail.com");
  });

  it("renders the Privacy page", () => {
    const markup = renderToStaticMarkup(<PrivacyPage />);
    expect(markup).toContain("Privacy");
    expect(markup).toContain("pixelmart@gmail.com");
  });

  it("renders the Terms page", () => {
    const markup = renderToStaticMarkup(<TermsPage />);
    expect(markup).toContain("Terms");
    expect(markup).toContain("pixelmart@gmail.com");
  });
});