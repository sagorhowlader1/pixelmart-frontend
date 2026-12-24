import { Suspense } from "react";

import type { Metadata } from "next";

import { CatalogView } from "@/components/catalog/catalog-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Explore products",
  description: "Browse and search published digital products on PixelMart.",
};

export default function ExplorePage(): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      <CatalogView apiBaseUrl={getWebApiBaseUrl()} />
    </Suspense>
  );
}
