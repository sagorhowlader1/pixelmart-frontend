export function friendlyAuthError(message?: string | null): string {
  const value = (message ?? "").toLowerCase();

  if (value.includes("already exists") || value.includes("duplicate")) {
    return "An account with that email already exists. Try signing in instead.";
  }

  if (value.includes("password") && value.includes("invalid")) {
    return "That password doesn’t match our records.";
  }

  if (value.includes("password")) {
    return "Check your password and try again.";
  }

  if (value.includes("email") && value.includes("verified")) {
    return "This sign-in method is not available yet. Use email and password.";
  }

  if (value.includes("social") || value.includes("provider")) {
    return "Google sign-in is not configured for this deployment.";
  }

  return "We couldn’t complete that request. Please try again.";
}
