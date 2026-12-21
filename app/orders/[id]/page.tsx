import type { Metadata } from "next";

import { OrderDetailView } from "@/components/orders/order-detail-view";
import { getWebApiBaseUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Order details",
  description: "Review the items and totals for one of your PixelMart orders.",
};

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment?: string | string[] }>;
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: OrderDetailPageProps): Promise<React.JSX.Element> {
  const { id } = await params;
  const query = await searchParams;
  const paymentHint = Array.isArray(query.payment)
    ? (query.payment[0] ?? null)
    : (query.payment ?? null);

  return <OrderDetailView apiBaseUrl={getWebApiBaseUrl()} orderId={id} paymentHint={paymentHint} />;
}
