"use client";

import { useState, type FormEvent } from "react";
import { MapPin, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";

export interface SavedAddress {
  id: string;
  label: string;
  city: string;
  street: string;
  phone: string;
}

export function CustomerAddressManager() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([
    {
      id: "addr-1",
      label: "Home",
      city: "Jimma",
      street: "Ginjo Guduru Kebele",
      phone: "+251911000000",
    },
  ]);
  const [label, setLabel] = useState("");
  const [city, setCity] = useState("");
  const [street, setStreet] = useState("");
  const [phone, setPhone] = useState("");

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !city.trim() || !street.trim()) return;
    setAddresses((prev) => [
      ...prev,
      { id: `addr-${Date.now()}`, label: label.trim(), city: city.trim(), street: street.trim(), phone: phone.trim() },
    ]);
    setLabel("");
    setCity("");
    setStreet("");
    setPhone("");
  };

  return (
    <section aria-labelledby="addresses-heading" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <h2 id="addresses-heading" className="flex items-center gap-2 text-base font-semibold">
        <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>Delivery Addresses</span>
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {addresses.map((addr) => (
          <div key={addr.id} className="flex items-start justify-between rounded-lg border border-border p-3 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">{addr.label}</p>
              <p className="text-muted-foreground">{addr.street}, {addr.city}</p>
              {addr.phone ? <p className="text-muted-foreground">{addr.phone}</p> : null}
            </div>
            <button
              type="button"
              aria-label={`Remove ${addr.label} address`}
              onClick={() => setAddresses((prev) => prev.filter((a) => a.id !== addr.id))}
              className="text-muted-foreground hover:text-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-4 border-t border-border pt-4">
        <FormField id="addr-label" label="Label" required>
          <Input id="addr-label" placeholder="Office" value={label} onChange={(e) => setLabel(e.target.value)} />
        </FormField>
        <FormField id="addr-city" label="City" required>
          <Input id="addr-city" placeholder="Jimma" value={city} onChange={(e) => setCity(e.target.value)} />
        </FormField>
        <FormField id="addr-street" label="Street / Kebele" required>
          <Input id="addr-street" placeholder="Street..." value={street} onChange={(e) => setStreet(e.target.value)} />
        </FormField>
        <div className="flex items-end">
          <Button type="submit" size="md" className="w-full">
            Add Address
          </Button>
        </div>
      </form>
    </section>
  );
}
