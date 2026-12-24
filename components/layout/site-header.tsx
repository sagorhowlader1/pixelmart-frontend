"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DEFAULT_USER_ROLE, isUserRole } from "@pixelmart/shared";

import { CartLink } from "@/components/layout/cart-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { authClient } from "@/lib/auth-client";

const navigation = [
  { label: "Explore", href: "/explore" },
  { label: "For creators", href: "/#creators" },
  { label: "Why PixelMart", href: "/#why" },
];

interface SiteHeaderProps {
  apiBaseUrl: string;
}

export function SiteHeader({ apiBaseUrl }: SiteHeaderProps): React.JSX.Element {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const role = session
    ? isUserRole(session.user.role)
      ? session.user.role
      : DEFAULT_USER_ROLE
    : null;

  async function handleSignOut(): Promise<void> {
    setIsSigningOut(true);

    try {
      const result = await authClient.signOut();
      if (result.error) {
        return;
      }

      setMenuOpen(false);
      router.replace("/login");
      router.refresh();
    } catch {
      // Keep the current session visible if sign-out fails; the profile page
      // surfaces a friendly error for the explicit sign-out action.
    } finally {
      setIsSigningOut(false);
    }
  }

  const authLinks = (mobile: boolean): React.ReactNode => {
    if (isPending) {
      return (
        <span className={`text-sm text-muted-foreground ${mobile ? "block py-1" : ""}`} role="status">
          Checking session…
        </span>
      );
    }

    if (session) {
      return (
        <>
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className={
              mobile
                ? "text-sm font-medium text-foreground"
                : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
            }
          >
            Dashboard
          </Link>
          {role === "buyer" ? (
            <CartLink
              apiBaseUrl={apiBaseUrl}
              mobile={mobile}
              onNavigate={mobile ? () => setMenuOpen(false) : undefined}
            />
          ) : null}
          {role === "buyer" ? (
            <Link
              href="/orders"
              onClick={() => setMenuOpen(false)}
              className={
                mobile
                  ? "text-sm font-medium text-foreground"
                  : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
              }
            >
              Orders
            </Link>
          ) : null}
          {role === "buyer" ? (
            <Link
              href="/dashboard/buyer/reviews"
              onClick={() => setMenuOpen(false)}
              className={
                mobile
                  ? "text-sm font-medium text-foreground"
                  : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
              }
            >
              Reviews
            </Link>
          ) : null}
          {role === "buyer" ? (
            <Link
              href="/seller/apply"
              onClick={() => setMenuOpen(false)}
              className={
                mobile
                  ? "text-sm font-medium text-foreground"
                  : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
              }
            >
              Sell
            </Link>
          ) : null}
          {role === "admin" ? (
            <>
              <Link
                href="/admin/products"
                onClick={() => setMenuOpen(false)}
                className={
                  mobile
                    ? "text-sm font-medium text-foreground"
                    : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
                }
              >
                Products
              </Link>
              <Link
                href="/admin/categories"
                onClick={() => setMenuOpen(false)}
                className={
                  mobile
                    ? "text-sm font-medium text-foreground"
                    : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
                }
              >
                Categories
              </Link>
              <Link
                href="/admin/seller-applications"
                onClick={() => setMenuOpen(false)}
                className={
                  mobile
                    ? "text-sm font-medium text-foreground"
                    : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
                }
              >
                Applications
              </Link>
              <Link
                href="/dashboard/admin/reviews"
                onClick={() => setMenuOpen(false)}
                className={
                  mobile
                    ? "text-sm font-medium text-foreground"
                    : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
                }
              >
                Reviews
              </Link>
            </>
          ) : null}
          <Link
            href="/profile"
            onClick={() => setMenuOpen(false)}
            className={
              mobile
                ? "text-sm font-medium text-foreground"
                : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
            }
          >
            Profile
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className={
              mobile
                ? "rounded-md bg-electric px-4 py-2 text-left text-sm font-semibold text-white disabled:opacity-60"
                : "rounded-md bg-electric px-4 py-2 text-sm font-semibold text-white transition hover:bg-electric/90 disabled:opacity-60"
            }
          >
            {isSigningOut ? "Logging out…" : "Logout"}
          </button>
        </>
      );
    }

    return (
      <>
        <Link
          href="/login"
          onClick={() => setMenuOpen(false)}
          className={
            mobile
              ? "text-sm font-medium text-foreground"
              : "text-sm font-medium text-muted-foreground transition hover:text-foreground"
          }
        >
          Login
        </Link>
        <Link
          href="/register"
          onClick={() => setMenuOpen(false)}
          className="rounded-md bg-electric px-4 py-2 text-sm font-semibold text-white transition hover:bg-electric/90"
        >
          Register
        </Link>
      </>
    );
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="PixelMart home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-electric text-white shadow-glow">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" aria-hidden="true">
              <path
                fill="currentColor"
                d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v3h3V7H7Zm7 0v3h3V7h-3ZM7 14v3h3v-3H7Zm7 0v3h3v-3h-3Z"
              />
            </svg>
          </span>
          <span className="text-lg font-bold tracking-tight text-foreground">PixelMart</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <ThemeToggle />
          {authLinks(false)}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <motion.button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-input text-foreground"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            whileTap={{ scale: 0.94, transition: { duration: 0.16 } }}
          >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            {menuOpen ? (
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
</svg>
          </motion.button>
        </div>
        </div>

      <AnimatePresence>
        {menuOpen ? (
          <motion.nav
            key="mobile-nav"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-border bg-card px-4 py-4 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-3">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-foreground"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-1 flex flex-col gap-3 border-t border-border pt-4">
                {authLinks(true)}
              </div>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
