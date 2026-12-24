"use client";

import { ErrorState } from "@/components/feedback/error-state";

export function HomepageErrorState({
  message = "Unable to reach the marketplace catalog right now.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="marketplace-container py-8">
      <ErrorState
        title="Marketplace temporarily unavailable"
        message={message}
        onRetry={onRetry}
      />
    </div>
  );
}
