import type { Metadata } from "next";

import { OrderManagement } from "@/components/admin/order-management";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Order management",
  description: "Search, filter and review PixelMart orders.",
};

export default function AdminOrdersPage(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-2 text-3xl font-bold">Order management</h1>
      <p className="mb-6 text-muted-foreground">
        Search orders by order ID or buyer email, filter by status, and open details to review
        items and payment information.
      </p>
      <OrderManagement apiBaseUrl={getWebApiBaseUrl()} />
    </div>
  );
}