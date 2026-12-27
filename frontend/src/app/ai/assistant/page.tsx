import type { Metadata } from "next";

import { ChatAssistant } from "@/components/ai/chat-assistant";
import { RecommendationsStrip } from "@/components/ai/recommendations-strip";
import { VisualSearchPanel } from "@/components/ai/visual-search-panel";

export const metadata: Metadata = {
  title: "AI Shopping Assistant & Visual Search | Marketplace",
  description:
    "Discover products with our catalog-grounded AI assistant, visual image search, and personalized recommendations.",
};

export default function AiAssistantPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          AI Shopping Assistant &amp; Smart Discovery
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ask questions in plain language, upload a photo to find similar items,
          or explore personalized marketplace picks.
        </p>
      </div>

      <ChatAssistant />
      <VisualSearchPanel />
      <RecommendationsStrip title="Grounded Marketplace Recommendations" limit={4} />
    </main>
  );
}
