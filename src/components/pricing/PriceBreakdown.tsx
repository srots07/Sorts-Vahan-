"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, ChevronDown, Info, Loader2, MapPin, X } from "lucide-react";
import { useCityPicker } from "@/components/shell/CityPicker";
import { SmartImage } from "@/components/SmartImage";
import type { CalculateResponse } from "@/modules/pricing/server/calculate";

const LeadModal = dynamic(() => import("@/components/LeadModal").then((m) => m.LeadModal), { ssr: false });

const rupees = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.round(paise / 100));

const MISSING_TEXT: Record<string, string> = {
  ROAD_TAX: "Road tax",
  REGISTRATION: "Registration charges",
  INSURANCE: "Insurance",
};

const ADDONS: Array<{ id: "ZERO_DEP" | "ENGINE_PROTECT" | "RSA" | "PA_COVER"; label: string }> = [
  { id: "ZERO_DEP", label: "Zero depreciation" },
  { id: "ENGINE_PROTECT", label: "Engine protection" },
  { id: "RSA", label: "Roadside assistance" },
  { id: "PA_COVER", label: "Personal accident cover" },
];

/** Smooth count-up between totals (instant under reduced motion). */
function useCountUp(target: number | null) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (target === null) {
      from.current = null;
      const id = requestAnimationFrame(() => setShown(null));
      return () => cancelAnimationFrame(id);
    }
    const start = from.current ?? target;
    from.current = target;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || start === target) {
      const id = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 600);
      setShown(Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}

function LineTip({ line }: { line: CalculateResponse["lines"][number] }) {
  const id = useId();
  const parts = [
    line.rate !== null && line.rate !== undefined ? `Rate: ${+(line.rate * 100).toFixed(3)}%` : null,
    line.base_paise ? `On: ${rupees(line.base_paise)}` : null,
    line.source_title ? `Source: ${line.source_title}` : null,
    line.effective_from ? `Last updated: ${new Date(line.effective_from).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : null,
  ].filter(Boolean);
  if (!parts.length) return null;
  return (
    <span className="relative group inline-flex">
      <button type="button" aria-describedby={id} aria-label={`About ${line.label}`} className="text-muted hover:text-foreground">
        <Info className="w-3.5 h-3.5" />
      </button>
      <span id={id} role="tooltip" className="pointer-events-none absolute left-0 bottom-6 z-20 w-64 rounded-[12px] bg-surface border border-border p-3 text-[11px] text-muted shadow-xl opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition">
        {parts.map((p) => (
          <span key={p} className="block">
            {p}
          </span>
        ))}
        {line.source_url && <span className="block mt-1 text-accent break-all">{line.source_url}</span>}
      </span>
    </span>
  );
}

export function PriceBreakdown({
  variantId: initialVariantId,
  compact = false,
  onVariantChange,
}: {
  variantId: string;
  compact?: boolean;
  onVariantChange?: (variantId: string) => void;
}) {
  const { city, registration, openPicker } = useCityPicker();
  const [internalVariantId, setInternalVariantId] = useState(initialVariantId);
  const variantId = onVariantChange ? initialVariantId : internalVariantId;
  const selectVariant = (next: string) => {
    if (onVariantChange) onVariantChange(next);
    else setInternalVariantId(next);
  };
  const [colourId, setColourId] = useState<string>("");
  const [buyerType, setBuyerType] = useState<"INDIVIDUAL" | "COMPANY">("INDIVIDUAL");
  const [regType, setRegType] = useState<"STATE" | "BH">("STATE");
  const [insType, setInsType] = useState<"COMPREHENSIVE" | "THIRD_PARTY">("COMPREHENSIVE");
  const [addons, setAddons] = useState<Array<(typeof ADDONS)[number]["id"]>>([]);
  const [accessories, setAccessories] = useState<string[]>([]);
  const [flags, setFlags] = useState<{ exchange?: boolean; scrappage?: boolean }>({});
  const [financed, setFinanced] = useState(false);
  const [data, setData] = useState<CalculateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [lead, setLead] = useState(false);
  const router = useRouter();
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  /** Saves this exact quote to the signed-in customer's account (Account → Price calculations). */
  const saveToAccount = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch("/api/v1/pricing/on-road/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle_variant_id: variantId,
          ...(colourId ? { colour_id: colourId } : {}),
          registration_location: {
            state_code: registration.stateCode,
            ...(city.id ? { city_id: city.id } : {}),
            ...(registration.pin ? { pin: registration.pin } : {}),
            ...(registration.rto ? { rto_code: registration.rto.code } : {}),
          },
          buyer_type: buyerType,
          registration_type: regType,
          insurance: { type: insType, addons },
          accessories,
          apply_offers: true,
          offer_flags: flags,
          is_financed: financed,
          snapshot: false,
          save_to_account: true,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      setSaveMsg(res.ok ? { ok: true, text: "Saved to your account." } : { ok: false, text: d.error || "Could not save. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/v1/pricing/on-road/calculate", {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vehicle_variant_id: variantId,
            ...(colourId ? { colour_id: colourId } : {}),
            registration_location: {
              state_code: registration.stateCode,
              ...(city.id ? { city_id: city.id } : {}),
              ...(registration.pin ? { pin: registration.pin } : {}),
              ...(registration.rto ? { rto_code: registration.rto.code } : {}),
            },
            buyer_type: buyerType,
          registration_type: regType,
          insurance: { type: insType, addons },
            accessories,
            apply_offers: true,
            offer_flags: flags,
            is_financed: financed,
          }),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || "Could not calculate");
        setData(d);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError(e instanceof Error ? e.message : "Could not calculate");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 120);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [variantId, colourId, buyerType, regType, insType, addons, accessories, flags, financed, registration.stateCode, registration.pin, registration.rto, city.id]);

  const total = useCountUp(data?.total_paise ?? null);
  const incomplete = data?.status === "INCOMPLETE";
  // EV insurance is banded by motor kW; when the variant has none on file the gap is the vehicle's data, not the state's.
  const evPowerMissing = Boolean(data?.errors?.some((e) => e.includes("motor power (kW)")));
  const tcs = data?.lines.find((l) => l.component === "TCS");

  if (error && !data) return <p className="text-sm text-danger" role="alert">{error}</p>;
  if (!data) {
    return (
      <div className="space-y-3" aria-busy="true" aria-live="polite">
        <div className="skeleton h-16 rounded-[18px]" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton h-6 rounded" />
        ))}
        <span className="sr-only">Calculating on-road price…</span>
      </div>
    );
  }

  const badge =
    data.status === "DEALER_CONFIRMED"
      ? { text: "Dealer confirmed", cls: "bg-success/15 text-success", Icon: BadgeCheck }
      : data.status === "INCOMPLETE"
        ? { text: "Incomplete", cls: "bg-warning/15 text-warning", Icon: AlertTriangle }
        : { text: data.uses_sample_data ? "Estimate · sample rates" : "Estimate", cls: "bg-accent-soft text-accent", Icon: Info };

  return (
    <div className={`space-y-4 ${loading ? "opacity-70 transition-opacity" : ""}`} aria-busy={loading}>
      {/* Vehicle + location */}
      <div className="flex gap-3 items-start">
        {!compact && data.vehicle.image && (
          <span className="relative h-16 w-24 rounded-[12px] overflow-hidden bg-surface-2 shrink-0">
            <SmartImage src={data.vehicle.image} alt="" width={192} height={128} className="w-full h-full object-cover" />
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="font-display font-bold leading-tight">{data.vehicle.name}</div>
          <label className="block">
            <span className="sr-only">Variant</span>
            <select
              value={variantId}
              onChange={(e) => selectVariant(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] bg-surface-2 border border-border text-sm"
            >
              {data.model_variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {v.fuel} · {v.transmission}
                </option>
              ))}
            </select>
          </label>
          {data.model_colours?.some((c) => c.price_delta_paise !== 0) && (
            <label className="block">
              <span className="sr-only">Colour</span>
              <select
                value={colourId}
                onChange={(e) => setColourId(e.target.value)}
                className="w-full h-9 px-3 rounded-[12px] bg-surface-2 border border-border text-xs"
              >
                <option value="">Standard colour (base price)</option>
                {data.model_colours.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.price_delta_paise > 0
                      ? ` (+${rupees(c.price_delta_paise)})`
                      : c.price_delta_paise < 0
                        ? ` (-${rupees(-c.price_delta_paise)})`
                        : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" onClick={openPicker} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold hover:border-accent">
            <MapPin className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            {city.name}
            {data.location.rto_code ? ` · ${data.location.rto_code}` : ""}, {data.location.state_name}
            <span className="text-accent">Change</span>
          </button>
        </div>
      </div>

      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.cls}`}>
        <badge.Icon className="w-3.5 h-3.5" aria-hidden="true" /> {badge.text}
      </span>

      {/* Visual price share bar */}
      {!incomplete && total && total > 0 && (() => {
        const ex = data.lines.find((l) => l.component === "EX_SHOWROOM")?.amount_paise ?? 0;
        const rto = data.lines
          .filter((l) => l.component === "RTO_TAX" || l.component === "CESS_OR_SURCHARGE" || l.component === "TCS")
          .reduce((s, l) => s + Math.max(0, l.amount_paise), 0);
        const ins = data.lines.find((l) => l.component === "INSURANCE")?.amount_paise ?? 0;
        const pEx = Math.round((ex / total) * 100);
        const pRto = Math.round((rto / total) * 100);
        const pIns = Math.round((ins / total) * 100);
        const pOther = Math.max(0, 100 - pEx - pRto - pIns);
        return (
          <div className="space-y-1.5 rounded-xl bg-surface-2/60 border border-border p-3">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-surface-2">
              <div style={{ width: `${pEx}%` }} className="bg-cobalt" title={`Ex-Showroom: ${pEx}%`} />
              <div style={{ width: `${pRto}%` }} className="bg-coral" title={`RTO & Taxes: ${pRto}%`} />
              <div style={{ width: `${pIns}%` }} className="bg-warning" title={`Insurance: ${pIns}%`} />
              {pOther > 0 && <div style={{ width: `${pOther}%` }} className="bg-muted" title={`Fees/Other: ${pOther}%`} />}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cobalt" /> Ex-Showroom {pEx}%</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-coral" /> RTO &amp; Taxes {pRto}%</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-warning" /> Insurance {pIns}%</span>
              {pOther > 0 && <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-muted" /> Fees {pOther}%</span>}
            </div>
          </div>
        );
      })()}

      {/* Lines */}
      <dl className="divide-y divide-border text-sm">
        {data.lines.map((l, i) => {
          const key = `${l.component}-${i}`;
          const isOffer = l.component === "OFFER";
          return (
            <div key={key} className="py-2.5">
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-muted min-w-0">
                  <span className="truncate">{l.label}</span>
                  <LineTip line={l} />
                  {l.status === "SAMPLE" && <span className="rounded bg-warning/15 text-warning px-1.5 text-[10px] font-bold">SAMPLE</span>}
                  {l.details && l.details.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={!!open[key]}
                      onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
                      className="text-muted hover:text-foreground"
                      aria-label={`${open[key] ? "Hide" : "Show"} ${l.label} details`}
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition ${open[key] ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </dt>
                <dd className={`font-semibold tabular-nums shrink-0 ${isOffer ? "text-success" : ""}`}>{isOffer ? `− ${rupees(-l.amount_paise)}` : rupees(l.amount_paise)}</dd>
              </div>
              {l.refundable && <p className="text-[11px] text-muted mt-0.5">Refundable — adjustable against your income tax.</p>}
              {open[key] && l.details && (
                <ul className="mt-2 space-y-1 pl-3 border-l-2 border-border text-xs text-muted">
                  {l.details.map((d) => (
                    <li key={d.label} className="flex justify-between gap-3">
                      <span>{d.label}</span>
                      <span className="tabular-nums">{rupees(d.amount_paise)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </dl>

      {/* Missing components: never a fake total */}
      {incomplete && (
        <div role="status" className="rounded-[14px] border border-warning/40 bg-warning/10 p-3 text-sm">
          {data.missing.map((m) => (
            <p key={m} className="font-semibold">
              {m === "INSURANCE" && evPowerMissing
                ? "Insurance can't be estimated yet: this electric variant's motor power (kW) is still being verified."
                : `${MISSING_TEXT[m] ?? m} for ${data.location.state_name} not available yet.`}
            </p>
          ))}
          <p className="text-xs text-muted mt-1">We don&apos;t show an on-road total until every mandatory charge is known.</p>
        </div>
      )}

      {/* Total */}
      <div className="rounded-[18px] bg-surface-2 border border-border p-4 flex items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-muted">On-road price{data.location.rto_code ? ` · ${data.location.rto_code}` : ""}</div>
          <div className="font-display font-extrabold text-3xl tabular-nums" aria-live="polite">
            {incomplete || total === null ? <span className="text-lg text-muted">Not available</span> : rupees(total)}
          </div>
          {tcs && !incomplete && <div className="text-[11px] text-muted">Includes {rupees(tcs.amount_paise)} TCS (refundable)</div>}
          {data.dealer_confirmed && data.status !== "DEALER_CONFIRMED" && (
            <div className="text-[11px] text-muted">
              Baseline dealer-confirmed quote: {rupees(data.dealer_confirmed.total_paise)} (recalculated for your selected options)
            </div>
          )}
        </div>
        {loading && <Loader2 className="w-5 h-5 animate-spin text-muted" aria-label="Recalculating" />}
      </div>

      {/* Insurance options */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-bold uppercase tracking-wider text-muted">Insurance</legend>
        <div role="radiogroup" className="inline-flex p-1 rounded-full bg-surface-2 border border-border">
          {(["COMPREHENSIVE", "THIRD_PARTY"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={insType === t}
              onClick={() => setInsType(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${insType === t ? "bg-cta text-white" : "text-muted hover:text-foreground"}`}
            >
              {t === "COMPREHENSIVE" ? "Comprehensive" : "Third-party only"}
            </button>
          ))}
        </div>
        {data.insurance_label && <p className="text-[11px] text-muted">{data.insurance_label}</p>}
        {insType === "COMPREHENSIVE" && (
          <div className="grid grid-cols-2 gap-1.5">
            {ADDONS.map((a) => {
              const unavailable = data.unavailable_addons.includes(a.label);
              return (
                <label key={a.id} className={`flex items-center gap-2 text-xs ${unavailable ? "text-muted" : ""}`}>
                  <input
                    type="checkbox"
                    checked={addons.includes(a.id)}
                    onChange={(e) => setAddons((s) => (e.target.checked ? [...s, a.id] : s.filter((x) => x !== a.id)))}
                  />
                  {a.label}
                  {unavailable && addons.includes(a.id) && <span className="text-[10px] text-warning">(rate not available)</span>}
                </label>
              );
            })}
          </div>
        )}
      </fieldset>

      {/* Accessories */}
      {data.available_accessories.length > 0 && (
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-bold uppercase tracking-wider text-muted">Accessories</legend>
          {data.available_accessories.map((a) => (
            <label key={a.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={accessories.includes(a.id)}
                  onChange={(e) => setAccessories((s) => (e.target.checked ? [...s, a.id] : s.filter((x) => x !== a.id)))}
                />
                {a.name}
              </span>
              <span className="tabular-nums text-muted">{rupees(a.price_paise)}</span>
            </label>
          ))}
        </fieldset>
      )}

      {/* Offers + conditions */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-bold uppercase tracking-wider text-muted">Offers & conditions</legend>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={!!flags.exchange} onChange={(e) => setFlags((f) => ({ ...f, exchange: e.target.checked }))} /> I have a vehicle to exchange
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={!!flags.scrappage} onChange={(e) => setFlags((f) => ({ ...f, scrappage: e.target.checked }))} /> I have a scrappage certificate
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={financed} onChange={(e) => setFinanced(e.target.checked)} /> Buying on loan (adds hypothecation where applicable)
        </label>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="block text-[11px] text-muted">
            <span className="block mb-1 font-semibold">Registration</span>
            <select value={regType} onChange={(e) => setRegType(e.target.value as "STATE" | "BH")} className="w-full h-9 px-2.5 rounded-[10px] bg-surface-2 border border-border text-xs text-foreground">
              <option value="STATE">State RTO</option>
              <option value="BH">BH Series (2-yr tax)</option>
            </select>
          </label>
          <label className="block text-[11px] text-muted">
            <span className="block mb-1 font-semibold">Buyer</span>
            <select value={buyerType} onChange={(e) => setBuyerType(e.target.value as "INDIVIDUAL" | "COMPANY")} className="w-full h-9 px-2.5 rounded-[10px] bg-surface-2 border border-border text-xs text-foreground">
              <option value="INDIVIDUAL">Individual</option>
              <option value="COMPANY">Company</option>
            </select>
          </label>
        </div>
        {data.ineligible_offers.map((o) => (
          <p key={o.id} className="text-[11px] text-muted">
            <strong className="text-foreground">{o.title}</strong> — {o.reason}
          </p>
        ))}
        {!data.lines.some((l) => l.component === "OFFER") && data.ineligible_offers.length === 0 && <p className="text-[11px] text-muted">No offers listed for this variant and location right now.</p>}
      </fieldset>

      <p className="text-[11px] text-muted">Estimated price. Final price confirmed by dealer.</p>

      <button type="button" onClick={() => setLead(true)} className="w-full h-12 rounded-full bg-cta text-white font-bold hover:brightness-110">
        Get best offer
      </button>
      <button
        type="button"
        onClick={saveToAccount}
        disabled={saving}
        className="w-full h-10 rounded-full border border-border text-sm font-semibold hover:border-accent disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save this price to my account"}
      </button>
      {saveMsg && <p className={`text-xs font-semibold ${saveMsg.ok ? "text-success" : "text-danger"}`} role="status">{saveMsg.text}</p>}
      {lead && (
        <LeadModal
          open
          onClose={() => setLead(false)}
          kind="OFFER"
          modelId={data.vehicle.model_id}
          modelName={data.vehicle.name}
          cityId={city.id}
          cityName={data.location.rto_code ? `${city.name} · ${data.location.rto_code}` : city.name}
          variants={[...data.model_variants.filter((v) => v.id === variantId), ...data.model_variants.filter((v) => v.id !== variantId)].map((v) => ({ id: v.id, name: v.name }))}
          source={`breakdown:${data.location.rto_code ?? data.location.state_code}`}
        />
      )}
    </div>
  );
}

/** Bottom sheet / dialog wrapper used by every "View price breakup" link. */
export function PriceBreakdownSheet({ variantId, title, onClose }: { variantId: string; title: string; onClose: () => void }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  const modal = (
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] bg-surface border border-border p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 id={titleId} className="font-display font-bold text-lg">
            {title} — price breakup
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-2" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <PriceBreakdown variantId={variantId} />
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
