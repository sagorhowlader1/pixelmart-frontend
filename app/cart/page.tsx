import type { Metadata } from "next";

import { CartView } from "@/components/cart/cart-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review and manage the digital products in your PixelMart shopping cart.",
};

export default function CartPage(): React.JSX.Element {
  return <CartView apiBaseUrl={getWebApiBaseUrl()} />;
}
