import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AiSearchEntryProps {
  href?: string;
  className?: string;
}

export function AiSearchEntry({ href = "/ai/assistant", className }: AiSearchEntryProps) {
  return (
    <Link
      href={href}
      aria-label="Ask AI Shopping Assistant"
      className={cn(
        "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-warning transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
      <span className="hidden sm:inline">Ask AI</span>
    </Link>
  );
}
