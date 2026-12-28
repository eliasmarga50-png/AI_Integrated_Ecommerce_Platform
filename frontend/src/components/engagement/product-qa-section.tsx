"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MessageSquare } from "lucide-react";

import {
  fetchProductQuestions,
  submitProductQuestion,
} from "@/lib/api/engagement";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { ProductQuestionItem } from "@/types";

export function ProductQaSection({ slug }: { slug: string }) {
  const { dict } = useI18n();
  const [questions, setQuestions] = useState<ProductQuestionItem[]>([]);
  const [questionInput, setQuestionInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchProductQuestions(slug)
      .then((res) => {
        if (active) setQuestions(res.items);
      })
      .catch(() => {
        if (active) setQuestions([]);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function handleAsk(e: FormEvent) {
    e.preventDefault();
    if (!questionInput.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const created = await submitProductQuestion(slug, questionInput.trim());
      setQuestions((prev) => [created, ...prev]);
      setQuestionInput("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Sign in to ask a product question.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Product Questions and Answers"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-amber-600" />
        <h2 className="text-base font-semibold text-slate-900">
          Customer Questions &amp; Answers ({questions.length})
        </h2>
      </div>

      <form onSubmit={handleAsk} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={questionInput}
          onChange={(e) => setQuestionInput(e.target.value)}
          placeholder={dict.askQuestion}
          aria-label={dict.askQuestion}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={!questionInput.trim() || submitting}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? "Sending..." : dict.submitQuestion}
        </button>
      </form>

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}

      {questions.length === 0 ? (
        <p className="text-xs text-slate-500">
          No questions yet. Be the first to ask the seller!
        </p>
      ) : (
        <ul className="space-y-3">
          {questions.map((q) => (
            <li key={q.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
              <p className="font-semibold text-slate-900">
                Q: {q.question}{" "}
                <span className="font-normal text-slate-500">({q.askedBy})</span>
              </p>
              {q.answer ? (
                <p className="mt-1 text-slate-700">
                  <span className="font-semibold text-emerald-700">Seller: </span>
                  {q.answer}
                </p>
              ) : (
                <p className="mt-1 italic text-slate-400">Awaiting seller response</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
