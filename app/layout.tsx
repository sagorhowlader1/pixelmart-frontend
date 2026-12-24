import type { Metadata } from "next";

import { AnimationProvider } from "@/components/animation/animation-provider";
import { ApplicationShell } from "@/components/layout/application-shell";
import { ThemeProvider } from "@/lib/theme-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PixelMart — Premium digital products",
    template: "%s | PixelMart",
  },
  description:
    "PixelMart is a premium marketplace foundation for digital products, creative assets, and independent makers.",
};

const themeInitScript = `
(function () {
  try {
    var stored = window.localStorage.getItem("pixelmart-theme");
    var theme = (stored === "light" || stored === "dark") ? stored : "system";
    var dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <AnimationProvider>
            <ApplicationShell>{children}</ApplicationShell>
          </AnimationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
