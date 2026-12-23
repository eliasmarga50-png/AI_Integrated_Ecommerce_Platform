"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type NotificationVariant = "info" | "success" | "warning" | "error";

export interface NotificationBannerProps {
  title: string;
  message?: string;
  variant?: NotificationVariant;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<NotificationVariant, string> = {
  info: "border-sky-200 bg-sky-50 text-sky-900",
  success: "border-green-200 bg-green-50 text-green-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-900",
};

export function NotificationBanner({
  title,
  message,
  variant = "info",
  onDismiss,
  className,
}: NotificationBannerProps) {
  const Icon = variant === "success" ? CheckCircle2 : variant === "info" ? Info : AlertCircle;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start justify-between gap-3 rounded-lg border p-3.5 text-sm",
        VARIANT_STYLES[variant],
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">{title}</p>
          {message ? <p className="mt-0.5 opacity-90">{message}</p> : null}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded p-1 hover:bg-black/5"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
