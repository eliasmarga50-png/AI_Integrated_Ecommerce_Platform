"use client";

import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, ShieldCheck } from "lucide-react";

import { fetchAiChatHistory, sendAiChatMessage } from "@/lib/api/ai";
import { AuthContext } from "@/lib/auth/auth-context";
import type { AiChatMessage, AiVerifiedProductCard } from "@/types";

const QUICK_PROMPTS = [
  "Show me electronics under 3000 ETB",
  "Compare laptops and accessories in stock",
  "What are the best wireless earbuds available?",
];

function ProductMiniCard({ product }: { product: AiVerifiedProductCard }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3 transition hover:border-amber-500 hover:shadow-sm"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-slate-500">
            {product.category}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              product.inStock
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {product.inStock ? `${product.stock} in stock` : "Out of stock"}
          </span>
        </div>
        <h4 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900">
          {product.name}
        </h4>
        <p className="mt-0.5 text-xs text-slate-500">Sold by {product.shop}</p>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-sm font-bold text-slate-900">
          ETB {product.price}
        </span>
        <span className="text-xs font-medium text-amber-700">View →</span>
      </div>
    </Link>
  );
}

export function ChatAssistant() {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchAiChatHistory()
      .then((res) => {
        if (cancelled) return;
        if (res.sessionId) setSessionId(res.sessionId);
        if (res.messages.length > 0) setMessages(res.messages);
      })
      .catch(() => {
        // History is optional; start fresh on error.
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleSubmit(promptText?: string) {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;

    const userMsgId = nextIdRef.current++;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: text },
    ]);
    if (!promptText) setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await sendAiChatMessage(text, sessionId);
      if (res.sessionId !== null) setSessionId(res.sessionId);
      const botMsgId = nextIdRef.current++;
      setMessages((prev) => [
        ...prev,
        {
          id: botMsgId,
          role: "assistant",
          content: res.reply,
          products: res.products,
          intent: res.intent,
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reach the AI assistant right now.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="AI Shopping Assistant"
      className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              AI Shopping Assistant
            </h2>
            <p className="text-xs text-slate-500">
              Grounded in live catalog prices, stock, and verified shops
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Catalog-Grounded
        </span>
      </header>

      <div className="flex min-h-[340px] max-h-[520px] flex-col gap-4 overflow-y-auto bg-slate-50/70 p-5">
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center text-center">
            <Sparkles className="h-8 w-8 text-amber-500" />
            <p className="mt-2 max-w-md text-sm text-slate-600">
              Ask about products, set a budget in ETB, or compare items across
              verified sellers.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSubmit(prompt)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-amber-500 hover:text-amber-700"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={msg.id ?? idx}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>

              {msg.products && msg.products.length > 0 ? (
                <div className="mt-3 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {msg.products.map((product) => (
                    <ProductMiniCard key={product.id} product={product} />
                  ))}
                </div>
              ) : null}
            </div>
          ))
        )}

        {loading ? (
          <div className="self-start rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500">
            Checking live marketplace catalog...
          </div>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="border-t border-rose-200 bg-rose-50 px-5 py-2.5 text-xs text-rose-700"
        >
          {error}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit();
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for products, prices under a budget, or comparisons..."
          aria-label="Ask AI shopping assistant"
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </section>
  );
}
