import type { Metadata } from "next";

import { CategoryManagement } from "@/components/admin/category-management";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Categories",
  description: "Manage PixelMart product categories.",
};

export default function AdminCategoriesPage(): React.JSX.Element {
  return <CategoryManagement apiBaseUrl={getWebApiBaseUrl()} />;
}
