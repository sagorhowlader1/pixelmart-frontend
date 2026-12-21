import type { Metadata } from "next";

import { CheckoutView } from "@/components/checkout/checkout-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your PixelMart cart and place an order.",
};

export default function CheckoutPage(): React.JSX.Element {
  return <CheckoutView apiBaseUrl={getWebApiBaseUrl()} />;
}
