import Link from "next/link";

const quickLinks = [
  { label: "Explore products", href: "/explore" },
  { label: "About PixelMart", href: "/about" },
  { label: "Contact us", href: "/contact" },
  { label: "Seller application", href: "/seller/apply" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
];

const socialLinks = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/sagorhowlader1",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/sagorhowlader1/",
  },
];

const SUPPORT_EMAIL = "pixelmart@gmail.com";

export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="border-t border-border bg-card text-muted-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr] md:gap-8">
          <div className="space-y-4">
            <p className="text-lg font-bold text-foreground">PixelMart</p>
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">
              A premium home for digital products, creative assets, and the makers behind them.
            </p>
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Footer quick links" className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Quick Links
            </p>
            <ul className="flex flex-col gap-2">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm transition hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Footer legal links" className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Legal
            </p>
            <ul className="flex flex-col gap-2">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm transition hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">
              Contact:{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="transition hover:text-foreground"
                aria-label={`Email PixelMart at ${SUPPORT_EMAIL}`}
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </nav>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} PixelMart. All rights reserved.
        </div>
      </div>
    </footer>
  );
}