import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "./site-footer";

const SUPPORT_EMAIL = "pixelmart@gmail.com";
const FACEBOOK_URL = "https://www.facebook.com/sagorhowlader1";
const LINKEDIN_URL = "https://www.linkedin.com/in/sagorhowlader1/";

const PUBLIC_APP_ROOT = new URL("../../app/", import.meta.url);

function routeExists(route: string): boolean {
  const segments = route.replace(/^\//, "").split("/").filter(Boolean);
  let cursor = PUBLIC_APP_ROOT;

  for (const segment of segments) {
    if (segment.startsWith("[") && segment.endsWith("]")) {
      const entries = readdirSync(cursor, { withFileTypes: true });
      const match = entries.find(
        (entry) => entry.isDirectory() && entry.name.startsWith("[") && entry.name.endsWith("]"),
      );
      if (!match) {
        return false;
      }
      cursor = new URL(match.name + "/", cursor);
      continue;
    }
    cursor = new URL(`${segment}/`, cursor);
  }

  return existsSync(new URL("page.tsx", cursor));
}

const INTERNAL_ROUTES = ["/explore", "/about", "/contact", "/seller/apply", "/privacy", "/terms"];

function html(): string {
  return renderToStaticMarkup(<SiteFooter />);
}

function anchorByText(label: string): string {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = html().match(new RegExp(`<a[^>]*>${escaped}</a>`));
  if (!match) {
    throw new Error(`No anchor found for label: ${label}`);
  }
  return match[0];
}

describe("SiteFooter", () => {
  it("renders branding and the project description", () => {
    const markup = html();

    expect(markup).toContain("PixelMart");
    expect(markup).toContain("A premium home for digital products");
  });

  it("renders a dynamic copyright year with appropriate wording", () => {
    const markup = html();
    const year = new Date().getFullYear();

    expect(markup).toContain(`© ${year} PixelMart. All rights reserved.`);
  });

  it("renders quick links with valid internal routes and no placeholders", () => {
    const markup = html();

    for (const route of INTERNAL_ROUTES) {
      expect(markup).toContain(`href="${route}"`);
    }
  });

  it("links to the About, Contact, Privacy, and Terms routes", () => {
    const markup = html();

    expect(markup).toContain('href="/about"');
    expect(markup).toContain('href="/contact"');
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain('href="/terms"');
  });

  it("has page files for every internal route the footer links to", () => {
    for (const route of INTERNAL_ROUTES) {
      expect(routeExists(route)).toBe(true);
    }
  });

  it("shows the confirmed support email as a mailto link", () => {
    const markup = html();

    expect(markup).toContain(`href="mailto:${SUPPORT_EMAIL}"`);
    expect(markup).toContain(SUPPORT_EMAIL);
  });

  it("renders the exact Facebook and LinkedIn URLs with safe external attributes", () => {
    const markup = html();

    expect(markup).toContain(`href="${FACEBOOK_URL}"`);
    expect(markup).toContain(`href="${LINKEDIN_URL}"`);

    const facebookAnchor = anchorByText("Facebook");
    expect(facebookAnchor).toContain(`href="${FACEBOOK_URL}"`);
    expect(facebookAnchor).toContain('target="_blank"');
    expect(facebookAnchor).toContain("rel=\"noopener noreferrer\"");

    const linkedinAnchor = anchorByText("LinkedIn");
    expect(linkedinAnchor).toContain(`href="${LINKEDIN_URL}"`);
    expect(linkedinAnchor).toContain('target="_blank"');
    expect(linkedinAnchor).toContain("rel=\"noopener noreferrer\"");
  });

  it("does not render any placeholder href=\"#\" links", () => {
    expect(html()).not.toContain('href="#"');
  });

  it("does not render Instagram or X/Twitter social links", () => {
    const markup = html();

    expect(markup).not.toMatch(/instagram\.com/i);
    expect(markup).not.toMatch(/(twitter|x)\.com/i);
  });

  it("uses semantic footer, navigation, and list elements", () => {
    const markup = html();

    expect(markup).toContain("<footer");
    expect(markup).toContain('aria-label="Footer quick links"');
    expect(markup).toContain('aria-label="Footer legal links"');
    expect(markup).toContain("<ul");
  });
});