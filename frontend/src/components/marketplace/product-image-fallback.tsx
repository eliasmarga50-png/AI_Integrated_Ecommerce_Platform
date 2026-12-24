"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductImageFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

export function ProductImageFallback({
  src,
  alt,
  className,
  loading = "lazy",
}: ProductImageFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-1 bg-surface-muted text-xs text-muted-foreground",
          className
        )}
      >
        <ImageOff className="h-6 w-6 opacity-60" aria-hidden="true" />
        <span>No image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
