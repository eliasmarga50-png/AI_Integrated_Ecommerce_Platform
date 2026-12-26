"use client";

import { useState, type FormEvent } from "react";
import { saveSellerShop } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import type { ShopSummary } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function SellerProfileAndSettings({
  shop,
  onSaved,
}: {
  shop: ShopSummary & { description: string; isActive: boolean };
  onSaved: () => void;
}) {
  const [name, setName] = useState(shop.name);
  const [description, setDescription] = useState(shop.description);
  const [isActive, setIsActive] = useState(shop.isActive);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setError(null);
    try {
      await saveSellerShop({ name, description, isActive });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="seller-settings-heading" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <h2 id="seller-settings-heading" className="text-base font-semibold">
        Storefront Profile &amp; Settings
      </h2>
      {error ? <NotificationBanner variant="error" title="Error" message={error} /> : null}
      {saved ? <NotificationBanner variant="success" title="Saved" message="Storefront updated." /> : null}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        <FormField id="shop-name" label="Storefront Name" required>
          <Input id="shop-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField id="shop-desc" label="Description">
          <Input id="shop-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </FormField>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          <span>Storefront active and visible to customers</span>
        </label>
        <Button type="submit" size="sm" isLoading={loading}>
          Save Storefront Settings
        </Button>
      </form>
    </section>
  );
}
