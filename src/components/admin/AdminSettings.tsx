"use client";

import React, { useState } from "react";
import type { BudgetSettings, SocialSettings } from "@/lib/settings";

type Status = { kind: "idle" | "saving" | "ok" | "error"; msg?: string };

async function save(key: string, value: unknown): Promise<Status> {
  const res = await fetch("/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { kind: "ok", msg: "Saved — live on the site now." } : { kind: "error", msg: d.error || "Save failed" };
}

function StatusLine({ s }: { s: Status }) {
  if (s.kind === "idle") return null;
  return (
    <p role="status" className={`text-xs font-semibold ${s.kind === "error" ? "text-danger" : s.kind === "ok" ? "text-success" : "text-muted"}`}>
      {s.kind === "saving" ? "Saving…" : s.msg}
    </p>
  );
}

const box = "rounded-[18px] border border-border bg-surface p-5 space-y-4";
const input = "w-full h-10 px-3 rounded-[12px] bg-surface-2 border border-border text-sm";

export function AdminSettings({ budgets, social }: { budgets: BudgetSettings; social: SocialSettings }) {
  const [so, setSo] = useState(social);
  const [ss, setSs] = useState<Status>({ kind: "idle" });
  const [bText, setBText] = useState(JSON.stringify(budgets, null, 2));
  const [bs, setBs] = useState<Status>({ kind: "idle" });

  return (
    <div className="space-y-6">
      {/* Social */}
      <section className={box} aria-labelledby="set-social">
        <h3 id="set-social" className="font-display font-bold text-lg">Social links (footer)</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {(Object.keys(so) as Array<keyof SocialSettings>).map((k) => (
            <label key={k} className="block text-sm">
              <span className="block text-xs font-semibold mb-1 capitalize">{k === "x" ? "X (Twitter)" : k}</span>
              <input className={input} value={so[k] ?? ""} placeholder="https://…" onChange={(e) => setSo({ ...so, [k]: e.target.value || null })} />
            </label>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="h-10 px-5 rounded-full bg-cta text-white text-sm font-semibold"
            onClick={async () => {
              setSs({ kind: "saving" });
              setSs(await save("social", so));
            }}
          >
            Save links
          </button>
          <StatusLine s={ss} />
        </div>
      </section>

      {/* Budget groups */}
      <section className={box} aria-labelledby="set-budgets">
        <h3 id="set-budgets" className="font-display font-bold text-lg">Popular-by-budget groups</h3>
        <p className="text-xs text-muted">
          For each of <code>CAR</code> and <code>BIKE</code>: groups with ex-showroom <code>ranges</code> (several ranges become tabs; <code>max: null</code> = no upper limit) and body{" "}
          <code>pills</code>. A pill&apos;s <code>match</code> can use <code>bodyTypes</code>, <code>segments</code>, <code>excludeBodyTypes</code>, <code>excludeSegments</code> and{" "}
          <code>fuels</code> — all given conditions must hold.
        </p>
        <textarea
          aria-label="Budget groups JSON"
          spellCheck={false}
          value={bText}
          onChange={(e) => setBText(e.target.value)}
          className="w-full h-80 p-3 rounded-[12px] bg-surface-2 border border-border font-mono text-xs leading-relaxed"
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="h-10 px-5 rounded-full bg-cta text-white text-sm font-semibold"
            onClick={async () => {
              let value: unknown;
              try {
                value = JSON.parse(bText);
              } catch (e) {
                setBs({ kind: "error", msg: `Invalid JSON: ${e instanceof Error ? e.message : ""}` });
                return;
              }
              setBs({ kind: "saving" });
              setBs(await save("budgets", value));
            }}
          >
            Validate & save
          </button>
          <StatusLine s={bs} />
        </div>
      </section>
    </div>
  );
}
