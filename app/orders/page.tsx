import type { Metadata } from "next";

import { OrdersView } from "@/components/orders/orders-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Your orders",
  description: "Review your PixelMart orders and purchase-time pricing.",
};

export default function OrdersPage(): React.JSX.Element {
  return <OrdersView apiBaseUrl={getWebApiBaseUrl()} />;
}
