const footerLinks = [
  { label: "Browse", href: "#" },
  { label: "Become a seller", href: "#" },
  { label: "About", href: "#" },
  { label: "Contact", href: "#" },
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
];

export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="border-t border-white/10 bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-lg font-bold text-white">PixelMart</p>
            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
              A premium home for digital products, creative assets, and the makers behind them.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-3" aria-label="Footer navigation">
            {footerLinks.map((link) => (
              <a key={link.label} href={link.href} className="text-sm transition hover:text-white">
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} PixelMart. Foundation build.
        </div>
      </div>
    </footer>
  );
}
