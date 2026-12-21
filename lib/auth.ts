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

function createAuth() {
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
