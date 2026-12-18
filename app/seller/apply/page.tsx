import type { Metadata } from "next";

import { SellerApplicationPageView } from "@/components/seller/seller-application-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Seller application",
  description: "Apply to become a PixelMart seller.",
};

export default function SellerApplicationPage(): React.JSX.Element {
  return <SellerApplicationPageView apiBaseUrl={getWebApiBaseUrl()} />;
}
