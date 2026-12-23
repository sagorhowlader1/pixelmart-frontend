import type { Metadata } from "next";

import { PaymentManagement } from "@/components/admin/payment-management";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Payment management",
  description: "Search and review PixelMart payment transactions.",
};

export default function AdminPaymentsPage(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-2 text-3xl font-bold">Payment management</h1>
      <p className="mb-6 text-muted-foreground">
        Search payments by transaction id, order id, or buyer email, filter by status, and open
        details to review references and the linked order.
      </p>
      <PaymentManagement apiBaseUrl={getWebApiBaseUrl()} />
    </div>
  );
}