"use client";

import React, { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { BellRing, Check, Clock, X } from "lucide-react";
import type { OnRoadBreakup } from "@/lib/onroad";
import { formatINR } from "@/lib/utils";
import { useCityPicker } from "@/components/shell/CityPicker";
import { useLocale } from "@/components/shell/LocaleContext";

const LeadModal = dynamic(() => import("@/components/LeadModal").then((m) => m.LeadModal), { ssr: false });

/* ---------------- On-road price breakup sheet ---------------- */

export function BreakupSheet({
  open,
  onClose,
  title,
  breakup,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  breakup: OnRoadBreakup;
}) {
  const titleId = useId();
  const { city, openPicker } = useCityPicker();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;

  const rows: Array<[string, number]> = [
    ["Ex-showroom price", breakup.exShowroom],
    [`RTO (${breakup.rtoPct}%)`, breakup.rto],
    [`Insurance (${breakup.insurancePct}%)`, breakup.insurance],
    ...(breakup.tcs ? ([["TCS (1%)", breakup.tcs]] as Array<[string, number]>) : []),
    ["Other charges", breakup.otherFees],
  ];

  // Portal to <body>: inside a scrolling card rail, "fixed" would be clipped to the rail.
  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full sm:max-w-md rounded-t-[24px] sm:rounded-[14px] bg-surface border border-border p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-display font-bold text-lg">{title}</h2>
            <p className="text-xs text-muted mt-0.5">
              Base variant · on-road in{" "}
              <button
                type="button"
                className="text-accent font-semibold link-dotted"
                onClick={() => {
                  onClose();
                  openPicker();
                }}
              >
                {city.name}
              </button>
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-2" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <dl className="mt-4 divide-y divide-border text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="font-semibold tabular-nums">{formatINR(v, false)}</dd>
            </div>
          ))}
          <div className="flex justify-between pt-3">
            <dt className="font-bold">On-road price</dt>
            <dd className="font-display font-extrabold text-lg tabular-nums">
              {breakup.onRoadTotal !== null ? formatINR(breakup.onRoadTotal, false) : <span className="text-sm text-warning">Not available yet</span>}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">Indicative. Final price depends on variant, accessories and dealer charges.</p>
      </div>
    </div>,
    document.body,
  );
}

const PriceBreakdownSheet = dynamic(() => import("@/components/pricing/PriceBreakdown").then((m) => m.PriceBreakdownSheet), { ssr: false });

/**
 * "View price breakup": opens the location-aware breakdown (engine + API) when the variant is known;
 * falls back to the static breakup otherwise.
 */
export function BreakupButton({
  title,
  breakup,
  variantId = null,
  className = "",
}: {
  title: string;
  breakup: OnRoadBreakup | null;
  variantId?: string | null;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useLocale();
  if (!breakup && !variantId) return <span className={`text-xs text-muted ${className}`}>{t("expectedPrice")}</span>;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`text-xs font-semibold text-accent hover:underline underline-offset-4 ${className}`}>
        {t("viewBreakup")}
      </button>
      {open && variantId ? (
        <PriceBreakdownSheet variantId={variantId} title={title} onClose={() => setOpen(false)} />
      ) : (
        breakup && <BreakupSheet open={open} onClose={() => setOpen(false)} title={title} breakup={breakup} />
      )}
    </>
  );
}

/* ---------------- Lead CTA (opens OTP lead form) ---------------- */

export function LeadCta({
  modelId,
  modelName,
  kind,
  children,
  className = "",
  title,
  variants = [],
  source = "home",
}: {
  modelId: string;
  modelName: string;
  kind: "OFFER" | "ONROAD" | "TEST_DRIVE" | "LOAN";
  children: React.ReactNode;
  className?: string;
  title?: string;
  variants?: Array<{ id: string; name: string }>;
  source?: string;
}) {
  const { city } = useCityPicker();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && (
        <LeadModal
          open
          onClose={() => setOpen(false)}
          kind={kind}
          modelId={modelId}
          modelName={modelName}
          cityId={city.id}
          cityName={city.name}
          variants={variants}
          title={title}
          source={source}
        />
      )}
    </>
  );
}

/* ---------------- Launch alert ---------------- */

export function NotifyButton({ modelId, modelName }: { modelId: string; modelName: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");
  const fieldId = useId();

  if (state === "done")
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success" role="status">
        <Check className="w-4 h-4" aria-hidden="true" /> We&apos;ll notify you
      </span>
    );

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-semibold hover:border-accent hover:text-accent">
        <BellRing className="w-3.5 h-3.5" aria-hidden="true" /> Notify me
      </button>
    );

  return (
    <form
      className="flex gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("saving");
        const res = await fetch("/api/alerts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ modelId, email, channel: "EMAIL" }),
        }).catch(() => null);
        setState(res?.ok ? "done" : "error");
      }}
    >
      <label htmlFor={fieldId} className="sr-only">
        Email for {modelName} launch alert
      </label>
      <input
        id={fieldId}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className="min-w-0 flex-1 h-9 px-3 rounded-full bg-surface-2 border border-border text-xs"
      />
      <button type="submit" disabled={state === "saving"} className="h-9 px-3 rounded-full bg-cta text-white text-xs font-semibold disabled:opacity-50">
        {state === "error" ? "Retry" : "Notify"}
      </button>
    </form>
  );
}

/* ---------------- Countdown ---------------- */

function remaining(target: number) {
  const diff = target - Date.now();
  if (diff <= 0) return "Launched";
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff % 86_400_000) / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`;
}

export function Countdown({ target }: { target: number }) {
  // Server and first client render show the date only; the live value appears after hydration.
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setText(remaining(target));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [target]);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft text-accent px-2.5 py-1 text-xs font-bold tabular-nums min-w-[92px]" aria-live="off">
      <Clock className="w-3 h-3" aria-hidden="true" /> {text ?? "Launching soon"}
    </span>
  );
}
