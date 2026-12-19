import type { Metadata } from "next";

import { MyProductsView } from "@/components/seller/my-products-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "My Products",
  description: "Manage your PixelMart seller products.",
};

interface SellerProductsPageProps {
  searchParams: Promise<{
    created?: string | string[];
    updated?: string | string[];
  }>;
}

export default async function SellerProductsPage({
  searchParams,
}: SellerProductsPageProps): Promise<React.JSX.Element> {
  const params = await searchParams;
  const notice = params.created ? "created" : params.updated ? "updated" : null;

  return <MyProductsView apiBaseUrl={getWebApiBaseUrl()} notice={notice} />;
}
