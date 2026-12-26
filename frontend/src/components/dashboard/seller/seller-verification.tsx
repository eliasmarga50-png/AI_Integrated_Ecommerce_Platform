"use client";

import { useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Badge } from "@/components/ui/badge";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function SellerVerificationForm({ isVerified }: { isVerified: boolean }) {
  const [regNumber, setRegNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!regNumber.trim()) return;
    setSubmitted(true);
  };

  return (
    <section aria-labelledby="seller-verify-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="seller-verify-heading" className="flex items-center gap-2 text-base font-semibold">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Business Verification</span>
        </h2>
        <Badge variant={isVerified ? "success" : "accent"}>
          {isVerified ? "Verified" : submitted ? "Pending Admin Review" : "Unverified"}
        </Badge>
      </div>

      {isVerified ? (
        <p className="text-sm text-muted-foreground">
          Your seller account is verified and displays the Verified Seller badge across the marketplace.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {submitted ? (
            <NotificationBanner
              variant="info"
              title="Verification submitted"
              message="An administrator will review your business registration."
            />
          ) : null}
          <FormField id="biz-reg" label="Business Registration Number" required>
            <Input
              id="biz-reg"
              required
              placeholder="ET-TIN / License #"
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
            />
          </FormField>
          <FormField id="biz-tax" label="Tax ID (Optional)">
            <Input id="biz-tax" value={taxId} onChange={(e) => setTaxId(e.target.value)} />
          </FormField>
          <Button type="submit" size="sm">
            Submit for Verification
          </Button>
        </form>
      )}
    </section>
  );
}
