"use client";

import React, { useState } from "react";
import { MessageSquarePlus, X } from "lucide-react";

const CATEGORIES = ["Bug", "Feature Idea", "Price Data Wrong", "General"] as const;

export function FeedbackModalButton() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Feature Idea");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message: message.trim(), email: email.trim() || undefined }),
      });
      if (!res.ok) throw new Error("Failed");
      setStatus("sent");
      setMessage("");
      setEmail("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setStatus("idle");
        }}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 hover:text-white transition-colors"
      >
        <MessageSquarePlus className="w-4 h-4" />
        Send Feedback
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-[14px] border border-border bg-surface p-6 text-foreground shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Send Feedback</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-muted hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {status === "sent" ? (
              <div className="rounded-lg bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                Thanks for helping us improve Sorts Vahan!
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:outline-none focus:border-cobalt"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Message *</label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share a bug, wrong price, or feature idea..."
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:outline-none focus:border-cobalt"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Email <span className="text-muted font-normal">(Only if you want a reply—no spam)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:outline-none focus:border-cobalt"
                  />
                </div>

                {status === "error" && (
                  <p className="text-xs text-rose-500">Could not send feedback right now. Please try again.</p>
                )}

                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="w-full rounded-lg bg-cobalt hover:bg-cobalt-hover text-white font-semibold py-2.5 transition disabled:opacity-60"
                >
                  {status === "sending" ? "Sending..." : "Submit Feedback"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
