import { PRODUCT_STATUS_LABELS, type ProductStatus } from "@pixelmart/shared";

import { Badge } from "@/components/ui/badge";

export function productStatusBadgeClass(status: ProductStatus): string {
  switch (status) {
    case "DRAFT":
      return "border-slate-400/30 bg-slate-400/10 text-slate-700";
    case "PENDING_REVIEW":
      return "border-sky-500/30 bg-sky-500/10 text-sky-700";
    case "PUBLISHED":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700";
    case "REJECTED":
      return "border-rose-500/30 bg-rose-500/10 text-rose-700";
    case "ARCHIVED":
      return "border-amber-500/30 bg-amber-500/10 text-amber-800";
  }
}

interface ProductStatusBadgeProps {
  status: ProductStatus;
}

export function ProductStatusBadge({ status }: ProductStatusBadgeProps): React.JSX.Element {
  return <Badge className={productStatusBadgeClass(status)}>{PRODUCT_STATUS_LABELS[status]}</Badge>;
}
