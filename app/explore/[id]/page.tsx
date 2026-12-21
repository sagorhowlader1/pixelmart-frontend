import type { Metadata } from "next";

import { ProductDetailReviewsView } from "@/components/reviews/product-detail-reviews";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Product details",
  description: "View a PixelMart product and verified-purchase reviews.",
};

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <ProductDetailReviewsView apiBaseUrl={getWebApiBaseUrl()} productId={id} />
    </div>
  );
}
