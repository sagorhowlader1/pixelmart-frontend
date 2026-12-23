import type { ReactNode } from "react";

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}

export function PageHero({ eyebrow, title, children }: PageHeroProps): React.JSX.Element {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-card px-6 py-10 text-foreground ring-1 ring-border sm:px-10 dark:bg-charcoal dark:text-white">
      <div className="absolute inset-0 grid-backdrop opacity-40" aria-hidden="true" />
      <div
        className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-electric/20 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {children ? (
          <div className="mt-3 text-sm leading-7 text-muted-foreground">{children}</div>
        ) : null}
      </div>
    </section>
  );
}