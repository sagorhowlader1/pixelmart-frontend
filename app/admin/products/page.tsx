import type { Metadata } from "next";

import { ProductModeration } from "@/components/admin/product-moderation";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Product moderation",
  description: "Review pending PixelMart product submissions.",
};

export default function AdminProductsPage(): React.JSX.Element {
  return <ProductModeration apiBaseUrl={getWebApiBaseUrl()} />;
}
