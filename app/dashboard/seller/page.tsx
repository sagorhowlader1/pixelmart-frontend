import { redirect } from "next/navigation";

export default function SellerDashboardPage(): never {
  redirect("/dashboard/seller/products");
}
