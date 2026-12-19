import type { Metadata } from "next";

import { AddProductView } from "@/components/seller/add-product-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Add Product",
  description: "Add a new product to your PixelMart seller catalogue.",
};

export default function AddSellerProductPage(): React.JSX.Element {
  return <AddProductView apiBaseUrl={getWebApiBaseUrl()} />;
}
