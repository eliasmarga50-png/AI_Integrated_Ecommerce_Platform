"use client";

import { useState, type FormEvent } from "react";
import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface CouponPreviewProps {
  appliedCoupon: string | null;
  onApply: (code: string) => Promise<void>;
  error?: string | null;
}

export function CouponPreview({ appliedCoupon, onApply, error }: CouponPreviewProps) {
  const [code, setCode] = useState(appliedCoupon ?? "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onApply(code.trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <form onSubmit={(e) => void handleSubmit(e)} className="flex gap-2">
        <Input
          aria-label="Coupon code"
          placeholder="Coupon code (e.g. WELCOME10)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <Button type="submit" variant="outline" size="md" isLoading={loading}>
          <Tag className="h-4 w-4" aria-hidden="true" />
          <span>Apply</span>
        </Button>
      </form>
      {appliedCoupon ? (
        <p className="text-xs font-medium text-success">
          Coupon <strong>{appliedCoupon}</strong> applied.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
