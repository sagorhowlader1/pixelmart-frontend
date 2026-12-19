import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SellerDashboardShell } from "@/components/dashboard/seller-dashboard-shell";

export const metadata: Metadata = {
  title: "Seller Dashboard",
  description: "Manage your PixelMart seller products.",
};

export default function SellerDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return <SellerDashboardShell>{children}</SellerDashboardShell>;
}
