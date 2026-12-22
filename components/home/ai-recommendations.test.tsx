import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { PublicProductSummary } from "@pixelmart/shared";

import {
  AiRecommendationsForm,
  AiRecommendationsLoginPrompt,
  AiRecommendationsResults,
  RecommendationCard,
} from "./ai-recommendations";

const PRODUCT_ID = "507f1f77bcf86cd799439011";

const product: PublicProductSummary = {
  id: PRODUCT_ID,
  categoryId: "507f1f77bcf86cd799439014",
  name: "Pro Creator Bundle",
  slug: "pro-creator-bundle",
  shortDescription: "A compact description for creators.",
  thumbnail: {
    url: "https://example.com/thumb.png",
    alt: "Bundle cover",
  },
  regularPrice: 29,
  discountPrice: 19,
  tags: ["templates", "bundle"],
  fileType: "ZIP archive",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const recommendation = {
  product,
  explanation: "Great for modern portfolio projects.",
};

function renderCard(
  overrides: Partial<React.ComponentProps<typeof RecommendationCard>> = {},
): string {
  return renderToStaticMarkup(
    <RecommendationCard product={product} explanation={recommendation.explanation} {...overrides} />,
  );
}

function renderLoginPrompt(): string {
  return renderToStaticMarkup(<AiRecommendationsLoginPrompt />);
}

function renderForm(
  overrides: Partial<React.ComponentProps<typeof AiRecommendationsForm>> = {},
): string {
  return renderToStaticMarkup(
    <AiRecommendationsForm
      query=""
      isLoading={false}
      error={null}
      isAuthenticated={true}
      isBuyer={true}
      onQueryChange={() => undefined}
      onSubmit={() => undefined}
      {...overrides}
    />,
  );
}

function renderResults(
  overrides: Partial<React.ComponentProps<typeof AiRecommendationsResults>> = {},
): string {
  return renderToStaticMarkup(
    <AiRecommendationsResults
      query=""
      recommendations={[recommendation]}
      isLoading={false}
      error={null}
      onRetry={() => undefined}
      {...overrides}
    />,
  );
}

function hasDisabledAttribute(html: string): boolean {
  return /\sdisabled(?:=""|(?=[\s>]))/.test(html);
}

describe("RecommendationCard", () => {
  it("renders product thumbnail, name, description, price, tags, and explanation", () => {
    const html = renderCard();

    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("A compact description for creators.");
    expect(html).toContain('src="https://example.com/thumb.png"');
    expect(html).toContain('alt="Bundle cover"');
    expect(html).toContain("BDT 19.00");
    expect(html).toContain("BDT 29.00");
    expect(html).toContain("#templates");
    expect(html).toContain("#bundle");
    expect(html).toContain("ZIP archive");
    expect(html).toContain("Great for modern portfolio projects.");
    expect(html).toContain('href="/explore/507f1f77bcf86cd799439011"');
  });

  it("shows only regular price when discount is null", () => {
    const html = renderCard({
      product: { ...product, discountPrice: null },
    });

    expect(html).toContain("BDT 29.00");
    expect(html).not.toContain("line-through");
  });

  it("shows view details link", () => {
    const html = renderCard();

    expect(html).toContain("View details");
    expect(html).toContain('href="/explore/507f1f77bcf86cd799439011"');
  });
});

describe("AiRecommendationsLoginPrompt", () => {
  it("renders sign-in prompt for unauthenticated users", () => {
    const html = renderLoginPrompt();

    expect(html).toContain("Sign in to get recommendations");
    expect(html).toContain("AI product recommendations are available to signed-in buyers");
    expect(html).toContain("Sign in");
    expect(html).toContain("/login");
  });
});

describe("AiRecommendationsForm", () => {
  it("renders input, submit button, and labels", () => {
    const html = renderForm();

    expect(html).toContain('id="aiRecommendationQuery"');
    expect(html).toContain("Describe what you&#x27;re looking for");
    expect(html).toContain('placeholder="I need a modern portfolio template for my business..."');
    expect(html).toContain("Find products");
    expect(html).toContain("maxLength=\"500\"");
  });

  it("disables submit button while loading", () => {
    const html = renderForm({ isLoading: true });

    const submitButton = html.match(/<button[^>]*>Finding products…<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(submitButton)).toBe(true);
  });

  it("disables submit button when not authenticated", () => {
    const html = renderForm({ isAuthenticated: false });

    const submitButton = html.match(/<button[^>]*>Find products<\/button>/)?.[0] ?? "";
    expect(hasDisabledAttribute(submitButton)).toBe(true);
  });

  it("shows error message when provided", () => {
    const html = renderForm({ error: "Your session expired. Sign in again to continue." });

    expect(html).toContain("Your session expired. Sign in again to continue.");
    expect(html).toContain('role="alert"');
  });
});

describe("AiRecommendationsResults", () => {
  it("renders loading state", () => {
    const html = renderResults({ isLoading: true, recommendations: [] });

    expect(html).toContain('role="status"');
    expect(html).toContain("Finding matching products…");
  });

  it("renders error state with retry action", () => {
    const html = renderResults({
      error: "The recommendation service is temporarily unavailable.",
      recommendations: [],
    });

    expect(html).toContain("We couldn&#x27;t complete your recommendation request.");
    expect(html).toContain("The recommendation service is temporarily unavailable.");
    expect(html).toContain("Try again");
  });

  it("renders recommendation cards for results", () => {
    const html = renderResults({
      query: "portfolio template",
      recommendations: [recommendation],
    });

    expect(html).toContain('Recommendations for &quot;portfolio template&quot;');
    expect(html).toContain("1 product found");
    expect(html).toContain("Pro Creator Bundle");
    expect(html).toContain("Great for modern portfolio projects.");
  });

  it("renders empty state when no results and query was entered", () => {
    const html = renderResults({
      query: "nonexistent thing",
      recommendations: [],
    });

    expect(html).toContain("No matching products found");
    expect(html).toContain("Try describing what you need differently");
  });

  it("does not render empty state when query is empty", () => {
    const html = renderResults({ query: "", recommendations: [] });

    expect(html).not.toContain("No matching products found");
  });

  it("shows plural product count for multiple results", () => {
    const html = renderResults({
      query: "design",
      recommendations: [recommendation, recommendation],
    });

    expect(html).toContain("2 products found");
  });
});
