/**
 * Browser-safe environment configuration.
 *
 * This module intentionally avoids `node:fs`, `node:path`, and `dotenv` so it
 * can be imported by client components ("use client") without breaking the
 * Next.js production build. Only `NEXT_PUBLIC_*` variables are exposed to the
 * browser bundle; no secrets are included here.
 */
export function getWebApiBaseUrl(): string {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!apiBaseUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
  }
  return apiBaseUrl.replace(/\/+$/, "");
}
