"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { Auth } from "./auth";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<Auth>()],
});

export async function getApiJwt(): Promise<string> {
  const response = await fetch("/api/auth/token", { credentials: "include" });

  if (!response.ok) {
    throw new Error("Sign in again to obtain an API token.");
  }

  const payload = (await response.json()) as { token?: string };
  if (!payload.token) {
    throw new Error("The API token response was empty.");
  }

  return payload.token;
}
