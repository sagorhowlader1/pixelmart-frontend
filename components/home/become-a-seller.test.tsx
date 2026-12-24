import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sessionMock = vi.hoisted(() => ({
  current: null as unknown,
  pending: false,
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: sessionMock.current,
      isPending: sessionMock.pending,
    }),
  },
  getApiJwt: vi.fn(async () => "test-jwt"),
}));

import { BecomeASeller } from "./become-a-seller";

function sessionWithRole(role: string): Record<string, unknown> {
  return {
    user: { id: `${role}-1`, name: "Test User", email: `${role}@example.com`, role, image: null },
  };
}

function render(): string {
  return renderToStaticMarkup(<BecomeASeller />);
}

describe("BecomeASeller", () => {
  beforeEach(() => {
    sessionMock.current = null;
    sessionMock.pending = false;
  });

  it("renders the heading, description, and benefits", () => {
    const html = render();

    expect(html).toContain("Turn Your Digital Creations Into Opportunities");
    expect(html).toContain(
      "Have digital products to share? Apply to become a PixelMart seller and bring your creations to a marketplace built for digital products.",
    );
    expect(html).toContain("Apply online and submit your details for review.");
    expect(html).toContain(
      "Manage your products and track sales from your seller dashboard.",
    );
    expect(html).toContain("Reach buyers shopping for digital products.");
  });

  it("links logged-out users to the login flow with a seller/apply callback", () => {
    sessionMock.current = null;
    sessionMock.pending = false;

    const html = render();

    expect(html).toContain('href="/login?callbackUrl=%2Fseller%2Fapply"');
    expect(html).toContain("Apply to Become a Seller");
  });

  it("links authenticated buyers to the seller application form", () => {
    sessionMock.current = sessionWithRole("buyer");
    sessionMock.pending = false;

    const html = render();

    expect(html).toContain('href="/seller/apply"');
    expect(html).toContain("Apply to Become a Seller");
  });

  it("links authenticated sellers to the seller dashboard", () => {
    sessionMock.current = sessionWithRole("seller");
    sessionMock.pending = false;

    const html = render();

    expect(html).toContain('href="/dashboard/seller/products"');
    expect(html).toContain("Open seller dashboard");
    expect(html).not.toContain('href="/seller/apply"');
  });

  it("sends admins to the admin dashboard instead of the seller application form", () => {
    sessionMock.current = sessionWithRole("admin");
    sessionMock.pending = false;

    const html = render();

    expect(html).toContain('href="/dashboard/admin/reviews"');
    expect(html).toContain("Open admin dashboard");
    expect(html).not.toContain('href="/seller/apply"');
  });

  it("shows a loading state and no CTA while the session is pending", () => {
    sessionMock.current = null;
    sessionMock.pending = true;

    const html = render();

    expect(html).toContain("Checking your account...");
    expect(html).toContain('role="status"');
    // No CTA link is rendered while loading (avoids an incorrect destination).
    expect(html).not.toMatch(/<a[\s>]/);
  });

  it("remains accessible with an accessible section label and heading", () => {
    sessionMock.current = sessionWithRole("buyer");
    sessionMock.pending = false;

    const html = render();

    expect(html).toContain('aria-label="Become a Seller on PixelMart"');
    expect(html).toContain("Turn Your Digital Creations Into Opportunities");
    // The CTA is rendered as a real link (Button asChild + Link).
    expect(html).toMatch(/<a[\s>]/);
  });
});