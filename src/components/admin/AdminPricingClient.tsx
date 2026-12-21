"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import type { CalculateResponse } from "@/modules/pricing/server/calculate";

export type CoverageCell = { stateCode: string; stateName: string; type: "CAR" | "BIKE"; status: "COMPLETE" | "PARTIAL" | "NONE"; sample: boolean; missing: string[] };
type Rule = {
  id: string;
  component: string;
  stateCode: string | null;
  vehicleType: string | null;
  fuels: string[];
  usage: string;
  conditions: unknown;
  calc: unknown;
  label: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  priority: number;
  sourceTitle: string;
  sourceUrl: string | null;
  notificationNo: string | null;
  isSample: boolean;
  status: "DRAFT" | "ACTIVE" | "RETIRED";
  createdBy: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
};
type Rto = { code: string; name: string; stateCode: string; districtId: string | null; active: boolean; source: string; pins: number };

const COMPONENTS = ["ROAD_TAX", "CESS", "GREEN_TAX", "REGISTRATION", "RC_CARD", "HSRP", "HYPOTHECATION", "TCS", "FASTAG", "OTHER"];
const box = "rounded-[18px] border border-border bg-surface p-5 space-y-4";
const field = "w-full h-10 px-3 rounded-[12px] bg-surface-2 border border-border text-sm";
const btn = "h-10 px-4 rounded-full text-sm font-semibold";
const rupees = (p: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.round(p / 100));

async function call(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data: d };
}

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null;
  return (
    <p role="status" className={`text-xs font-semibold ${m.ok ? "text-success" : "text-danger"}`}>
      {m.text}
    </p>
  );
}

/* ================================================================== */

/** What the signed-in staff member may do here (from RBAC permissions); the APIs enforce the same rules. */
export type PricingMe = {
  id: string;
  canVerify: boolean;
  canViewRules?: boolean;
  canEditRules?: boolean;
  canViewRto?: boolean;
  canEditRto?: boolean;
  canConfirm?: boolean;
};

export function AdminPricingClient(props: {
  me: PricingMe;
  coverage: CoverageCell[];
  states: Array<{ code: string; name: string }>;
  districts: Array<{ id: string; name: string; stateCode: string }>;
  rules: Rule[];
  rtos: Rto[];
  variants: Array<{ id: string; label: string }>;
  confirmed: Array<{ id: string; variantId: string; rtoCode: string | null; total: number | null; at: string }>;
}) {
  const tabs = [
    ["coverage", "Coverage"],
    ["rules", "Rules"],
    ["test", "Test calculator"],
    ["rtos", "RTOs & PIN map"],
    ["import", "XLSX import"],
    ["dealer", "Dealer-confirmed price"],
  ] as const;
  const me = props.me;
  const allowed: Record<(typeof tabs)[number][0], boolean> = {
    coverage: me.canViewRules !== false,
    rules: me.canViewRules !== false,
    test: me.canViewRules !== false,
    rtos: me.canViewRto !== false,
    import: me.canEditRules !== false,
    dealer: me.canConfirm !== false,
  };
  const visibleTabs = tabs.filter(([id]) => allowed[id]);
  const [tab, setTab] = useState(visibleTabs[0]?.[0] ?? "coverage");
  return (
    <div className="space-y-5">
      <div role="tablist" className="flex flex-wrap gap-2">
        {visibleTabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold border ${tab === id ? "border-accent bg-accent-soft text-accent" : "border-border"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "coverage" && <Coverage cells={props.coverage} />}
      {tab === "rules" && <Rules rules={props.rules} states={props.states} me={props.me} />}
      {tab === "test" && <TestCalculator variants={props.variants} states={props.states} rtos={props.rtos} />}
      {tab === "rtos" && <Rtos rtos={props.rtos} states={props.states} districts={props.districts} canEdit={me.canEditRto !== false} />}
      {tab === "import" && <ImportXlsx />}
      {tab === "dealer" && <DealerConfirmed variants={props.variants} rtos={props.rtos} confirmed={props.confirmed} />}
    </div>
  );
}

/* ---------------- Coverage ---------------- */

function Coverage({ cells }: { cells: CoverageCell[] }) {
  const states = [...new Map(cells.map((c) => [c.stateCode, c.stateName])).entries()];
  const cell = (code: string, type: "CAR" | "BIKE") => cells.find((c) => c.stateCode === code && c.type === type)!;
  const tone = (c: CoverageCell) =>
    c.status === "COMPLETE" ? (c.sample ? "bg-warning/15 text-warning" : "bg-success/15 text-success") : c.status === "PARTIAL" ? "bg-warning/15 text-warning" : "bg-danger/10 text-danger";
  const label = (c: CoverageCell) => (c.status === "COMPLETE" ? (c.sample ? "Complete · sample" : "Complete") : c.status === "PARTIAL" ? `Missing ${c.missing.join(", ")}` : "No rules");
  const done = cells.filter((c) => c.status === "COMPLETE" && !c.sample).length;
  return (
    <section className={box} aria-labelledby="cov">
      <h2 id="cov" className="font-display font-bold text-lg">
        Coverage — {done}/{cells.length} state × vehicle-type combinations verified
      </h2>
      <p className="text-xs text-muted">Green: verified rules. Amber: complete but using sample data, or partially covered. Red: prices show ex-showroom only.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-2">State</th>
              <th className="py-2">Cars</th>
              <th className="py-2">Bikes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {states.map(([code, name]) => (
              <tr key={code}>
                <td className="py-2 font-semibold">
                  {name} <span className="text-muted">({code})</span>
                </td>
                {(["CAR", "BIKE"] as const).map((t) => {
                  const c = cell(code, t);
                  return (
                    <td key={t} className="py-2">
                      <span className={`rounded-full px-2.5 py-1 font-semibold ${tone(c)}`}>{label(c)}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ---------------- Rules ---------------- */

const EMPTY_RULE = {
  component: "ROAD_TAX",
  stateCode: "",
  vehicleType: "CAR",
  fuels: "",
  usage: "PRIVATE",
  conditions: "{}",
  calc: '{ "type": "percent", "base": "EX_SHOWROOM", "rate": 0.1 }',
  label: "",
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: "",
  priority: "10",
  sourceTitle: "",
  sourceUrl: "",
  notificationNo: "",
};

function Rules({ rules, states, me }: { rules: Rule[]; states: Array<{ code: string; name: string }>; me: PricingMe }) {
  const router = useRouter();
  const [filterState, setFilterState] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | Rule["status"]>("");
  const [form, setForm] = useState(EMPTY_RULE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const shown = rules.filter((r) => (!filterState || r.stateCode === filterState || (filterState === "NAT" && r.stateCode === null)) && (!filterStatus || r.status === filterStatus));

  const payload = () => {
    try {
      return {
        component: form.component,
        stateCode: form.stateCode || null,
        vehicleType: form.vehicleType || null,
        fuels: form.fuels.split(",").map((f) => f.trim()).filter(Boolean),
        usage: form.usage,
        conditions: JSON.parse(form.conditions || "{}"),
        calc: JSON.parse(form.calc),
        label: form.label || null,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || null,
        priority: Number(form.priority) || 0,
        sourceTitle: form.sourceTitle,
        sourceUrl: form.sourceUrl || null,
        notificationNo: form.notificationNo || null,
      };
    } catch {
      setMsg({ ok: false, text: "Conditions and calc must be valid JSON." });
      return null;
    }
  };

  const save = async () => {
    const p = payload();
    if (!p) return;
    const r = editingId ? await call("/api/admin/pricing/rules", "PATCH", { action: "update", id: editingId, data: p }) : await call("/api/admin/pricing/rules", "POST", p);
    setMsg({ ok: r.ok, text: r.ok ? "Saved as DRAFT — a second admin must verify it." : r.data.error });
    if (r.ok) {
      setForm(EMPTY_RULE);
      setEditingId(null);
      router.refresh();
    }
  };

  const act = async (id: string, action: "verify" | "retire" | "supersede", retireOverlapping = false) => {
    const r = await call("/api/admin/pricing/rules", "PATCH", { action, id, retireOverlapping });
    if (r.status === 409 && r.data.overlapping && confirm(`${r.data.error}\n\nOverlapping rule(s): ${r.data.overlapping.join(", ")}`)) return act(id, action, true);
    setMsg({ ok: r.ok, text: r.ok ? (action === "verify" ? "Verified — now ACTIVE and live." : action === "retire" ? "Retired." : "New DRAFT version created.") : r.data.error });
    if (r.ok) router.refresh();
  };

  const edit = (r: Rule) => {
    setEditingId(r.id);
    setForm({
      component: r.component,
      stateCode: r.stateCode ?? "",
      vehicleType: r.vehicleType ?? "",
      fuels: r.fuels.join(", "),
      usage: r.usage,
      conditions: JSON.stringify(r.conditions ?? {}, null, 1),
      calc: JSON.stringify(r.calc, null, 1),
      label: r.label ?? "",
      effectiveFrom: r.effectiveFrom.slice(0, 10),
      effectiveTo: r.effectiveTo?.slice(0, 10) ?? "",
      priority: String(r.priority),
      sourceTitle: r.sourceTitle,
      sourceUrl: r.sourceUrl ?? "",
      notificationNo: r.notificationNo ?? "",
    });
  };

  const set = (k: keyof typeof EMPTY_RULE) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
      <section className={box} aria-labelledby="rules-list">
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <h2 id="rules-list" className="font-display font-bold text-lg">Rules ({shown.length})</h2>
          <div className="flex gap-2">
            <select aria-label="Filter by state" value={filterState} onChange={(e) => setFilterState(e.target.value)} className={`${field} w-40`}>
              <option value="">All states</option>
              <option value="NAT">National</option>
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <select aria-label="Filter by status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as Rule["status"] | "")} className={`${field} w-32`}>
              <option value="">Any status</option>
              <option>DRAFT</option>
              <option>ACTIVE</option>
              <option>RETIRED</option>
            </select>
          </div>
        </div>
        <Msg m={msg} />
        <ul className="divide-y divide-border">
          {shown.map((r) => (
            <li key={r.id} className="py-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 font-bold ${r.status === "ACTIVE" ? "bg-success/15 text-success" : r.status === "DRAFT" ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted"}`}>{r.status}</span>
                {r.isSample && <span className="rounded px-1.5 py-0.5 font-bold bg-warning/15 text-warning">SAMPLE</span>}
                <strong>{r.stateCode ?? "National"}</strong> · {r.component} · {r.vehicleType ?? "any vehicle"} {r.fuels.length ? `· ${r.fuels.join("/")}` : ""} · p{r.priority}
              </div>
              <code className="block text-[11px] text-muted break-all">{JSON.stringify(r.calc)} {Object.keys((r.conditions as object) ?? {}).length ? `if ${JSON.stringify(r.conditions)}` : ""}</code>
              <div className="text-muted">
                {r.effectiveFrom.slice(0, 10)} → {r.effectiveTo?.slice(0, 10) ?? "open"} · {r.sourceTitle}
                {r.notificationNo ? ` (${r.notificationNo})` : ""}
                {r.verifiedAt ? ` · verified ${r.verifiedAt.slice(0, 10)}` : ""}
              </div>
              <div className="flex gap-2 pt-1">
                {r.status === "DRAFT" && me.canEditRules !== false && (
                  <button className="text-accent font-semibold" onClick={() => edit(r)}>
                    Edit
                  </button>
                )}
                {r.status === "DRAFT" && me.canVerify && r.createdBy !== me.id && (
                  <button className="text-success font-semibold" onClick={() => act(r.id, "verify")}>
                    Verify & activate
                  </button>
                )}
                {r.status === "ACTIVE" && me.canEditRules !== false && (
                  <button className="text-accent font-semibold" onClick={() => act(r.id, "supersede")}>
                    New version
                  </button>
                )}
                {r.status !== "RETIRED" && me.canEditRules !== false && (r.status !== "ACTIVE" || me.canVerify) && (
                  <button className="text-danger font-semibold" onClick={() => confirm("Retire this rule?") && act(r.id, "retire")}>
                    Retire
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {me.canEditRules !== false && (
      <section className={box} aria-labelledby="rule-form">
        <h2 id="rule-form" className="font-display font-bold text-lg">{editingId ? "Edit draft" : "New rule (draft)"}</h2>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="col-span-1">
            Component
            <select className={field} value={form.component} onChange={set("component")}>
              {COMPONENTS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            State (blank = national)
            <select className={field} value={form.stateCode} onChange={set("stateCode")}>
              <option value="">National</option>
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Vehicle type
            <select className={field} value={form.vehicleType} onChange={set("vehicleType")}>
              <option value="">Any</option>
              <option>CAR</option>
              <option>BIKE</option>
            </select>
          </label>
          <label>
            Usage
            <select className={field} value={form.usage} onChange={set("usage")}>
              <option>PRIVATE</option>
              <option>COMMERCIAL</option>
            </select>
          </label>
          <label className="col-span-2">
            Fuels (comma separated, blank = any)
            <input className={field} value={form.fuels} onChange={set("fuels")} placeholder="Electric" />
          </label>
          <label className="col-span-2">
            calc (JSON — amounts in ₹, rates as fractions)
            <textarea className={`${field} h-24 py-2 font-mono text-[11px]`} value={form.calc} onChange={set("calc")} spellCheck={false} />
          </label>
          <label className="col-span-2">
            conditions (JSON)
            <textarea className={`${field} h-16 py-2 font-mono text-[11px]`} value={form.conditions} onChange={set("conditions")} spellCheck={false} placeholder='{"price_gt": 1000000}' />
          </label>
          <label>
            Effective from
            <input type="date" className={field} value={form.effectiveFrom} onChange={set("effectiveFrom")} />
          </label>
          <label>
            Effective to
            <input type="date" className={field} value={form.effectiveTo} onChange={set("effectiveTo")} />
          </label>
          <label>
            Priority
            <input className={field} value={form.priority} onChange={set("priority")} inputMode="numeric" />
          </label>
          <label>
            Display label
            <input className={field} value={form.label} onChange={set("label")} />
          </label>
          <label className="col-span-2">
            Source title (required)
            <input className={field} value={form.sourceTitle} onChange={set("sourceTitle")} placeholder="e.g. State Motor Vehicles Taxation Act, Schedule …" />
          </label>
          <label>
            Source URL
            <input className={field} value={form.sourceUrl} onChange={set("sourceUrl")} />
          </label>
          <label>
            Notification no.
            <input className={field} value={form.notificationNo} onChange={set("notificationNo")} />
          </label>
        </div>
        <div className="flex gap-2">
          <button className={`${btn} bg-cta text-white`} onClick={save}>
            {editingId ? "Save draft" : "Create draft"}
          </button>
          {editingId && (
            <button
              className={`${btn} border border-border`}
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_RULE);
              }}
            >
              Cancel
            </button>
          )}
        </div>
        <details className="text-[11px] text-muted">
          <summary className="cursor-pointer font-semibold">calc examples</summary>
          <pre className="whitespace-pre-wrap">{`{"type":"percent","base":"EX_SHOWROOM","rate":0.12}
{"type":"slab","base":"EX_SHOWROOM","mode":"WHOLE","slabs":[{"upTo":1000000,"rate":0.12},{"upTo":null,"rate":0.14}]}
{"type":"fixed","amount":600}
{"type":"cc_slab","slabs":[{"upTo":150,"amount":300},{"upTo":null,"amount":500}]}
{"type":"gvw_slab","period":"ANNUAL","slabs":[{"upTo":3000,"amount":1000},{"upTo":null,"perStep":850}]}
{"type":"percent_of_component","component":"ROAD_TAX","rate":0.1}
{"type":"exempt"}`}</pre>
        </details>
      </section>
      )}
    </div>
  );
}

/* ---------------- Test calculator ---------------- */

function TestCalculator({ variants, states, rtos }: { variants: Array<{ id: string; label: string }>; states: Array<{ code: string; name: string }>; rtos: Rto[] }) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [stateCode, setStateCode] = useState("AP");
  const [rtoCode, setRtoCode] = useState("");
  const [res, setRes] = useState<CalculateResponse | null>(null);
  const [err, setErr] = useState("");
  const stateRtos = rtos.filter((r) => r.stateCode === stateCode);
  const run = async () => {
    setErr("");
    const r = await call("/api/v1/pricing/on-road/calculate", "POST", {
      vehicle_variant_id: variantId,
      registration_location: { state_code: stateCode, ...(rtoCode ? { rto_code: rtoCode } : {}) },
      snapshot: false,
    });
    if (!r.ok) {
      setRes(null);
      setErr(r.data.error);
    } else setRes(r.data);
  };
  return (
    <section className={box} aria-labelledby="tc">
      <h2 id="tc" className="font-display font-bold text-lg">Test calculator</h2>
      <div className="grid sm:grid-cols-[2fr_1fr_1fr_auto] gap-2 items-end text-xs">
        <label>
          Variant
          <select className={field} value={variantId} onChange={(e) => setVariantId(e.target.value)}>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          State
          <select
            className={field}
            value={stateCode}
            onChange={(e) => {
              setStateCode(e.target.value);
              setRtoCode("");
            }}
          >
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          RTO
          <select className={field} value={rtoCode} onChange={(e) => setRtoCode(e.target.value)}>
            <option value="">Any</option>
            {stateRtos.map((r) => (
              <option key={r.code} value={r.code}>
                {r.code}
              </option>
            ))}
          </select>
        </label>
        <button className={`${btn} bg-cta text-white`} onClick={run}>
          Calculate
        </button>
      </div>
      {err && <p className="text-xs text-danger">{err}</p>}
      {res && (
        <div className="space-y-2 text-xs">
          <p>
            <strong>{res.status}</strong>
            {res.uses_sample_data ? " · uses sample data" : ""} · total {res.total_paise === null ? "—" : rupees(res.total_paise)}
            {res.missing.length ? ` · missing: ${res.missing.join(", ")}` : ""}
          </p>
          {res.errors.map((e) => (
            <p key={e} className="text-danger">
              {e}
            </p>
          ))}
          <table className="w-full">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1">Line</th>
                <th>Amount</th>
                <th>Rule fired</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {res.lines.map((l, i) => (
                <tr key={i}>
                  <td className="py-1.5">{l.label}</td>
                  <td className="tabular-nums">{rupees(l.amount_paise)}</td>
                  <td>
                    <code>{l.rule_id ?? "—"}</code>
                  </td>
                  <td className="text-muted">
                    {l.source_title}
                    {l.status === "SAMPLE" ? " (sample)" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------------- RTOs ---------------- */

function Rtos({ rtos, states, districts, canEdit = true }: { rtos: Rto[]; states: Array<{ code: string; name: string }>; districts: Array<{ id: string; name: string; stateCode: string }>; canEdit?: boolean }) {
  const router = useRouter();
  const [stateCode, setStateCode] = useState("AP");
  const [form, setForm] = useState({ code: "", name: "", districtId: "", active: true });
  const [map, setMap] = useState({ pin: "", rtoCode: "", isDefault: true });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const list = rtos.filter((r) => r.stateCode === stateCode);
  const stateDistricts = useMemo(() => districts.filter((d) => d.stateCode === stateCode), [districts, stateCode]);

  const saveRto = async () => {
    const r = await call("/api/admin/pricing/rtos", "POST", { ...form, code: form.code.toUpperCase(), stateCode, districtId: form.districtId || null });
    setMsg({ ok: r.ok, text: r.ok ? "RTO saved." : r.data.error });
    if (r.ok) router.refresh();
  };
  const saveMap = async (remove = false) => {
    const r = await call("/api/admin/pricing/rtos", "PATCH", { ...map, rtoCode: map.rtoCode.toUpperCase(), remove });
    setMsg({ ok: r.ok, text: r.ok ? (remove ? "Link removed." : "PIN linked.") : r.data.error });
    if (r.ok) router.refresh();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={box} aria-labelledby="rto-list">
        <div className="flex items-center justify-between gap-2">
          <h2 id="rto-list" className="font-display font-bold text-lg">RTO offices</h2>
          <select aria-label="State" className={`${field} w-48`} value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        {list.length === 0 && <p className="text-xs text-muted">No RTOs yet for this state.</p>}
        <ul className="divide-y divide-border text-xs">
          {list.map((r) => (
            <li key={r.code} className="py-2 flex justify-between gap-2">
              <span>
                <strong>{r.code}</strong> · {r.name} {!r.active && <em className="text-danger">(inactive)</em>}
                <span className="block text-muted">
                  {r.pins} PINs · {r.source}
                </span>
              </span>
              <button className="text-accent font-semibold" onClick={() => setForm({ code: r.code, name: r.name, districtId: r.districtId ?? "", active: r.active })}>
                Edit
              </button>
            </li>
          ))}
        </ul>
      </section>
      {canEdit && (
      <section className={box} aria-labelledby="rto-form">
        <h2 id="rto-form" className="font-display font-bold text-lg">Add / edit RTO</h2>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label>
            Code
            <input className={field} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder={`${stateCode}04`} />
          </label>
          <label>
            Name
            <input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="col-span-2">
            District
            <select className={field} value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value })}>
              <option value="">—</option>
              {stateDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 col-span-2">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active
          </label>
        </div>
        <button className={`${btn} bg-cta text-white`} onClick={saveRto}>
          Save RTO
        </button>
        <h3 className="font-display font-bold pt-2">PIN → RTO</h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label>
            PIN
            <input className={field} value={map.pin} onChange={(e) => setMap({ ...map, pin: e.target.value.replace(/\D/g, "") })} maxLength={6} />
          </label>
          <label>
            RTO code
            <input className={field} value={map.rtoCode} onChange={(e) => setMap({ ...map, rtoCode: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 col-span-2">
            <input type="checkbox" checked={map.isDefault} onChange={(e) => setMap({ ...map, isDefault: e.target.checked })} /> Default RTO for this PIN
          </label>
        </div>
        <div className="flex gap-2">
          <button className={`${btn} bg-cta text-white`} onClick={() => saveMap(false)}>
            Link
          </button>
          <button className={`${btn} border border-border`} onClick={() => saveMap(true)}>
            Remove link
          </button>
        </div>
        <Msg m={msg} />
      </section>
      )}
    </div>
  );
}

/* ---------------- XLSX import ---------------- */

function ImportXlsx() {
  const router = useRouter();
  const [kind, setKind] = useState<"ex_showroom" | "rules">("ex_showroom");
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [preview, setPreview] = useState<{ preview: Array<Record<string, unknown>>; errors: number; applied: boolean } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const template = () => {
    const sheet =
      kind === "ex_showroom"
        ? [{ variant_id: "", state_code: "", price_rupees: 0, effective_from: "2026-12-01", source: "Manufacturer price list", source_url: "" }]
        : [
            {
              component: "ROAD_TAX",
              state_code: "AP",
              vehicle_type: "CAR",
              fuels: "",
              usage: "PRIVATE",
              conditions_json: "{}",
              calc_json: '{"type":"percent","base":"EX_SHOWROOM","rate":0.12}',
              effective_from: "2026-12-01",
              effective_to: "",
              priority: 10,
              label: "",
              source_title: "",
              source_url: "",
              notification_no: "",
            },
          ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet), "import");
    XLSX.writeFile(wb, `sorts-vahan-${kind}-template.xlsx`);
  };

  const onFile = async (f: File) => {
    const wb = XLSX.read(await f.arrayBuffer(), { cellDates: false });
    const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
    setRows(data);
    setPreview(null);
    const r = await call("/api/admin/pricing/import", "POST", { kind, rows: data, apply: false });
    if (r.ok) setPreview(r.data);
    else setMsg({ ok: false, text: r.data.error });
  };

  const apply = async () => {
    if (!rows) return;
    const r = await call("/api/admin/pricing/import", "POST", { kind, rows, apply: true });
    setPreview(r.ok ? r.data : preview);
    setMsg({ ok: r.ok && r.data.applied, text: r.ok && r.data.applied ? (kind === "rules" ? "Imported as DRAFT rules — verify them in Rules." : "Prices imported and live.") : r.data.error ?? "Fix the errors first." });
    if (r.ok) router.refresh();
  };

  return (
    <section className={box} aria-labelledby="imp">
      <h2 id="imp" className="font-display font-bold text-lg">Bulk import from XLSX</h2>
      <div className="flex flex-wrap gap-2 items-center text-xs">
        <select aria-label="Import type" className={`${field} w-56`} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="ex_showroom">Ex-showroom prices</option>
          <option value="rules">Pricing rules (as drafts)</option>
        </select>
        <button className={`${btn} border border-border`} onClick={template}>
          Download template
        </button>
        <input type="file" accept=".xlsx,.xls,.csv" aria-label="Upload XLSX" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      </div>
      {preview && (
        <div className="space-y-2">
          <p className="text-xs">
            {preview.preview.length} rows · <strong className={preview.errors ? "text-danger" : "text-success"}>{preview.errors} errors</strong>
            {preview.applied ? " · applied" : " · preview (nothing saved yet)"}
          </p>
          <div className="max-h-80 overflow-auto rounded-[12px] border border-border">
            <table className="w-full text-[11px]">
              <thead className="sticky top-0 bg-surface-2">
                <tr>
                  {Object.keys(preview.preview[0] ?? {}).map((k) => (
                    <th key={k} className="text-left p-2">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {preview.preview.map((p, i) => (
                  <tr key={i} className={p.error ? "bg-danger/10" : ""}>
                    {Object.keys(preview.preview[0] ?? {}).map((k) => (
                      <td key={k} className="p-2">
                        {String(p[k] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!preview.applied && (
            <button className={`${btn} bg-cta text-white disabled:opacity-50`} disabled={preview.errors > 0} onClick={apply}>
              Apply {preview.preview.length} rows
            </button>
          )}
        </div>
      )}
      <Msg m={msg} />
    </section>
  );
}

/* ---------------- Dealer-confirmed ---------------- */

function DealerConfirmed({ variants, rtos, confirmed }: { variants: Array<{ id: string; label: string }>; rtos: Rto[]; confirmed: Array<{ id: string; variantId: string; rtoCode: string | null; total: number | null; at: string }> }) {
  const router = useRouter();
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [rtoCode, setRtoCode] = useState(rtos[0]?.code ?? "");
  const [dealer, setDealer] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState([
    { label: "Ex-showroom", amount: "" },
    { label: "Road tax", amount: "" },
    { label: "Registration & fees", amount: "" },
    { label: "Insurance", amount: "" },
  ]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const total = lines.reduce((t, l) => t + (Number(l.amount) || 0), 0);
  const label = (id: string) => variants.find((v) => v.id === id)?.label ?? id;

  const save = async () => {
    const r = await call("/api/admin/pricing/dealer-confirmed", "POST", {
      variant_id: variantId,
      rto_code: rtoCode,
      dealer_name: dealer,
      quote_date: date,
      lines: lines.filter((l) => l.label && l.amount !== "").map((l) => ({ label: l.label, amount_rupees: Number(l.amount) })),
    });
    setMsg({ ok: r.ok, text: r.ok ? `Saved — shown as “Dealer confirmed” for 30 days.` : r.data.error });
    if (r.ok) router.refresh();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={box} aria-labelledby="dc">
        <h2 id="dc" className="font-display font-bold text-lg">Enter a dealer-confirmed price</h2>
        <div className="grid gap-2 text-xs">
          <label>
            Variant
            <select className={field} value={variantId} onChange={(e) => setVariantId(e.target.value)}>
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label>
              RTO
              <select className={field} value={rtoCode} onChange={(e) => setRtoCode(e.target.value)}>
                {rtos.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dealer
              <input className={field} value={dealer} onChange={(e) => setDealer(e.target.value)} />
            </label>
            <label>
              Quote date
              <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_140px] gap-2">
              <input aria-label="Line label" className={field} value={l.label} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <input aria-label="Amount in rupees" className={field} inputMode="numeric" value={l.amount} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: e.target.value.replace(/[^\d.]/g, "") } : x)))} />
            </div>
          ))}
          <button className="text-accent font-semibold text-left" onClick={() => setLines([...lines, { label: "", amount: "" }])}>
            + Add line
          </button>
          <p className="font-semibold">Total: {rupees(total * 100)}</p>
        </div>
        <button className={`${btn} bg-cta text-white`} onClick={save}>
          Save dealer quote
        </button>
        <Msg m={msg} />
      </section>
      <section className={box} aria-labelledby="dc-recent">
        <h2 id="dc-recent" className="font-display font-bold text-lg">Recent dealer-confirmed prices</h2>
        {confirmed.length === 0 && <p className="text-xs text-muted">None yet.</p>}
        <ul className="divide-y divide-border text-xs">
          {confirmed.map((c) => (
            <li key={c.id} className="py-2">
              <strong>{label(c.variantId)}</strong> · {c.rtoCode} · {c.total !== null ? rupees(c.total * 100) : "—"} · {c.at.slice(0, 10)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
