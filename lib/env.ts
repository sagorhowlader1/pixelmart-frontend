import { existsSync } from "node:fs";
import path from "node:path";

import { environmentSchema, getAuthBaseUrl, type Environment } from "@pixelmart/shared";
import { config as loadDotenv } from "dotenv";

let environment: Environment | null = null;

function loadEnvironmentFiles(): void {
  const candidates = [
    path.resolve(process.cwd(), "../../.env"),
    path.resolve(process.cwd(), "../../.env.local"),
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), ".env.local"),
  ];

  for (const file of candidates) {
    if (existsSync(file)) {
      // dotenv 18 logs an "injected env" line for every load. Keep the Next.js console clean.
      loadDotenv({ path: file, override: false, quiet: true });
    }
  }
}

export function getWebEnvironment(): Environment {
  if (environment) {
    return environment;
  }

  loadEnvironmentFiles();

  const parsed = environmentSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid web environment configuration: ${details}`);
  }

  environment = parsed.data;
  return environment;
}

export function getWebAuthBaseUrl(): string {
  return getAuthBaseUrl(getWebEnvironment());
}

export function getWebApiBaseUrl(): string {
  return getWebEnvironment().API_BASE_URL.replace(/\/+$/, "");
}

export function isGoogleAuthConfigured(): boolean {
  const env = getWebEnvironment();
  return Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
}
