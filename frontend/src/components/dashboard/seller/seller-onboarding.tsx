"use client";

import { useState, type FormEvent } from "react";
import { saveSellerShop } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function SellerOnboardingCard({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await saveSellerShop({ name, description, isActive: true });
      onCreated();
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-teal-200 bg-teal-50/40 p-6 space-y-4">
      <div>
        <h2 className="text-lg font-bold">Launch Your Seller Storefront</h2>
        <p className="text-sm text-muted-foreground">
          Complete onboarding to publish products and accept customer orders.
        </p>
      </div>
      {error ? <NotificationBanner variant="error" title="Onboarding failed" message={error} /> : null}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 max-w-lg">
        <FormField id="onboard-name" label="Storefront Name" required>
          <Input id="onboard-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField id="onboard-desc" label="Business Description">
          <Input
            id="onboard-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
        <Button type="submit" isLoading={loading}>
          Create Storefront
        </Button>
      </form>
    </section>
  );
}
