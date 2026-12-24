"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { registrationSchema } from "@pixelmart/shared";

import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { friendlyAuthError } from "@/lib/auth-errors";

interface RegisterFormProps {
  callbackUrl: string;
  googleEnabled: boolean;
}

export function RegisterForm({ callbackUrl, googleEnabled }: RegisterFormProps): React.JSX.Element {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    image: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function updateField(field: keyof typeof form, value: string): void {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);

    const parsed = registrationSchema.safeParse(form);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "");
        if (field && !errors[field]) {
          errors[field] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      const result = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        ...(parsed.data.image ? { image: parsed.data.image } : {}),
      });

      if (result.error) {
        setFormError(friendlyAuthError(result.error.message));
        return;
      }

      router.replace(callbackUrl);
      router.refresh();
    } catch {
      setFormError("We couldn’t create your account right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogle(): Promise<void> {
    setFormError(null);
    setIsLoading(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackUrl,
      });

      if (result.error) {
        setFormError(friendlyAuthError(result.error.message));
      }
    } catch {
      setFormError("Google sign-in is unavailable right now.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="border-border bg-card text-card-foreground shadow-xl">
      <CardHeader className="space-y-2">
        <CardDescription className="text-xs font-semibold uppercase tracking-[0.2em] text-electric">
          Join PixelMart
        </CardDescription>
<CardTitle className="text-2xl text-foreground">Create your account</CardTitle>
            <CardDescription className="text-muted-foreground">
          New accounts start with the Buyer role. Sellers and admins are assigned later.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-foreground">
                Full name
              </label>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                placeholder="Ava Maker"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                disabled={isLoading}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                className="border-input bg-background text-foreground placeholder:text-muted-foreground"
              />
              {fieldErrors.name ? (
                <p id="name-error" role="alert" className="text-xs font-medium text-red-300">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Email address
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                disabled={isLoading}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className="border-input bg-background text-foreground placeholder:text-muted-foreground"
              />
              {fieldErrors.email ? (
                <p id="email-error" role="alert" className="text-xs font-medium text-red-300">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="image" className="text-sm font-medium text-foreground">
              Profile photo URL <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="image"
              name="image"
              type="url"
              inputMode="url"
              placeholder="https://example.com/avatar.png"
              value={form.image}
              onChange={(event) => updateField("image", event.target.value)}
              disabled={isLoading}
              aria-invalid={Boolean(fieldErrors.image)}
              aria-describedby={fieldErrors.image ? "image-error" : undefined}
              className="border-input bg-background text-foreground placeholder:text-muted-foreground"
            />
            {fieldErrors.image ? (
              <p id="image-error" role="alert" className="text-xs font-medium text-red-300">
                {fieldErrors.image}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordInput
              id="password"
              label="Password"
              value={form.password}
              onChange={(value) => updateField("password", value)}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              disabled={isLoading}
              error={fieldErrors.password}
              hint="One uppercase and one lowercase letter required."
            />
            <PasswordInput
              id="confirmPassword"
              label="Confirm password"
              value={form.confirmPassword}
              onChange={(value) => updateField("confirmPassword", value)}
              autoComplete="new-password"
              placeholder="Repeat your password"
              disabled={isLoading}
              error={fieldErrors.confirmPassword}
            />
          </div>

          {formError ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key="form-error"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200"
              >
                {formError}
              </motion.p>
            </AnimatePresence>
          ) : null}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Creating account…" : "Create account"}
          </Button>
        </form>

        {googleEnabled ? (
          <>
            <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
              <span className="h-px flex-1 bg-white/10" />
              or
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground"
              onClick={() => void handleGoogle()}
              disabled={isLoading}
            >
              Continue with Google
            </Button>
          </>
        ) : (
          <p className="rounded-md border border-border bg-muted p-3 text-xs leading-5 text-muted-foreground">
            Google sign-in is not configured here. Use email and password instead.
          </p>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
