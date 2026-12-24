"use client";

import { AnimatePresence, motion } from "motion/react";

import { useTheme } from "@/lib/theme-provider";

export function ThemeToggle({ className }: { className?: string }): React.JSX.Element {
  const { theme, isInitialized, toggleTheme } = useTheme();

  // Before mount the provider still holds SSR-safe defaults. Render a neutral
  // placeholder (same button size/position, stable label) so the wrong-theme
  // icon/label never flashes, then show the real control once initialized.
  if (!isInitialized) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle color theme"
        className={
          className ??
          "inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        }
      >
        <span className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      aria-pressed={theme === "dark"}
      whileTap={{ scale: 0.9, transition: { duration: 0.16 } }}
      className={
        className ??
        "inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.svg
          key={theme === "dark" ? "dark" : "light"}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {theme === "dark" ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </>
          ) : (
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          )}
        </motion.svg>
      </AnimatePresence>
    </motion.button>
  );
}