"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Pause, Play, CalendarX, Star } from "lucide-react";
import { formatINR } from "@/lib/utils";

type Offer = {
  id: string;
  target: string;
  type: string;
  title: string;
  amount: number | null;
  pct: number | null;
  states: string[];
  validFrom: string;
  validTo: string;
  active: boolean;
  stackable: boolean;
  source: string;
};
type TpRate = { id: string; vehicleType: string; unit: string; rangeFrom: number; rangeTo: number | null; termYears: number; premium: number; effectiveFrom: string; effectiveTo: string | null; source: string };
type OdRule = {
  id: string;
  vehicleType: string;
  stateCode: string | null;
  zone: string;
  ccFrom: number;
  ccTo: number | null;
  kwFrom: number;
  kwTo: number | null;
  fuels: string[];
  ratePct: number;
  depreciationPct: number;
  gstPct: number;
  includesTp: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  isSample: boolean;
  source: string;
};
type Accessory = { id: string; variant: string; name: string; price: number; optional: boolean };

const OFFER_TYPES = ["MANUFACTURER", "DEALER", "EXCHANGE", "CORPORATE", "FESTIVAL", "CASH", "SCRAPPAGE", "EV_INCENTIVE"];
const day = (iso: string) => iso.slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);
const isLive = (from: string, to: string | null) => new Date(from) <= new Date() && (!to || new Date(to) > new Date());

/**
 * Admin → Pricing: the smaller pricing tables (offers, insurance rates, accessories, cities).
 * Each section shows only when the signed-in staff member has its permission.
 */
export function PricingExtrasManager(props: {
  allowed: { offers: boolean; insurance: boolean; accessories: boolean; cities: boolean };
  states: Array<{ code: string; name: string }>;
  models: Array<{ id: string; label: string }>;
  variants: Array<{ id: string; label: string }>;
  offers: Offer[];
  tpRates: TpRate[];
  odRules: OdRule[];
  accessories: Accessory[];
  popularCities: Array<{ id: string; name: string; state: string }>;
}) {
  const router = useRouter();
  const sections = (
    [
      { id: "offers", label: `Offers (${props.offers.length})`, on: props.allowed.offers },
      { id: "insurance", label: "Insurance rates", on: props.allowed.insurance },
      { id: "accessories", label: `Accessories (${props.accessories.length})`, on: props.allowed.accessories },
      { id: "cities", label: "Cities", on: props.allowed.cities },
    ] as const
  ).filter((s) => s.on);
  const [section, setSection] = useState<(typeof sections)[number]["id"] | null>(sections[0]?.id ?? null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const call = async (body: Record<string, unknown>, success: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/pricing/extras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ ok: false, text: d.error || `Request failed (${res.status})` });
        return false;
      }
      setNotice({ ok: true, text: success });
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  };

  const input = "h-9 px-2 rounded-lg bg-surface-2 border border-border";

  /* ---------- Offers ---------- */
  const [offer, setOffer] = useState({
    target: "",
    type: "MANUFACTURER",
    title: "",
    amount: "",
    pct: "",
    states: "",
    validFrom: today(),
    validTo: "",
    stackable: false,
    source: "",
  });

  /* ---------- Insurance ---------- */
  const [tp, setTp] = useState({ vehicleType: "CAR", unit: "CC", rangeFrom: "0", rangeTo: "", termYears: "3", premium: "", effectiveFrom: today(), source: "IRDAI notification" });
  const [od, setOd] = useState({ vehicleType: "CAR", stateCode: "", zone: "ALL", ccFrom: "0", ccTo: "", kwFrom: "0", kwTo: "", fuels: "", ratePct: "", depreciationPct: "5", gstPct: "18", includesTp: false, effectiveFrom: today(), source: "" });

  /* ---------- Accessories / cities ---------- */
  const [acc, setAcc] = useState({ variantId: "", name: "", price: "", optional: true });
  const [city, setCity] = useState({ name: "", stateCode: "", isPopular: true });

  if (!sections.length) return null;

  return (
    <section className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-lg">Offers, insurance, accessories &amp; cities</h2>
        <div className="flex flex-wrap gap-2 font-bold">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSection(s.id);
                setNotice(null);
              }}
              className={`px-3 py-1.5 rounded-lg ${section === s.id ? "bg-cobalt text-white" : "bg-surface-2 border border-border"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {notice && <p className={`font-bold ${notice.ok ? "text-success" : "text-danger"}`} role={notice.ok ? "status" : "alert"}>{notice.text}</p>}

      {section === "offers" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const [kind, id] = offer.target.split(":");
              const ok = await call(
                {
                  entity: "offer",
                  action: "create",
                  data: {
                    modelId: kind === "m" ? id : null,
                    variantId: kind === "v" ? id : null,
                    type: offer.type,
                    title: offer.title,
                    amountRupees: offer.amount ? Number(offer.amount) : null,
                    pct: offer.pct ? Number(offer.pct) : null,
                    stateCodes: offer.states.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean),
                    validFrom: offer.validFrom,
                    validTo: `${offer.validTo}T23:59:59`,
                    stackable: offer.stackable,
                    source: offer.source,
                  },
                },
                "Offer added. It shows in the on-road price breakup for matching buyers.",
              );
              if (ok) setOffer({ ...offer, title: "", amount: "", pct: "", source: "" });
            }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-3 rounded-xl bg-surface-2/50"
          >
            <select required value={offer.target} onChange={(e) => setOffer({ ...offer, target: e.target.value })} className={`${input} col-span-2`}>
              <option value="">Model or variant…</option>
              <optgroup label="Whole model">
                {props.models.map((m) => (
                  <option key={m.id} value={`m:${m.id}`}>{m.label}</option>
                ))}
              </optgroup>
              <optgroup label="One variant">
                {props.variants.map((v) => (
                  <option key={v.id} value={`v:${v.id}`}>{v.label}</option>
                ))}
              </optgroup>
            </select>
            <select value={offer.type} onChange={(e) => setOffer({ ...offer, type: e.target.value })} className={input}>
              {OFFER_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace("_", " ")}</option>
              ))}
            </select>
            <input required value={offer.title} onChange={(e) => setOffer({ ...offer, title: e.target.value })} placeholder="Offer title" className={input} />
            <input inputMode="decimal" value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: e.target.value, pct: "" })} placeholder="Amount ₹ (or %)" className={input} />
            <input inputMode="decimal" value={offer.pct} onChange={(e) => setOffer({ ...offer, pct: e.target.value, amount: "" })} placeholder="% of ex-showroom" className={input} />
            <input value={offer.states} onChange={(e) => setOffer({ ...offer, states: e.target.value })} placeholder="States e.g. KA,TN (blank = all)" className={input} />
            <input required value={offer.source} onChange={(e) => setOffer({ ...offer, source: e.target.value })} placeholder="Source (brand site, dealer…)" className={input} />
            <label className="flex items-center gap-2">From <input required type="date" value={offer.validFrom} onChange={(e) => setOffer({ ...offer, validFrom: e.target.value })} className={input} /></label>
            <label className="flex items-center gap-2">To <input required type="date" value={offer.validTo} onChange={(e) => setOffer({ ...offer, validTo: e.target.value })} className={input} /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={offer.stackable} onChange={(e) => setOffer({ ...offer, stackable: e.target.checked })} /> Stackable with other offers</label>
            <button type="submit" disabled={busy} className="h-9 rounded-lg bg-cobalt text-white font-bold disabled:opacity-60">Add offer</button>
          </form>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-muted uppercase">
                <th className="py-2">Offer</th>
                <th className="py-2">For</th>
                <th className="py-2">Value</th>
                <th className="py-2">Valid</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {props.offers.length === 0 && (
                <tr><td colSpan={5} className="py-3 text-muted">No offers yet.</td></tr>
              )}
              {props.offers.map((o) => (
                <tr key={o.id} className={o.active ? "" : "opacity-60"}>
                  <td className="py-2"><div className="font-bold">{o.title}</div><div className="text-muted">{o.type} · {o.source}</div></td>
                  <td className="py-2">{o.target}<div className="text-muted">{o.states.length ? o.states.join(", ") : "All states"}</div></td>
                  <td className="py-2">{o.amount !== null ? formatINR(o.amount) : `${o.pct}%`}{o.stackable ? " · stackable" : ""}</td>
                  <td className="py-2">{day(o.validFrom)} → {day(o.validTo)}{new Date(o.validTo) < new Date() && <span className="text-danger"> (expired)</span>}</td>
                  <td className="py-2 text-right space-x-3">
                    <button type="button" onClick={() => call({ entity: "offer", action: "toggle", id: o.id, active: !o.active }, o.active ? "Offer paused." : "Offer resumed.")} className="inline-flex items-center gap-1 font-bold text-cobalt">
                      {o.active ? <><Pause className="w-3.5 h-3.5" /> Pause</> : <><Play className="w-3.5 h-3.5" /> Resume</>}
                    </button>
                    <button type="button" onClick={() => window.confirm("Delete this offer?") && call({ entity: "offer", action: "delete", id: o.id }, "Offer deleted.")} className="inline-flex items-center gap-1 font-bold text-danger">
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === "insurance" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="font-bold text-sm">Third-party (TP) premiums — IRDAI</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void call(
                  {
                    entity: "tp",
                    action: "create",
                    data: {
                      vehicleType: tp.vehicleType,
                      unit: tp.unit,
                      rangeFrom: Number(tp.rangeFrom),
                      rangeTo: tp.rangeTo ? Number(tp.rangeTo) : null,
                      termYears: Number(tp.termYears),
                      premiumRupees: Number(tp.premium),
                      effectiveFrom: tp.effectiveFrom,
                      source: tp.source,
                    },
                  },
                  "Third-party rate added.",
                );
              }}
              className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-surface-2/50"
            >
              <select value={tp.vehicleType} onChange={(e) => setTp({ ...tp, vehicleType: e.target.value })} className={input}><option>CAR</option><option>BIKE</option></select>
              <select value={tp.unit} onChange={(e) => setTp({ ...tp, unit: e.target.value })} className={input}><option value="CC">cc</option><option value="KW">kW (EV)</option></select>
              <input required inputMode="numeric" value={tp.rangeFrom} onChange={(e) => setTp({ ...tp, rangeFrom: e.target.value })} placeholder="From" className={input} />
              <input inputMode="numeric" value={tp.rangeTo} onChange={(e) => setTp({ ...tp, rangeTo: e.target.value })} placeholder="To (blank = no limit)" className={input} />
              <input required inputMode="numeric" value={tp.termYears} onChange={(e) => setTp({ ...tp, termYears: e.target.value })} placeholder="Years" className={input} />
              <input required inputMode="decimal" value={tp.premium} onChange={(e) => setTp({ ...tp, premium: e.target.value })} placeholder="Premium ₹" className={input} />
              <input required type="date" value={tp.effectiveFrom} onChange={(e) => setTp({ ...tp, effectiveFrom: e.target.value })} className={input} />
              <input required value={tp.source} onChange={(e) => setTp({ ...tp, source: e.target.value })} placeholder="Source" className={input} />
              <button type="submit" disabled={busy} className="col-span-4 h-9 rounded-lg bg-cobalt text-white font-bold disabled:opacity-60">Add TP rate</button>
            </form>
            <RateList
              rows={props.tpRates.map((t) => ({
                id: t.id,
                live: isLive(t.effectiveFrom, t.effectiveTo),
                text: `${t.vehicleType} ${t.rangeFrom}–${t.rangeTo ?? "∞"} ${t.unit} · ${t.termYears} yr · ${formatINR(t.premium)}`,
                sub: `${day(t.effectiveFrom)} → ${t.effectiveTo ? day(t.effectiveTo) : "open"} · ${t.source}`,
              }))}
              onEnd={(id) => call({ entity: "tp", action: "end", id }, "Rate ended today.")}
              onDelete={(id) => call({ entity: "tp", action: "delete", id }, "Rate deleted.")}
            />
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-sm">Own-damage (OD) estimate rules</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void call(
                  {
                    entity: "od",
                    action: "create",
                    data: {
                      vehicleType: od.vehicleType,
                      stateCode: od.stateCode || null,
                      zone: od.zone,
                      ccFrom: Number(od.ccFrom),
                      ccTo: od.ccTo ? Number(od.ccTo) : null,
                      kwFrom: Number(od.kwFrom) || 0,
                      kwTo: od.kwTo ? Number(od.kwTo) : null,
                      fuels: od.fuels.split(",").map((f) => f.trim()).filter(Boolean),
                      ratePct: Number(od.ratePct),
                      depreciationPct: Number(od.depreciationPct),
                      gstPct: Number(od.gstPct),
                      includesTp: od.includesTp,
                      effectiveFrom: od.effectiveFrom,
                      source: od.source,
                    },
                  },
                  "OD rule added.",
                );
              }}
              className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-surface-2/50"
            >
              <select value={od.vehicleType} onChange={(e) => setOd({ ...od, vehicleType: e.target.value })} className={input}><option>CAR</option><option>BIKE</option></select>
              <select value={od.stateCode} onChange={(e) => setOd({ ...od, stateCode: e.target.value })} className={input}>
                <option value="">All India</option>
                {props.states.map((s) => (
                  <option key={s.code} value={s.code}>{s.name}</option>
                ))}
              </select>
              <select value={od.zone} onChange={(e) => setOd({ ...od, zone: e.target.value })} className={input}>
                <option value="ALL">All Zones</option>
                <option value="A">Zone A (Metros)</option>
                <option value="B">Zone B (Rest of India)</option>
              </select>
              <input inputMode="numeric" value={od.ccFrom} onChange={(e) => setOd({ ...od, ccFrom: e.target.value })} placeholder="cc from" className={input} />
              <input inputMode="numeric" value={od.ccTo} onChange={(e) => setOd({ ...od, ccTo: e.target.value })} placeholder="cc to" className={input} />
              <input inputMode="decimal" value={od.kwFrom} onChange={(e) => setOd({ ...od, kwFrom: e.target.value })} placeholder="kW from (EV)" className={input} />
              <input inputMode="decimal" value={od.kwTo} onChange={(e) => setOd({ ...od, kwTo: e.target.value })} placeholder="kW to (EV)" className={input} />
              <input required inputMode="decimal" value={od.ratePct} onChange={(e) => setOd({ ...od, ratePct: e.target.value })} placeholder="OD rate % of IDV" className={input} />
              <input inputMode="decimal" value={od.depreciationPct} onChange={(e) => setOd({ ...od, depreciationPct: e.target.value })} placeholder="Depreciation %" className={input} />
              <input inputMode="decimal" value={od.gstPct} onChange={(e) => setOd({ ...od, gstPct: e.target.value })} placeholder="GST %" className={input} />
              <input value={od.fuels} onChange={(e) => setOd({ ...od, fuels: e.target.value })} placeholder="Fuels (blank = all)" className={input} />
              <input required type="date" value={od.effectiveFrom} onChange={(e) => setOd({ ...od, effectiveFrom: e.target.value })} className={input} />
              <input required value={od.source} onChange={(e) => setOd({ ...od, source: e.target.value })} placeholder="Source" className={`${input} col-span-2`} />
              <label className="flex items-center gap-2"><input type="checkbox" checked={od.includesTp} onChange={(e) => setOd({ ...od, includesTp: e.target.checked })} /> Includes TP</label>
              <button type="submit" disabled={busy} className="col-span-4 h-9 rounded-lg bg-cobalt text-white font-bold disabled:opacity-60">Add OD rule</button>
            </form>
            <RateList
              rows={props.odRules.map((o) => ({
                id: o.id,
                live: isLive(o.effectiveFrom, o.effectiveTo),
                text: `${o.vehicleType} · ${o.stateCode ?? "All India"} · Zone ${o.zone} · ${o.kwTo != null || o.kwFrom > 0 ? `${o.kwFrom}–${o.kwTo ?? "∞"} kW` : `${o.ccFrom}–${o.ccTo ?? "∞"} cc`} · ${o.ratePct}% OD${o.isSample ? " · SAMPLE" : ""}`,
                sub: `${day(o.effectiveFrom)} → ${o.effectiveTo ? day(o.effectiveTo) : "open"} · dep ${o.depreciationPct}% · GST ${o.gstPct}% · ${o.source}`,
              }))}
              onEnd={(id) => call({ entity: "od", action: "end", id }, "Rule ended today.")}
              onDelete={(id) => call({ entity: "od", action: "delete", id }, "Rule deleted.")}
            />
          </div>
        </div>
      )}

      {section === "accessories" && (
        <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await call(
                { entity: "accessory", action: "create", data: { variantId: acc.variantId, name: acc.name, priceRupees: Number(acc.price), optional: acc.optional } },
                "Accessory added. Buyers can tick it in the price breakup.",
              );
              if (ok) setAcc({ ...acc, name: "", price: "" });
            }}
            className="grid grid-cols-2 lg:grid-cols-5 gap-2 p-3 rounded-xl bg-surface-2/50"
          >
            <select required value={acc.variantId} onChange={(e) => setAcc({ ...acc, variantId: e.target.value })} className={`${input} col-span-2`}>
              <option value="">Variant…</option>
              {props.variants.map((v) => (
                <option key={v.id} value={v.id}>{v.label}</option>
              ))}
            </select>
            <input required value={acc.name} onChange={(e) => setAcc({ ...acc, name: e.target.value })} placeholder="Accessory name" className={input} />
            <input required inputMode="decimal" value={acc.price} onChange={(e) => setAcc({ ...acc, price: e.target.value })} placeholder="Price ₹" className={input} />
            <button type="submit" disabled={busy || props.variants.length === 0} className="h-9 rounded-lg bg-cobalt text-white font-bold disabled:opacity-60">Add accessory</button>
          </form>
          {props.variants.length === 0 && <p className="text-muted">Add variants to a model first (vehicle wizard or catalogue import).</p>}
          <div className="divide-y divide-border">
            {props.accessories.length === 0 && <p className="py-2 text-muted">No accessories yet.</p>}
            {props.accessories.map((a) => (
              <div key={a.id} className="py-2 flex items-center justify-between">
                <span><strong>{a.name}</strong> · {formatINR(a.price)} <span className="text-muted">({a.variant})</span></span>
                <button type="button" onClick={() => call({ entity: "accessory", action: "delete", id: a.id }, "Accessory deleted.")} className="inline-flex items-center gap-1 text-danger font-bold">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === "cities" && (
        <div className="space-y-3">
          <p className="text-muted">Popular cities appear first in the city picker. Cities also come from the India Post PIN import.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await call({ entity: "city", action: "create", data: { name: city.name, stateCode: city.stateCode, isPopular: city.isPopular } }, `Added ${city.name}.`);
              if (ok) setCity({ ...city, name: "" });
            }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-3 rounded-xl bg-surface-2/50"
          >
            <input required value={city.name} onChange={(e) => setCity({ ...city, name: e.target.value })} placeholder="City name" className={input} />
            <select required value={city.stateCode} onChange={(e) => setCity({ ...city, stateCode: e.target.value })} className={input}>
              <option value="">State…</option>
              {props.states.map((s) => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={city.isPopular} onChange={(e) => setCity({ ...city, isPopular: e.target.checked })} /> Popular</label>
            <button type="submit" disabled={busy} className="h-9 rounded-lg bg-cobalt text-white font-bold disabled:opacity-60">Add city</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {props.popularCities.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 border border-border px-3 py-1">
                <Star className="w-3 h-3 text-amber-500" /> {c.name}, {c.state}
                <button type="button" title="Remove from popular" onClick={() => call({ entity: "city", action: "popular", id: c.id, isPopular: false }, `${c.name} removed from popular cities.`)} className="text-danger font-bold">×</button>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function RateList({
  rows,
  onEnd,
  onDelete,
}: {
  rows: Array<{ id: string; live: boolean; text: string; sub: string }>;
  onEnd: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  if (!rows.length) return <p className="text-muted">No rates yet.</p>;
  return (
    <div className="divide-y divide-border max-h-80 overflow-y-auto">
      {rows.map((r) => (
        <div key={r.id} className={`py-2 flex items-center justify-between gap-3 ${r.live ? "" : "opacity-60"}`}>
          <div>
            <div className="font-bold">{r.text}{r.live && <span className="ml-2 text-success">● live</span>}</div>
            <div className="text-muted">{r.sub}</div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {r.live && (
              <button type="button" onClick={() => onEnd(r.id)} title="Stop using it from today (keeps history)" className="inline-flex items-center gap-1 text-cobalt font-bold">
                <CalendarX className="w-3.5 h-3.5" /> End
              </button>
            )}
            <button type="button" onClick={() => window.confirm("Delete this rate? Use End to keep the history.") && onDelete(r.id)} className="inline-flex items-center gap-1 text-danger font-bold">
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
