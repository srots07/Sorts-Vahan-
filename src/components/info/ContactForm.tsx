"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { CONTACT_TOPICS, CONTACT_TOPIC_LABELS, type ContactTopic } from "@/lib/contact";

/** Public contact form → POST /api/contact → Admin → Inbox. */
export function ContactForm({ defaultTopic = "SUPPORT", showCompany = false }: { defaultTopic?: ContactTopic; showCompany?: boolean }) {
  const [form, setForm] = useState({ topic: defaultTopic as ContactTopic, name: "", email: "", phone: "", company: "", message: "", website: "", consent: false });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Could not send your message. Please try again.");
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setError("Network error. Please try again.");
      setState("idle");
    }
  };

  if (state === "sent") {
    return (
      <div className="not-prose rounded-[14px] border border-success/30 bg-success/10 p-5 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-foreground">Thanks, {form.name.split(" ")[0]}! Your message has been sent.</p>
          <p className="text-sm text-muted">Our team will reply to {form.email}, usually within 2 working days.</p>
        </div>
      </div>
    );
  }

  const input = "w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border text-sm";
  return (
    <form onSubmit={submit} className="not-prose rounded-[14px] border border-border bg-surface p-5 space-y-3">
      <label className="block text-xs font-semibold">
        What is it about?
        <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value as ContactTopic })} className={`mt-1 ${input}`}>
          {CONTACT_TOPICS.map((t) => (
            <option key={t} value={t}>{CONTACT_TOPIC_LABELS[t]}</option>
          ))}
        </select>
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block text-xs font-semibold">
          Your name
          <input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`mt-1 ${input}`} autoComplete="name" />
        </label>
        <label className="block text-xs font-semibold">
          Email
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`mt-1 ${input}`} autoComplete="email" />
        </label>
        <label className="block text-xs font-semibold">
          Phone (optional)
          <input inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`mt-1 ${input}`} autoComplete="tel" />
        </label>
        {(showCompany || form.topic === "ADVERTISING" || form.topic === "DEALER") && (
          <label className="block text-xs font-semibold">
            Company / dealership
            <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={`mt-1 ${input}`} autoComplete="organization" />
          </label>
        )}
      </div>
      <label className="block text-xs font-semibold">
        Message
        <textarea required minLength={10} rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="mt-1 w-full p-3 rounded-[10px] bg-surface-2 border border-border text-sm" />
      </label>
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" />
      <label className="flex items-start gap-2 text-xs text-muted">
        <input type="checkbox" required checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5" />
        <span>I agree that Sorts Vahan may contact me about this message, as described in the Privacy Policy.</span>
      </label>
      {error && <p className="text-xs font-semibold text-danger" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-cta text-white text-sm font-bold disabled:opacity-60">
        <Send className="w-4 h-4" /> {state === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
