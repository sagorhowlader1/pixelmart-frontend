import { describe, expect, it, vi } from "vitest";

vi.mock("./env", () => ({
  getWebEnvironment: () => ({
    NODE_ENV: "test",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    MONGODB_DB_NAME: "pixelmart_auth_rate_limit_test",
    API_PORT: 4000,
    API_BASE_URL: "http://127.0.0.1:4000",
    WEB_ORIGIN: ["http://127.0.0.1:3000"],
    BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
    BETTER_AUTH_URL: "http://127.0.0.1:3000",
  }),
}));

vi.mock("mongodb", () => ({
  MongoClient: class {
    db(): Record<string, never> {
      return {};
    }
  },
}));

vi.mock("@better-auth/mongo-adapter", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  const db: Record<string, unknown[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
    jwks: [],
  };

  return {
    mongodbAdapter: () => memoryAdapter(db),
  };
});

import { createAuth } from "./auth";
import { toNextJsHandler } from "better-auth/next-js";

const BASE_URL = "http://localhost:3000";
const TRUSTED_ORIGIN = "http://127.0.0.1:3000";
const PASSWORD = "StrongPass1";

// Low thresholds so the limit is exercised deterministically within one test
// file. Each test uses a unique client IP (x-forwarded-for) so rate-limit
// buckets are isolated per test (the in-memory store is keyed by IP + path).
const handler = toNextJsHandler(
  createAuth({
    rateLimitEnabled: true,
    rateLimit: {
      enabled: true,
      storage: "memory",
      customRules: {
        "/sign-in/email": { window: 60, max: 2 },
        "/sign-up/email": { window: 60, max: 1 },
      },
    },
  }),
);

let counter = 0;
function uniqueEmail(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}-${Date.now()}@example.com`;
}

function authRequest(
  path: string,
  body: Record<string, unknown>,
  clientIp: string,
): Request {
  return new Request(`${BASE_URL}${path}`, {
    method: "POST",
    headers: new Headers({
      "content-type": "application/json",
      origin: TRUSTED_ORIGIN,
      "x-real-ip": clientIp,
    }),
    body: JSON.stringify(body),
  });
}

describe("authentication rate limiting", () => {
  it("allows requests below the limit and rejects with 429 when exceeded (sign-in)", async () => {
    const ip = "203.0.113.10";
    const email = uniqueEmail("rl-signin");

    const first = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email, password: PASSWORD }, ip),
    );
    expect(first.status).toBe(401); // invalid creds, but NOT rate limited

    const second = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email, password: "WrongPass123!" }, ip),
    );
    expect(second.status).toBe(401); // still allowed

    const third = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email, password: "WrongPass123!" }, ip),
    );
    expect(third.status).toBe(429);
    expect(third.headers.get("X-Retry-After")).toBeTruthy();
    const payload = (await third.json()) as { message?: string };
    expect(payload.message).toMatch(/too many requests/i);
  });

  it("applies a different limit to sign-up than to sign-in", async () => {
    const ip = "203.0.113.20";
    // /sign-up/email max = 1: first allowed, second -> 429.
    const first = await handler.POST(
      authRequest(
        "/api/auth/sign-up/email",
        { name: "Rate Limit User", email: uniqueEmail("rl-signup"), password: PASSWORD },
        ip,
      ),
    );
    expect(first.status).toBe(200);

    const second = await handler.POST(
      authRequest(
        "/api/auth/sign-up/email",
        { name: "Rate Limit User 2", email: uniqueEmail("rl-signup2"), password: PASSWORD },
        ip,
      ),
    );
    expect(second.status).toBe(429);
  });

  it("uses separate buckets per endpoint so an exhausted sign-up does not trip sign-in", async () => {
    const ip = "203.0.113.30";
    // Exhaust /sign-up/email (max 1).
    await handler.POST(
      authRequest(
        "/api/auth/sign-up/email",
        { name: "Bucket User", email: uniqueEmail("rl-bucket"), password: PASSWORD },
        ip,
      ),
    );
    const signUpAgain = await handler.POST(
      authRequest(
        "/api/auth/sign-up/email",
        { name: "Bucket User 2", email: uniqueEmail("rl-bucket2"), password: PASSWORD },
        ip,
      ),
    );
    expect(signUpAgain.status).toBe(429);

    // sign-in bucket for this IP is fresh -> not 429 (invalid creds -> 401).
    const signIn = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email: "nobody@example.com", password: "WrongPass123!" }, ip),
    );
    expect(signIn.status).toBe(401);
  });

  it("is configured with rate limiting enabled (a disabled limiter never 429s)", async () => {
    // If rate limiting were disabled, the 3rd sign-in below would be 401, not 429.
    const ip = "203.0.113.40";
    for (let i = 0; i < 3; i += 1) {
      const res = await handler.POST(
        authRequest("/api/auth/sign-in/email", { email: "x@example.com", password: "WrongPass123!" }, ip),
      );
      if (i < 2) expect(res.status).toBe(401);
    }
    const third = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email: "x@example.com", password: "WrongPass123!" }, ip),
    );
    expect(third.status).toBe(429);
  });

  it("configures the default auth instance to trust only x-real-ip for client IP", () => {
    // Default (non-forced) config: rate limiting is off under test, but the
    // client-IP header configuration must still be x-real-ip only.
    const defaultAuth = createAuth();
    const headers =
      (defaultAuth as unknown as { options: { advanced?: { ipAddress?: { ipAddressHeaders?: string[] } } } })
        .options?.advanced?.ipAddress?.ipAddressHeaders;
    expect(headers).toEqual(["x-real-ip"]);
  });
});