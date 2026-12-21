import { toNextJsHandler } from "better-auth/next-js";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("./env", () => ({
  getWebEnvironment: () => ({
    NODE_ENV: "test",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    MONGODB_DB_NAME: "pixelmart_auth_test",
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

import { getAuth } from "./auth";

const BASE_URL = "http://localhost:3000";
const TRUSTED_ORIGIN = "http://127.0.0.1:3000";
const PASSWORD = "StrongPass1";

let handler: ReturnType<typeof toNextJsHandler>;
let emailCounter = 0;

function uniqueEmail(prefix: string): string {
  emailCounter += 1;
  return `${prefix}-${emailCounter}@example.com`;
}

function authRequest(path: string, body: Record<string, unknown>, origin?: string): Request {
  const headers = new Headers({ "content-type": "application/json" });
  if (origin !== undefined) {
    headers.set("origin", origin);
  }

  return new Request(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

async function signUp(
  email: string,
  origin: string | undefined = TRUSTED_ORIGIN,
  extra: Record<string, unknown> = {},
): Promise<{ response: Response; payload: Record<string, unknown> }> {
  const response = await handler.POST(
    authRequest(
      "/api/auth/sign-up/email",
      { name: "Auth Test", email, password: PASSWORD, ...extra },
      origin,
    ),
  );

  return { response, payload: (await response.json()) as Record<string, unknown> };
}

beforeAll(() => {
  handler = toNextJsHandler(getAuth());
});

describe("registration API origin and account rules", () => {
  it.each(["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"])(
    "registers a valid account from loopback origin %s with the Buyer role",
    async (origin) => {
      const email = uniqueEmail("loopback");
      const { response, payload } = await signUp(email, origin);

      expect(response.status).toBe(200);
      const user = payload.user as Record<string, unknown>;
      expect(user.email).toBe(email);
      expect(user.role).toBe("buyer");
      expect(user.blocked).toBe(false);
    },
  );

  it("accepts the alternate localhost:3001 development origin", async () => {
    const email = uniqueEmail("alternate-port");
    const { response, payload } = await signUp(email, "http://localhost:3001");

    expect(response.status).toBe(200);
    expect(payload.user).toMatchObject({ email, role: "buyer", blocked: false });
  });

  it("ignores attempted role and blocked injection during registration", async () => {
    const email = uniqueEmail("injection");
    const { response, payload } = await signUp(email, TRUSTED_ORIGIN, {
      role: "admin",
      blocked: true,
    });

    expect(response.status).toBe(200);
    const user = payload.user as Record<string, unknown>;
    expect(user.role).toBe("buyer");
    expect(user.blocked).toBe(false);
  });

  it("rejects an untrusted origin with 403 INVALID_ORIGIN and creates no account", async () => {
    const email = uniqueEmail("untrusted");
    const rejected = await signUp(email, "http://evil.example");

    expect(rejected.response.status).toBe(403);
    expect(rejected.payload).toMatchObject({
      code: "INVALID_ORIGIN",
      message: "Invalid origin",
    });

    const retry = await signUp(email, TRUSTED_ORIGIN);
    expect(retry.response.status).toBe(200);
  });

  it("rejects a duplicate email with 422", async () => {
    const email = uniqueEmail("duplicate");
    const first = await signUp(email, TRUSTED_ORIGIN);
    expect(first.response.status).toBe(200);

    const second = await signUp(email, TRUSTED_ORIGIN);
    expect(second.response.status).toBe(422);
    expect(second.payload).toMatchObject({
      code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    });
  });

  it("keeps existing email/password login working for trusted origins only", async () => {
    const email = uniqueEmail("login");
    const registered = await signUp(email, TRUSTED_ORIGIN);
    expect(registered.response.status).toBe(200);

    const loginResponse = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email, password: PASSWORD }, TRUSTED_ORIGIN),
    );
    const loginPayload = (await loginResponse.json()) as { user?: Record<string, unknown> };

    expect(loginResponse.status).toBe(200);
    expect(loginPayload.user?.email).toBe(email);
    expect(loginPayload.user?.role).toBe("buyer");

    const untrustedLogin = await handler.POST(
      authRequest("/api/auth/sign-in/email", { email, password: PASSWORD }, "http://evil.example"),
    );
    expect(untrustedLogin.status).toBe(403);
  });

  it("still enforces registration validation", async () => {
    const { response, payload } = await signUp(uniqueEmail("weak"), TRUSTED_ORIGIN, {
      password: "weakpass",
    });

    expect(response.status).toBe(400);
    expect(payload).toEqual({ message: "Include at least one uppercase letter" });
  });
});
