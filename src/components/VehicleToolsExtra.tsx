"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, MapPin, ShieldCheck, Wrench } from "lucide-react";
import type { ChargingStation } from "@/lib/charging-stations";
import { formatINR } from "@/lib/utils";

export function ChargingStationClient({ enabled = true }: { enabled?: boolean }) {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      setMessage("Location is not supported by this browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setPin("");
        setLoading(false);
        setStations([]);
        setHasSearched(false);
        setMessage("Location selected. Search to find mapped charging stations nearby.");
      },
      () => {
        setLoading(false);
        setMessage("Location permission was denied. Enter a PIN code instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const findStations = async () => {
    setLoading(true);
    setMessage("");
    setStations([]);
    setHasSearched(false);
    const params = new URLSearchParams();
    if (latitude !== null && longitude !== null) {
      params.set("lat", String(latitude));
      params.set("lng", String(longitude));
    } else {
      params.set("pin", pin);
    }
    try {
      const response = await fetch(`/api/v1/charging-stations?${params.toString()}`);
      const data = await response.json() as { error?: string; stations?: ChargingStation[] };
      if (!response.ok) throw new Error(data.error || "Charging-station search failed.");
      setStations(data.stations ?? []);
      setHasSearched(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Charging-station search failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {!enabled && <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">Preview mode: station search is disabled until a verified provider and data source are enabled.</div>}
      <section className="rounded-[14px] border border-border bg-surface p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <label className="text-xs font-semibold">PIN code
            <input disabled={!enabled} value={pin} onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
              setLatitude(null);
              setLongitude(null);
              setStations([]);
              setHasSearched(false);
              setMessage("");
            }} inputMode="numeric" placeholder="Enter 6-digit PIN" className="mt-1 h-11 w-full rounded-[14px] border border-border bg-surface-2 px-3 text-sm disabled:opacity-60" />
          </label>
          <button type="button" onClick={locate} disabled={!enabled || loading} className="h-11 rounded-full border border-border px-5 text-sm font-semibold disabled:opacity-50">
            {loading ? "Locating…" : "Use my location"}
          </button>
          <button type="button" onClick={findStations} className="h-11 rounded-full bg-cta px-5 text-sm font-bold text-white disabled:opacity-50" disabled={!enabled || loading || ((latitude === null || longitude === null) && pin.length !== 6)}>
            {loading ? "Searching…" : "Find stations"}
          </button>
        </div>
        {message && <p className="mt-3 text-xs text-muted">{message}</p>}
        {hasSearched && stations.length === 0 && (
          <div className="mt-4 rounded-[14px] border border-dashed border-border p-6 text-center">
            <MapPin className="mx-auto h-5 w-5 text-muted" />
            <p className="mt-2 text-sm font-semibold">No mapped charging stations found within 25 km.</p>
            <p className="mt-1 text-xs text-muted">This area may have chargers that are not listed in OpenStreetMap.</p>
          </div>
        )}
        {stations.length > 0 && (
          <div className="mt-5 space-y-3">
            {stations.map((station) => (
              <article key={station.id} className="rounded-[14px] border border-border bg-surface-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{station.name}</h2>
                    <p className="mt-1 text-xs text-muted">
                      {station.distanceKm.toFixed(1)} km away
                      {station.operator ? ` · ${station.operator}` : ""}
                    </p>
                  </div>
                  <a href={station.mapUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt">
                    Open map <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                {(station.address || station.connectors.length > 0 || station.power) && (
                  <p className="mt-2 text-xs text-muted">
                    {[station.address, station.connectors.length ? station.connectors.join(", ") : null, station.power].filter(Boolean).join(" · ")}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
        {hasSearched && <p className="mt-3 text-xs text-muted">Data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a> (ODbL). Community-mapped; verify station availability before travelling.</p>}
      </section>
    </div>
  );
}

export function ServiceCostClient({ enabled = true }: { enabled?: boolean }) {
  const [type, setType] = useState<"CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS">("CAR");
  const [age, setAge] = useState(5);
  const [km, setKm] = useState(50000);
  const annual = useMemo(() => {
    const base = type === "CAR" ? 9500 : type === "BIKE" ? 3500 : type === "TRUCK" ? 85000 : 22000;
    const usageFactor = 1 + Math.max(0, km - 10000) / 100000;
    const ageFactor = 1 + Math.max(0, age - 3) * 0.08;
    return Math.round(base * usageFactor * ageFactor);
  }, [type, age, km]);

  const input = "mt-1 h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm";
  return (
    <div className="space-y-4">
      {!enabled && <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">Preview mode: service-cost estimates are disabled until approved model and labour data are enabled.</div>}
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <section className="rounded-[14px] border border-border bg-surface p-5">
        <div className="flex items-center gap-2"><Wrench className="h-5 w-5 text-cobalt" /><h2 className="font-display text-xl font-bold">Service-cost estimate</h2></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold">Vehicle type
            <select disabled={!enabled} value={type} onChange={(e) => setType(e.target.value as typeof type)} className={`${input} disabled:opacity-60`}>
              <option value="CAR">Car</option><option value="BIKE">Bike / scooter</option><option value="TRUCK">Truck / commercial</option><option value="AUTO">Auto rickshaw / 3-wheeler</option><option value="BUS">Bus</option>
            </select>
          </label>
          <label className="text-xs font-semibold">Vehicle age (years)
            <input disabled={!enabled} type="number" min={0} max={30} value={age} onChange={(e) => setAge(Number(e.target.value))} className={`${input} disabled:opacity-60`} />
          </label>
          <label className="text-xs font-semibold">Cumulative kilometres
            <input disabled={!enabled} type="number" min={0} value={km} onChange={(e) => setKm(Number(e.target.value))} className={`${input} disabled:opacity-60`} />
          </label>
        </div>
      </section>
      <aside className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
        <h3 className="font-display text-lg font-bold">Indicative annual cost</h3>
        <div className="text-3xl font-extrabold text-cobalt">{formatINR(annual)}</div>
        <p className="text-xs text-muted">Includes routine service and wear items. Excludes tyres, accident repair, insurance and major battery/engine work.</p>
      </aside>
    </div>
    </div>
  );
}

export function InsuranceComparisonClient({ variants, states, defaultState, enabled = true }: {
  variants: Array<{ id: string; label: string }>;
  states: Array<{ code: string; name: string }>;
  /** State of the visitor's selected city. */
  defaultState?: string;
  enabled?: boolean;
}) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [stateCode, setStateCode] = useState(states.find((s) => s.code === defaultState)?.code ?? states[0]?.code ?? "DL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quotes, setQuotes] = useState<Array<{ plan: string; total: number | null; status: string }>>([]);

  const compare = async () => {
    setLoading(true); setError(""); setQuotes([]);
    const plans = [
      { plan: "Comprehensive", type: "COMPREHENSIVE", addons: [] },
      { plan: "Comprehensive + zero dep.", type: "COMPREHENSIVE", addons: ["ZERO_DEP"] },
      { plan: "Third party", type: "THIRD_PARTY", addons: [] },
    ];
    try {
      const rows = await Promise.all(plans.map(async (p) => {
        const res = await fetch("/api/v1/insurance/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vehicle_variant_id: variantId, state_code: stateCode, type: p.type, addons: p.addons }),
        });
        const data = await res.json();
        return { plan: p.plan, total: typeof data.total_paise === "number" ? data.total_paise / 100 : null, status: res.ok ? data.status : "UNAVAILABLE" };
      }));
      setQuotes(rows);
    } catch {
      setError("Insurance provider is currently unavailable.");
    } finally {
      setLoading(false);
    }
  };

  const input = "h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm";
  return (
    <div className="space-y-4">
      {!enabled && <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">Preview mode: insurance comparisons are visible but provider calls are disabled until the provider is enabled.</div>}
      <section className="grid gap-3 rounded-[14px] border border-border bg-surface p-5 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <label className="text-xs font-semibold">Vehicle & variant
          <select disabled={!enabled} value={variantId} onChange={(e) => setVariantId(e.target.value)} className={input + " mt-1 disabled:opacity-60"}><option value="">Select a variant</option>{variants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}</select>
        </label>
        <label className="text-xs font-semibold">Registration state
          <select disabled={!enabled} value={stateCode} onChange={(e) => setStateCode(e.target.value)} className={input + " mt-1 disabled:opacity-60"}>{states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select>
        </label>
        <button type="button" onClick={compare} disabled={!enabled || !variantId || loading} className="h-10 rounded-full bg-cta px-5 text-sm font-bold text-white disabled:opacity-50">
          {loading ? "Checking…" : "Compare"}
        </button>
      </section>
      {error && <p className="text-sm text-danger">{error}</p>}
      {quotes.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {quotes.map((q) => (
            <div key={q.plan} className="rounded-[14px] border border-border bg-surface p-4">
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-cobalt" /><h3 className="font-bold">{q.plan}</h3></div>
              <div className="mt-3 text-xl font-extrabold">{q.total ? formatINR(q.total) : "Unavailable"}</div>
              <div className="mt-1 text-xs text-muted">{q.status === "ESTIMATE" ? "Labelled estimate" : q.status === "QUOTE" ? "Provider quote" : "No verified rate"}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
