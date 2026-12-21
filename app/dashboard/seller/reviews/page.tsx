import type { Metadata } from "next";

import { SellerReviewsView } from "@/components/reviews/seller-reviews";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Customer reviews",
  description: "View reviews for your PixelMart products.",
};

export default function SellerReviewsPage(): React.JSX.Element {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Customer reviews</h1>
      <SellerReviewsView apiBaseUrl={getWebApiBaseUrl()} />
    </div>
  );
}
