"use client";

import { useState } from "react";
import type { ProductImage } from "@/types";
import { ProductImageFallback } from "@/components/marketplace/product-image-fallback";
import { cn } from "@/lib/utils";

export interface ProductImagePreviewProps {
  images: ProductImage[];
  productName: string;
}

export function ProductImagePreview({ images, productName }: ProductImagePreviewProps) {
  const defaultIdx = Math.max(
    0,
    images.findIndex((img) => img.isPrimary)
  );
  const [activeIndex, setActiveIndex] = useState(defaultIdx);
  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="relative h-full w-full">
      <ProductImageFallback
        src={activeImage?.url}
        alt={activeImage?.altText || productName}
        className="transition-transform duration-300 group-hover:scale-105"
      />
      {images.length > 1 ? (
        <div className="absolute right-2 bottom-2 flex gap-1 rounded-full bg-black/50 px-1.5 py-1">
          {images.slice(0, 4).map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              aria-label={`Preview image ${idx + 1} of ${productName}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveIndex(idx);
              }}
              className={cn(
                "h-2 w-2 rounded-full transition-colors",
                idx === activeIndex ? "bg-white" : "bg-white/50 hover:bg-white/80"
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
