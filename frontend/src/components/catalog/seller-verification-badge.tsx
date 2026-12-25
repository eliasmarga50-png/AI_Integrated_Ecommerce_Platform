import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface SellerVerificationBadgeProps {
  isVerified: boolean;
}

export function SellerVerificationBadge({ isVerified }: SellerVerificationBadgeProps) {
  if (!isVerified) return null;

  return (
    <Badge variant="primary" className="gap-1">
      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
      <span>Verified Seller</span>
    </Badge>
  );
}
