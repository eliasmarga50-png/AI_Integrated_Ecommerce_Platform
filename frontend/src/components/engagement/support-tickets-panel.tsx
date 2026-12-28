"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LifeBuoy } from "lucide-react";

import { createSupportTicket, fetchSupportTickets } from "@/lib/api/engagement";
import type { SupportTicketItem } from "@/types";

export function SupportTicketsPanel() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [subject, setSubject] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSupportTickets()
      .then((res) => {
        if (active) setTickets(res.items);
      })
      .catch(() => {
        if (active) setTickets([]);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      await createSupportTicket({
        subject: subject.trim(),
        message: message.trim(),
        orderNumber: orderNumber.trim() || undefined,
      });
      setSubject("");
      setOrderNumber("");
      setMessage("");
      setFeedback("Support ticket submitted.");
      setReloadTick((t) => t + 1);
    } catch {
      setFeedback("Please sign in to submit a support ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Customer Support Tickets"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-center gap-2">
        <LifeBuoy className="h-5 w-5 text-amber-600" />
        <h2 className="text-base font-semibold text-slate-900">
          Support &amp; Dispute Center
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g. Missing item or refund)"
            aria-label="Support ticket subject"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order number (optional)"
            aria-label="Related order number"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your issue..."
          aria-label="Support ticket message"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={!subject.trim() || !message.trim() || submitting}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>

      {feedback ? (
        <p className="text-xs font-medium text-amber-700">{feedback}</p>
      ) : null}

      {tickets.length > 0 ? (
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Your Recent Tickets
          </h3>
          {tickets.map((t) => (
            <div key={t.id} className="rounded-lg border border-slate-200 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">{t.subject}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  {t.status}
                </span>
              </div>
              {t.orderNumber ? (
                <p className="mt-0.5 text-slate-500">Order: {t.orderNumber}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
