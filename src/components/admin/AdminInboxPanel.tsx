"use client";

import React, { useEffect, useState } from "react";
import { Mail, Building, Megaphone, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { CONTACT_TOPIC_LABELS, type ContactTopic } from "@/lib/contact";

type Message = {
  id: string;
  topic: ContactTopic;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "CLOSED";
  fromAccount: boolean;
  createdAt: string;
  handledAt: string | null;
};

const TOPIC_ICON: Record<ContactTopic, React.ComponentType<{ className?: string }>> = {
  SUPPORT: Mail,
  DEALER: Building,
  ADVERTISING: Megaphone,
  DATA_CORRECTION: AlertCircle,
  OTHER: Mail,
};

/** Admin → Inbox: messages from the public Contact and Advertise forms. */
export function AdminInboxPanel({ onNotice }: { onNotice: (text: string, ok: boolean) => void }) {
  const [filter, setFilter] = useState<"OPEN" | "CLOSED" | "ALL">("OPEN");
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/inbox")
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) setError(d.error || "Could not load the inbox.");
        else setMessages(d.messages);
      })
      .catch(() => active && setError("Network error — could not load the inbox."));
    return () => {
      active = false;
    };
  }, []);

  const setStatus = async (m: Message, status: Message["status"]) => {
    const res = await fetch("/api/admin/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: m.id, status }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return onNotice(d.error || "Update failed", false);
    setMessages((prev) => prev?.map((x) => (x.id === m.id ? { ...x, status, handledAt: new Date().toISOString() } : x)) ?? null);
    onNotice(status === "CLOSED" ? "Message closed." : "Marked in progress.", true);
  };

  const shown = (messages ?? []).filter((m) => (filter === "ALL" ? true : filter === "OPEN" ? m.status !== "CLOSED" : m.status === "CLOSED"));
  const openCount = (messages ?? []).filter((m) => m.status !== "CLOSED").length;

  return (
    <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-lg">Inbox ({openCount} open)</h2>
        <div className="flex gap-2 font-bold">
          {(["OPEN", "CLOSED", "ALL"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg ${filter === f ? "bg-cobalt text-white" : "bg-surface-2 border border-border"}`}>
              {f === "OPEN" ? "Open" : f === "CLOSED" ? "Closed" : "All"}
            </button>
          ))}
        </div>
      </div>
      <p className="text-muted">Messages from the Contact and Advertise pages. Reply by email, then close the message.</p>
      {error && <p className="text-danger font-bold">{error}</p>}
      {!messages && !error && <p className="text-muted">Loading…</p>}
      {messages && shown.length === 0 && <p className="text-muted">Nothing here.</p>}
      <div className="space-y-3">
        {shown.map((m) => {
          const Icon = TOPIC_ICON[m.topic] ?? Mail;
          return (
            <div key={m.id} className="rounded-xl bg-surface-2 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold flex items-center gap-2">
                  <Icon className="w-4 h-4 text-cobalt" /> {CONTACT_TOPIC_LABELS[m.topic] ?? m.topic}
                  <span className={`px-2 py-0.5 rounded-full text-[10px] ${m.status === "NEW" ? "bg-coral/15 text-coral" : m.status === "IN_PROGRESS" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}`}>
                    {m.status.replace("_", " ")}
                  </span>
                </div>
                <span className="text-muted">{new Date(m.createdAt).toLocaleString()}</span>
              </div>
              <div>
                <strong>{m.name}</strong>
                {m.company ? ` · ${m.company}` : ""} ·{" "}
                {m.email.includes("***") ? m.email : <a href={`mailto:${m.email}`} className="text-cobalt hover:underline">{m.email}</a>}
                {m.phone ? ` · ${m.phone}` : ""}
                {m.fromAccount && <span className="ml-2 text-muted">(signed-in customer)</span>}
              </div>
              <p className="whitespace-pre-wrap text-foreground/90">{m.message}</p>
              <div className="flex gap-4 font-bold">
                {m.status === "NEW" && (
                  <button type="button" onClick={() => setStatus(m, "IN_PROGRESS")} className="inline-flex items-center gap-1 text-warning">
                    <Clock className="w-3.5 h-3.5" /> In progress
                  </button>
                )}
                {m.status !== "CLOSED" ? (
                  <button type="button" onClick={() => setStatus(m, "CLOSED")} className="inline-flex items-center gap-1 text-success">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Close
                  </button>
                ) : (
                  <button type="button" onClick={() => setStatus(m, "NEW")} className="text-muted">Reopen</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
