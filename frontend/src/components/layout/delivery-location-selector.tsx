"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PRESET_CITIES = [
  "Jimma, Oromia",
  "Addis Ababa",
  "Adama",
  "Bahir Dar",
  "Hawassa",
  "Dire Dawa",
] as const;

export interface DeliveryLocationSelectorProps {
  value?: string;
  onChange?: (city: string) => void;
}

export function DeliveryLocationSelector({
  value = "Jimma, Oromia",
  onChange,
}: DeliveryLocationSelectorProps) {
  const [selectedCity, setSelectedCity] = useState(value);
  const [open, setOpen] = useState(false);
  const [customCity, setCustomCity] = useState("");

  const applyLocation = (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;
    setSelectedCity(trimmed);
    onChange?.(trimmed);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Change delivery location, currently ${selectedCity}`}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="flex flex-col leading-tight">
          <span className="text-[11px] text-muted-foreground">Deliver to</span>
          <span className="max-w-[130px] truncate font-semibold text-foreground">
            {selectedCity}
          </span>
        </span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Choose delivery location"
        description="Delivery availability and shipping estimates update based on your city."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {PRESET_CITIES.map((city) => (
              <Button
                key={city}
                variant={selectedCity === city ? "primary" : "outline"}
                size="sm"
                onClick={() => applyLocation(city)}
                className="justify-start"
              >
                {city}
              </Button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyLocation(customCity);
            }}
            className="flex gap-2"
          >
            <Input
              aria-label="Enter custom delivery city"
              placeholder="Enter city or kebele..."
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
            />
            <Button type="submit" size="md">
              Apply
            </Button>
          </form>
        </div>
      </Modal>
    </>
  );
}
