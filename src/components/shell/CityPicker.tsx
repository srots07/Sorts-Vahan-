"use client";

import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import { useLocale } from "./LocaleContext";

export type PickerCity = { id: string; name: string; slug: string; state: string; stateCode?: string | null; isPopular: boolean };
export type Registration = { stateCode: string; stateName: string; pin: string | null; rto: { code: string; name: string } | null };

type Ctx = {
  city: PickerCity;
  cities: PickerCity[];
  registration: Registration;
  openPicker: () => void;
  chooseCity: (slug: string) => void;
  pending: boolean;
};
const CityPickerContext = createContext<Ctx | null>(null);

export function useCityPicker() {
  const ctx = useContext(CityPickerContext);
  if (!ctx) throw new Error("useCityPicker must be used inside <CityPickerProvider>");
  return ctx;
}

async function saveLocation(body: { city_slug: string; pin?: string | null; rto_code?: string | null }) {
  const res = await fetch("/api/v1/locations/select", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Could not save location");
}

/**
 * One registration-location picker for the whole site. Saving writes the cookies (and the user
 * profile) and refreshes server components, so every on-road price re-renders for that state/RTO.
 */
export function CityPickerProvider({
  cities,
  current,
  registration,
  children,
}: {
  cities: PickerCity[];
  current: PickerCity;
  registration: Registration;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const commit = useCallback(
    async (body: { city_slug: string; pin?: string | null; rto_code?: string | null }) => {
      await saveLocation(body);
      setOpen(false);
      startTransition(() => router.refresh());
    },
    [router]
  );

  const value = useMemo(
    () => ({
      city: current,
      cities,
      registration,
      openPicker: () => setOpen(true),
      chooseCity: (slug: string) => void commit({ city_slug: slug }).catch(() => {}),
      pending,
    }),
    [current, cities, registration, pending, commit]
  );

  return (
    <CityPickerContext.Provider value={value}>
      {children}
      {open && <LocationDialog popular={cities.filter((c) => c.isPopular)} current={current} registration={registration} onClose={() => setOpen(false)} onSave={commit} />}
    </CityPickerContext.Provider>
  );
}

type StateRow = { code: string; name: string; has_pricing: boolean };
type CityRow = { id: string; name: string; slug: string; is_popular: boolean };
type RtoRow = { code: string; name: string; mapped?: boolean; is_default?: boolean };

function LocationDialog({
  popular,
  current,
  registration,
  onClose,
  onSave,
}: {
  popular: PickerCity[];
  current: PickerCity;
  registration: Registration;
  onClose: () => void;
  onSave: (b: { city_slug: string; pin?: string | null; rto_code?: string | null }) => Promise<void>;
}) {
  const titleId = useId();
  const { t } = useLocale();
  const pinRef = useRef<HTMLInputElement>(null);
  const [states, setStates] = useState<StateRow[]>([]);
  const [stateCode, setStateCode] = useState(registration.stateCode);
  const [cities, setCities] = useState<CityRow[]>([]);
  const [citySlug, setCitySlug] = useState(current.slug);
  const [cityFilter, setCityFilter] = useState("");
  const [rtos, setRtos] = useState<RtoRow[]>([]);
  const [rtoCode, setRtoCode] = useState<string | null>(registration.rto?.code ?? null);
  const [pin, setPin] = useState(registration.pin ?? "");
  const [pinInfo, setPinInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "pin" | "geo" | "save">(null);
  const [error, setError] = useState("");
  const [suggestion, setSuggestion] = useState<string | null>(null);

  useEffect(() => {
    pinRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    fetch("/api/v1/locations/states")
      .then((r) => r.json())
      .then((d) => setStates(d.states ?? []))
      .catch(() => {});
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Cities + RTOs for the chosen state.
  useEffect(() => {
    if (!stateCode) return;
    const ctrl = new AbortController();
    Promise.all([
      fetch(`/api/v1/locations/cities?state=${stateCode}`, { signal: ctrl.signal }).then((r) => r.json()),
      fetch(`/api/v1/locations/rtos?state=${stateCode}${/^\d{6}$/.test(pin) ? `&pin=${pin}` : ""}`, { signal: ctrl.signal }).then((r) => r.json()),
    ])
      .then(([c, r]) => {
        setCities(c.cities ?? []);
        setRtos(r.rtos ?? []);
      })
      .catch(() => {});
    return () => ctrl.abort();
    // pin intentionally excluded: PIN lookup sets RTO candidates itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateCode]);

  const lookupPin = async () => {
    setError("");
    setPinInfo(null);
    if (!/^\d{6}$/.test(pin)) return setError("Enter a 6-digit PIN code.");
    setBusy("pin");
    try {
      const res = await fetch(`/api/v1/locations/pincodes/${pin}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "PIN not found");
      setStateCode(d.state.code);
      if (d.city) setCitySlug(d.city.slug);
      setRtos(d.rto_candidates ?? []);
      const def = (d.rto_candidates ?? []).find((r: RtoRow) => r.is_default) ?? null;
      setRtoCode(def?.code ?? null);
      setPinInfo(`${d.district.name}, ${d.state.name}${d.rto_candidates?.length ? "" : " — no RTO on file yet for this area"}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "PIN lookup failed");
    } finally {
      setBusy(null);
    }
  };

  const suggestFromGeo = () => {
    setError("");
    if (!navigator.geolocation) return setError("Location is not available in this browser.");
    setBusy("geo");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(`/api/v1/locations/nearest?lat=${pos.coords.latitude.toFixed(4)}&lng=${pos.coords.longitude.toFixed(4)}`);
          const d = await res.json();
          if (!res.ok) throw new Error(d.error || "No nearby city found");
          if (d.city) {
            setStateCode(d.city.stateCode);
            setCitySlug(d.city.slug);
            setSuggestion(`Suggested: ${d.city.name}. Confirm it's where you'll register the vehicle.`);
          }
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not suggest a city");
        } finally {
          setBusy(null);
        }
      },
      () => {
        setBusy(null);
        setError("Location permission was not granted.");
      },
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  const save = async () => {
    setError("");
    if (!citySlug) return setError("Choose a city.");
    setBusy("save");
    try {
      await onSave({ city_slug: citySlug, pin: /^\d{6}$/.test(pin) ? pin : null, rto_code: rtoCode });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
      setBusy(null);
    }
  };

  const filteredCities = cities.filter((c) => !cityFilter.trim() || c.name.toLowerCase().includes(cityFilter.trim().toLowerCase()));
  const stateRow = states.find((s) => s.code === stateCode);
  const field = "w-full h-11 px-3 rounded-[12px] bg-surface-2 border border-border text-sm";

  return (
    <div className="fixed inset-0 z-[80] bg-black/60 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full sm:max-w-xl rounded-t-[24px] sm:rounded-[24px] bg-surface border border-border p-5 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display font-bold text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5 text-accent" aria-hidden="true" /> {t("whereRegister")}
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-2" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-muted mt-1">On-road prices use the road tax, registration and insurance rules of the place you register in.</p>

        <div className="mt-4 overflow-y-auto space-y-5 -mx-2 px-2 py-1">
          {/* PIN lookup */}
          <div className="space-y-2">
            <label htmlFor={`${titleId}-pin`} className="text-xs font-bold uppercase tracking-wider text-muted">
              {t("pinCodeLabel")}
            </label>
            <div className="flex gap-3">
              <input
                id={`${titleId}-pin`}
                ref={pinRef}
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && lookupPin()}
                placeholder="e.g. 516001"
                className={field}
              />
              <button type="button" onClick={lookupPin} disabled={busy !== null} className="h-11 px-4 rounded-full bg-cta text-white text-sm font-semibold shrink-0 inline-flex items-center gap-1.5 disabled:opacity-60">
                {busy === "pin" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} {t("lookUp")}
              </button>
            </div>
            {pinInfo && <p className="text-xs text-success font-medium">{pinInfo}</p>}
            <button type="button" onClick={suggestFromGeo} disabled={busy !== null} className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent disabled:opacity-60">
              {busy === "geo" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />} {t("suggestGeo")}
            </button>
            {suggestion && <p className="text-xs text-muted">{suggestion}</p>}
          </div>

          {/* State → city */}
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">{t("stateLabel")}</span>
              <select
                value={stateCode}
                onChange={(e) => {
                  setStateCode(e.target.value);
                  setCitySlug("");
                  setRtoCode(null);
                  setPinInfo(null);
                }}
                className={field}
              >
                {states.length === 0 && <option value={stateCode}>{registration.stateName}</option>}
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                    {s.has_pricing ? "" : " (prices coming soon)"}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">{t("rtoOptional")}</span>
              <select value={rtoCode ?? ""} onChange={(e) => setRtoCode(e.target.value || null)} className={field}>
                <option value="">Not sure / any RTO in the state</option>
                {rtos.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code} · {r.name}
                    {r.is_default ? " (for this PIN)" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {stateRow && !stateRow.has_pricing && (
            <p className="text-xs text-warning">On-road rules for {stateRow.name} are not available yet — we&apos;ll show ex-showroom prices.</p>
          )}

          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-muted">{t("cityLabel")}</span>
            <input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder="Filter cities" aria-label="Filter cities" className={field} />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto -m-1.5 p-1.5">
              {(filteredCities.length ? filteredCities : popular.map((p) => ({ id: p.id, name: p.name, slug: p.slug, is_popular: true }))).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCitySlug(c.slug)}
                  aria-pressed={c.slug === citySlug}
                  className={`text-left rounded-[14px] px-3 py-2 border text-sm font-semibold ${c.slug === citySlug ? "border-accent bg-accent-soft text-accent" : "border-border hover:border-accent/60"}`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {popular.slice(0, 4).map((c) => (
              <button key={c.id} type="button" onClick={() => onSave({ city_slug: c.slug })} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-accent">
                {c.name}
              </button>
            ))}
          </div>
          <button type="button" onClick={save} disabled={busy !== null} className="h-11 px-6 rounded-full bg-cta text-white text-sm font-bold disabled:opacity-60 shrink-0">
            {busy === "save" ? t("saving") : t("saveLocation")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Inline "Kochi ✏"-style trigger used across the site. */
export function CityLink({ className = "", variant = "dotted" }: { className?: string; variant?: "dotted" | "pencil" }) {
  const { city, registration, openPicker, pending } = useCityPicker();
  const label = registration.rto ? `${city.name} · ${registration.rto.code}` : city.name;
  return (
    <button
      type="button"
      onClick={openPicker}
      aria-label={`Change registration location, current: ${label}`}
      className={`inline-flex items-center gap-1 font-semibold text-accent ${pending ? "opacity-60" : ""} ${className}`}
    >
      {variant === "dotted" ? (
        <>
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <span className="link-dotted">{label}</span>
        </>
      ) : (
        <>
          <span className="underline underline-offset-4 decoration-dotted">{label}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </>
      )}
    </button>
  );
}
