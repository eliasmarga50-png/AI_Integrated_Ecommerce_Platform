"use client";

import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";

export interface ShippingAddressState {
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
}

export function CheckoutAddressSelector({
  value,
  onChange,
}: {
  value: ShippingAddressState;
  onChange: (next: ShippingAddressState) => void;
}) {
  return (
    <section aria-labelledby="chk-address-heading" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <h2 id="chk-address-heading" className="text-base font-semibold">
        1. Shipping Address
      </h2>

      <FormField id="chk-address" label="Street / Kebele Address" required>
        <Input
          id="chk-address"
          required
          placeholder="Ginjo Guduru Kebele, House #..."
          value={value.shippingAddress}
          onChange={(e) => onChange({ ...value, shippingAddress: e.target.value })}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="chk-city" label="City" required>
          <Input
            id="chk-city"
            required
            placeholder="Jimma"
            value={value.shippingCity}
            onChange={(e) => onChange({ ...value, shippingCity: e.target.value })}
          />
        </FormField>
        <FormField id="chk-phone" label="Phone Number" required>
          <Input
            id="chk-phone"
            type="tel"
            required
            placeholder="+251911000000"
            value={value.shippingPhone}
            onChange={(e) => onChange({ ...value, shippingPhone: e.target.value })}
          />
        </FormField>
      </div>
    </section>
  );
}
