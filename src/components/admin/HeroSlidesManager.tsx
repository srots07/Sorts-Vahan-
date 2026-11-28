"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

export type AdminHeroSlide = {
  id: string;
  imageDesktop: string;
  imageMobile: string | null;
  videoUrl: string | null;
  alt: string;
  headline: string | null;
  subheadline: string | null;
  ctaLabel: string | null;
  link: string | null;
  order: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

type Draft = Omit<AdminHeroSlide, "id"> & { id: string | null };

const EMPTY: Draft = {
  id: null,
  imageDesktop: "",
  imageMobile: null,
  videoUrl: null,
  alt: "",
  headline: null,
  subheadline: null,
  ctaLabel: null,
  link: null,
  order: 0,
  active: true,
  startsAt: null,
  endsAt: null,
};

const input = "w-full h-10 px-3 rounded-[12px] bg-surface-2 border border-border text-sm";
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

function liveLabel(s: AdminHeroSlide, now: number) {
  if (!s.active) return { text: "Off", cls: "text-muted" };
  if (s.startsAt && new Date(s.startsAt).getTime() > now) return { text: "Scheduled", cls: "text-warning" };
  if (s.endsAt && new Date(s.endsAt).getTime() <= now) return { text: "Ended", cls: "text-muted" };
  return { text: "Live", cls: "text-success" };
}

async function send(method: "POST" | "PUT" | "DELETE", url: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Request failed");
  return d;
}

function payload(d: Draft) {
  const { id: _id, ...rest } = d;
  void _id;
  return rest;
}

/** Home hero slides: add / edit / reorder / schedule / delete. With no live slide, the brand banner shows. */
export function HeroSlidesManager({ slides, now }: { slides: AdminHeroSlide[]; now: number }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      setDraft(null);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const move = (idx: number, d: -1 | 1) => {
    const a = slides[idx];
    const b = slides[idx + d];
    if (!a || !b) return;
    // Swap positions; normalise to the list index so equal orders still move.
    void run(async () => {
      await send("PUT", `/api/admin/hero-slides/${a.id}`, payload({ ...a, order: idx + d }));
      await send("PUT", `/api/admin/hero-slides/${b.id}`, payload({ ...b, order: idx }));
    }, "Order saved.");
  };

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((p) => (p ? { ...p, [k]: v } : p));
  const text = (k: keyof Draft, label: string, opts: { required?: boolean; placeholder?: string; wide?: boolean } = {}) => (
    <label className={`block text-sm ${opts.wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-xs font-semibold mb-1">
        {label}
        {opts.required && " *"}
      </span>
      <input
        className={input}
        required={opts.required}
        placeholder={opts.placeholder}
        value={(draft?.[k] as string | null) ?? ""}
        onChange={(e) => set(k, (e.target.value || (opts.required ? "" : null)) as never)}
      />
    </label>
  );

  return (
    <section className="rounded-[18px] border border-border bg-surface p-5 space-y-4" aria-labelledby="set-hero">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="set-hero" className="font-display font-bold text-lg">Home hero slides</h3>
          <p className="text-xs text-muted">Full-width banner above the search card. Slides rotate every few seconds; with none live, the Sorts Vahan banner shows.</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setDraft({ ...EMPTY, order: slides.length })}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-cta text-white text-sm font-semibold disabled:opacity-60"
        >
          <Plus className="w-4 h-4" /> Add slide
        </button>
      </div>

      {msg && (
        <p role="status" className={`text-xs font-semibold ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.text}
        </p>
      )}

      {slides.length === 0 ? (
        <p className="text-sm text-muted">No slides yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {slides.map((s, idx) => {
            const live = liveLabel(s, now);
            return (
              <li key={s.id} className="py-3 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of an arbitrary URL */}
                <img src={s.imageDesktop} alt="" className="h-14 w-24 rounded-[10px] object-cover bg-surface-2 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{s.headline || s.alt}</p>
                  <p className="text-xs text-muted truncate">
                    <span className={`font-semibold ${live.cls}`}>{live.text}</span>
                    {s.startsAt && ` · from ${new Date(s.startsAt).toLocaleString("en-IN")}`}
                    {s.endsAt && ` · until ${new Date(s.endsAt).toLocaleString("en-IN")}`}
                    {s.ctaLabel && ` · CTA “${s.ctaLabel}” → ${s.link}`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" disabled={busy || idx === 0} onClick={() => move(idx, -1)} aria-label="Move up" className="h-8 w-8 rounded-full inline-flex items-center justify-center hover:bg-surface-2 disabled:opacity-30">
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button type="button" disabled={busy || idx === slides.length - 1} onClick={() => move(idx, 1)} aria-label="Move down" className="h-8 w-8 rounded-full inline-flex items-center justify-center hover:bg-surface-2 disabled:opacity-30">
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button type="button" disabled={busy} onClick={() => setDraft({ ...s })} className="h-8 px-3 rounded-full border border-border text-xs font-semibold hover:bg-surface-2">
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label="Delete slide"
                    onClick={() => confirm("Delete this slide?") && run(() => send("DELETE", `/api/admin/hero-slides/${s.id}`), "Slide deleted.")}
                    className="h-8 w-8 rounded-full inline-flex items-center justify-center text-danger hover:bg-surface-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {draft && (
        <form
          className="rounded-[14px] border border-border bg-surface-2/40 p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const d = draft;
            void run(
              () => (d.id ? send("PUT", `/api/admin/hero-slides/${d.id}`, payload(d)) : send("POST", "/api/admin/hero-slides", payload(d))),
              d.id ? "Slide saved — live on the site now." : "Slide added.",
            );
          }}
        >
          <h4 className="font-semibold text-sm">{draft.id ? "Edit slide" : "New slide"}</h4>
          <div className="grid sm:grid-cols-2 gap-3">
            {text("imageDesktop", "Image — desktop (≈ 2400×1040)", { required: true, placeholder: "/brand/hero-banner.jpg or https://…" })}
            {text("imageMobile", "Image — mobile (≈ 1080×1080, optional)", { placeholder: "falls back to desktop image" })}
            {text("alt", "Alt text", { required: true, placeholder: "Describe the photo" })}
            {text("videoUrl", "Looping video (MP4/WebM, optional, desktop only)", { placeholder: "https://…/hero.mp4" })}
            {text("headline", "Headline (optional)", { wide: true })}
            {text("subheadline", "Sub-headline (optional)", { wide: true })}
            {text("ctaLabel", "CTA label (optional)", { placeholder: "Explore offers" })}
            {text("link", "CTA link", { placeholder: "/offers" })}
            <label className="block text-sm">
              <span className="block text-xs font-semibold mb-1">Show from (optional)</span>
              <input type="datetime-local" className={input} value={toLocal(draft.startsAt)} onChange={(e) => set("startsAt", fromLocal(e.target.value))} />
            </label>
            <label className="block text-sm">
              <span className="block text-xs font-semibold mb-1">Show until (optional)</span>
              <input type="datetime-local" className={input} value={toLocal(draft.endsAt)} onChange={(e) => set("endsAt", fromLocal(e.target.value))} />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.active} onChange={(e) => set("active", e.target.checked)} /> Active
          </label>
          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy} className="h-10 px-5 rounded-full bg-cta text-white text-sm font-semibold disabled:opacity-60">
              {busy ? "Saving…" : "Save slide"}
            </button>
            <button type="button" onClick={() => setDraft(null)} className="h-10 px-4 rounded-full border border-border text-sm font-semibold">
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
