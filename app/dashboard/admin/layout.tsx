import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminDashboardShell } from "@/components/dashboard/admin-dashboard-shell";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Manage PixelMart as an administrator.",
};

export default function AdminDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return <AdminDashboardShell>{children}</AdminDashboardShell>;
}
