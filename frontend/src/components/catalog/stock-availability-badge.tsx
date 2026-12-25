import { Badge } from "@/components/ui/badge";

export interface StockAvailabilityBadgeProps {
  stock: number;
  isAvailable: boolean;
}

export function StockAvailabilityBadge({ stock, isAvailable }: StockAvailabilityBadgeProps) {
  if (!isAvailable || stock <= 0) {
    return <Badge variant="danger">Out of stock</Badge>;
  }
  if (stock <= 5) {
    return <Badge variant="accent">Only {stock} left</Badge>;
  }
  return <Badge variant="success">In stock ({stock})</Badge>;
}
