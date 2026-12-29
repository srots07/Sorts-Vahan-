"use client";

import React, { useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function EstimateFeedbackPulse({ tool }: { tool: "emi" | "valuation" }) {
  const storageKey = `sv_feedback_${tool}`;
  const alreadySent = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return window.localStorage.getItem(storageKey) === "1";
      } catch {
        return false;
      }
    },
    () => false
  );

  const [choice, setChoice] = useState<"accurate" | "high" | "low" | null>(null);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (alreadySent || submitted) {
    return (
      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium text-center pt-1">
        Thanks for helping us improve!
      </p>
    );
  }

  const sendFeedback = async (rating: "accurate" | "high" | "low", details?: string) => {
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage errors
    }
    setSubmitted(true);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "Estimate Pulse",
          message: details?.trim() ? `${rating}: ${details.trim()}` : `rating:${rating}`,
          context: tool,
        }),
      });
    } catch {
      // non-blocking
    }
  };

  return (
    <div className="pt-2 border-t border-border space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted font-medium">Was this estimate helpful?</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => sendFeedback("accurate")}
            className="rounded-full border border-border px-2.5 py-1 font-semibold hover:border-emerald-500 hover:text-emerald-600 transition"
          >
            Accurate / Helpful
          </button>
          <button
            type="button"
            onClick={() => setChoice("high")}
            className={`rounded-full border px-2.5 py-1 font-semibold transition ${
              choice === "high" ? "border-cobalt bg-cobalt/10 text-cobalt" : "border-border hover:border-cobalt"
            }`}
          >
            Too High
          </button>
          <button
            type="button"
            onClick={() => setChoice("low")}
            className={`rounded-full border px-2.5 py-1 font-semibold transition ${
              choice === "low" ? "border-cobalt bg-cobalt/10 text-cobalt" : "border-border hover:border-cobalt"
            }`}
          >
            Too Low
          </button>
        </div>
      </div>

      {(choice === "high" || choice === "low") && (
        <div className="flex gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What felt off? (optional)"
            className="flex-1 rounded-lg border border-border bg-surface-2 px-2.5 py-1.5 text-xs focus:outline-none focus:border-cobalt"
          />
          <button
            type="button"
            onClick={() => sendFeedback(choice, note)}
            className="rounded-lg bg-cobalt text-white px-3 py-1.5 font-semibold hover:bg-cobalt-hover transition"
          >
            Submit
          </button>
        </div>
      )}
    </div>
  );
}
