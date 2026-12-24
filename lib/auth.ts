import { mongodbAdapter } from "@better-auth/mongo-adapter";
import {
  AUTH_COOKIE_SESSION_MAX_AGE_SECONDS,
  AUTH_JWT_LIFETIME,
  DEFAULT_USER_ROLE,
  getAuthBaseUrl,
  signUpServerSchema,
  withLocalDevelopmentOrigins,
} from "@pixelmart/shared";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

import { getWebEnvironment } from "./env";

let auth: Auth | null = null;
let mongoClient: MongoClient | null = null;

/**
 * Per-endpoint sliding-window limits (window in seconds, max attempts) for
 * sensitive authentication endpoints. Stricter than Better Auth's built-in
 * defaults and scoped per client IP + path so repeated attempts against one
 * account/IP are throttled without affecting unrelated traffic.
 */
const AUTH_RATE_LIMITS: Record<string, { window: number; max: number }> = {
  "/sign-in/email": { window: 15 * 60, max: 5 },
  "/sign-up/email": { window: 15 * 60, max: 3 },
  "/sign-in/social": { window: 15 * 60, max: 10 },
};

export interface CreateAuthOptions {
  /**
   * Whether to enable rate limiting. Defaults to enabled outside the test
   * environment. The focused rate-limit test forces it on with low thresholds.
   */
  rateLimitEnabled?: boolean;
  /** Optional full rate-limit override (used by focused tests). */
  rateLimit?: {
    enabled: boolean;
    window?: number;
    max?: number;
    storage?: "memory" | "database" | "secondary-storage";
    customRules?: Record<string, { window: number; max: number } | false>;
  };
}

export function createAuth(options: CreateAuthOptions = {}) {
  const env = getWebEnvironment();

  if (!env.BETTER_AUTH_SECRET) {
    throw new Error(
      "BETTER_AUTH_SECRET is required. Add it to the root .env file before signing in or registering.",
    );
  }

  const baseUrl = getAuthBaseUrl(env);

  mongoClient ??= new MongoClient(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5_000,
  });

  const googleConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const socialProviders = googleConfigured
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID as string,
          clientSecret: env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : {};

  return betterAuth({
    baseURL: baseUrl,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: withLocalDevelopmentOrigins([baseUrl, ...env.WEB_ORIGIN], env.NODE_ENV),
    database: mongodbAdapter(mongoClient.db(env.MONGODB_DB_NAME), {
      client: mongoClient,
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      requireEmailVerification: false,
      autoSignIn: true,
    },
    socialProviders,
    advanced: {
      // Keep origin/CSRF checks enabled even when NODE_ENV=test so tests exercise
      // the same protection as development and production.
      disableOriginCheck: false,
      // Client-IP detection: use the edge-set x-real-ip only. This header is set by
      // the platform proxy and is not client-controllable, so the rate-limit key
      // cannot be influenced by a spoofable client header. No trusted-proxy CIDR
      // list is required because the single trusted header is used directly.
      ipAddress: {
        ipAddressHeaders: ["x-real-ip"],
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          input: false,
          defaultValue: DEFAULT_USER_ROLE,
        },
        blocked: {
          type: "boolean",
          required: true,
          input: false,
          defaultValue: false,
        },
      },
    },
    session: {
      expiresIn: AUTH_COOKIE_SESSION_MAX_AGE_SECONDS,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: options.rateLimit
      ? {
          enabled: options.rateLimit.enabled,
          window: options.rateLimit.window ?? 10,
          max: options.rateLimit.max ?? 100,
          storage: options.rateLimit.storage ?? "memory",
          customRules: options.rateLimit.customRules,
        }
      : {
          enabled: options.rateLimitEnabled ?? env.NODE_ENV !== "test",
          // General window/max for non-sensitive routes; the sensitive auth
          // endpoints are governed by the stricter customRules below.
          window: 15 * 60,
          max: 100,
          // Persistent, serverless-safe storage via the existing MongoDB adapter
          // in production (no Redis / new adapter). In-memory for dev/test so
          // isolated runs are not coupled to a database.
          storage: env.NODE_ENV === "production" ? "database" : "memory",
          customRules: { ...AUTH_RATE_LIMITS },
        },
    plugins: [
      jwt({
        disableSettingJwtHeader: true,
        jwt: {
          issuer: baseUrl,
          audience: baseUrl,
          expirationTime: AUTH_JWT_LIFETIME,
          // The token carries subject only; Express looks up role/blocked in MongoDB.
          definePayload: () => ({}),
        },
      }),
      nextCookies(),
    ],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") {
          return;
        }

        const parsed = signUpServerSchema.safeParse(ctx.body);
        if (!parsed.success) {
          const message = parsed.error.issues[0]?.message ?? "Check your registration details.";
          throw new APIError("BAD_REQUEST", { message });
        }

        const { name, email, password, image } = parsed.data;

        return {
          context: {
            ...ctx,
            body: {
              name,
              email,
              password,
              ...(image ? { image } : {}),
            },
          },
        };
      }),
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

export function getAuth(): Auth {
  auth ??= createAuth();
  return auth;
}
