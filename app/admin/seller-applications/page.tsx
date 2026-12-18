import type { Metadata } from "next";

import { SellerApplicationManagement } from "@/components/admin/seller-application-management";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Seller applications",
  description: "Review PixelMart seller applications.",
};

export default function AdminSellerApplicationsPage(): React.JSX.Element {
  return <SellerApplicationManagement apiBaseUrl={getWebApiBaseUrl()} />;
}
