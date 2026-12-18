import type { Metadata } from "next";

import { DashboardRedirect } from "@/components/dashboard/dashboard-redirect";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your PixelMart dashboard.",
};

export default function DashboardPage(): React.JSX.Element {
  return <DashboardRedirect />;
}
