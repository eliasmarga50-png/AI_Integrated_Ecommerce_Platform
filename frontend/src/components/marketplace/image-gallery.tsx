"use client";

import { useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import type { ProductImage } from "@/types";
import { cn } from "@/lib/utils";

export interface ImageGalleryProps {
  images: ProductImage[];
  productName: string;
  className?: string;
}

export function ImageGallery({ images, productName, className }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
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
      <div className="relative overflow-hidden rounded-xl border border-border bg-surface aspect-square">
        <img
          src={active.url}
          alt={active.altText || productName}
          className={cn(
            "h-full w-full object-cover transition-transform duration-300",
            zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
          )}
          onClick={() => setZoomed((prev) => !prev)}
        />
        <button
          type="button"
          onClick={() => setZoomed((prev) => !prev)}
          aria-label={zoomed ? "Zoom out product image" : "Zoom in product image"}
          className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-black/80"
        >
          {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
          <span>{zoomed ? "Reset" : "Zoom"}</span>
        </button>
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
