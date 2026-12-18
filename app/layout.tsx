import type { Metadata } from "next";

import { ApplicationShell } from "@/components/layout/application-shell";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PixelMart — Premium digital products",
    template: "%s | PixelMart",
  },
  description:
    "PixelMart is a premium marketplace foundation for digital products, creative assets, and independent makers.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html lang="en">
      <body>
        <ApplicationShell>{children}</ApplicationShell>
      </body>
    </html>
  );
}
