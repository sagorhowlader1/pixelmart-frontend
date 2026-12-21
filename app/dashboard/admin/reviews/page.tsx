import type { Metadata } from "next";

import { AdminReviewsView } from "@/components/reviews/admin-reviews";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Review moderation",
  description: "Moderate PixelMart customer reviews.",
};

export default function AdminReviewsPage(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-6 text-3xl font-bold">Review moderation</h1>
      <AdminReviewsView apiBaseUrl={getWebApiBaseUrl()} />
    </div>
  );
}
