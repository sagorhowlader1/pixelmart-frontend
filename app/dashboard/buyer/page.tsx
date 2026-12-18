import type { Metadata } from "next";

import { BuyerDashboard } from "@/components/dashboard/buyer-dashboard";

export const metadata: Metadata = {
  title: "Buyer Dashboard",
  description: "Your PixelMart buyer dashboard.",
};

export default function BuyerDashboardPage(): React.JSX.Element {
  return <BuyerDashboard />;
}
