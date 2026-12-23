"use client";

import { useState } from "react";
import type { ProductImage } from "@/types";
import { cn } from "@/lib/utils";

export interface ImageGalleryProps {
  images: ProductImage[];
  productName: string;
  className?: string;
}

export function ImageGallery({ images, productName, className }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const active = images[selectedIndex] ?? images[0];

  if (!active) {
    return (
      <div
        className={cn(
          "flex aspect-square items-center justify-center rounded-xl border border-border bg-surface-muted text-sm text-muted-foreground",
          className
        )}
      >
        No product images available
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="overflow-hidden rounded-xl border border-border bg-surface aspect-square">
        <img
          src={active.url}
          alt={active.altText || productName}
          className="h-full w-full object-cover"
        />
      </div>
      {images.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1" role="list" aria-label="Product thumbnails">
          {images.map((img, index) => (
            <button
              key={`${img.url}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`View image ${index + 1} of ${productName}`}
              aria-current={index === selectedIndex ? "true" : undefined}
              className={cn(
                "h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-surface",
                index === selectedIndex ? "border-primary" : "border-border opacity-75 hover:opacity-100"
              )}
            >
              <img
                src={img.url}
                alt={img.altText || `${productName} thumbnail ${index + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
