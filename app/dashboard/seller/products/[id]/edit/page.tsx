import type { Metadata } from "next";

import { EditProductView } from "@/components/seller/edit-product-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Edit Product",
  description: "Edit a product in your PixelMart seller catalogue.",
};

interface EditSellerProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditSellerProductPage({
  params,
}: EditSellerProductPageProps): Promise<React.JSX.Element> {
  const { id } = await params;

  return <EditProductView apiBaseUrl={getWebApiBaseUrl()} productId={id} />;
}
