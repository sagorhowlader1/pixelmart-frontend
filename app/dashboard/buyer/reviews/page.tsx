import type { Metadata } from "next";

import { BuyerReviewsView } from "@/components/reviews/buyer-reviews";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "My reviews",
  description: "Manage your PixelMart buyer reviews.",
};

export default function BuyerReviewsPage(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-6 text-3xl font-bold">My reviews</h1>
      <BuyerReviewsView apiBaseUrl={getWebApiBaseUrl()} />
    </div>
  );
}
