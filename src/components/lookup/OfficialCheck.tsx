"use client";

import Link from "next/link";
import React, { useId, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { isValidPlate, normalisePlate, PLATE_HINT } from "@/modules/lookup/plate";

const COPY = {
  vehicle: {
    title: "Vehicle check",
    intro: "Check registration details on the government's Parivahan website.",
    site: { href: "https://parivahan.gov.in/", name: "Parivahan" },
    find: "On Parivahan, open the vehicle details service.",
    other: { href: "/challan-check", label: "Check challans instead" },
  },
  challan: {
    title: "All India challan check",
    intro: "Check and pay traffic challans on the government's e-Challan website.",
    site: { href: "https://echallan.parivahan.nic.in/challan/challan-services", name: "e-Challan" },
    find: "On e-Challan, choose Check Pending Challan Status.",
    older: { href: "https://echallan.parivahan.gov.in/index/accused-challan", label: "State not covered there? Try the older e-Challan site" },
    other: { href: "/vehicle-check", label: "Check vehicle details instead" },
  },
} as const;

export function OfficialCheck({ kind }: { kind: keyof typeof COPY }) {
  const copy = COPY[kind];
  const inputId = useId();
  const [plate, setPlate] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const copyNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalisePlate(plate);
    if (!isValidPlate(clean)) return setMessage({ text: PLATE_HINT, ok: false });
    try {
      await navigator.clipboard.writeText(clean);
      setMessage({ text: `${clean} copied. Paste it on the official site.`, ok: true });
    } catch {
      setMessage({ text: `Could not copy. Type ${clean} on the official site.`, ok: false });
    }
  };

  return (
    <div className="container-sv py-8 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase text-cobalt">Vehicle services</span>
        <h1 className="mt-1 font-display text-3xl font-extrabold">{copy.title}</h1>
        <p className="mt-2 text-sm text-muted">{copy.intro}</p>
      </div>

      <form onSubmit={copyNumber} noValidate className="rounded-[18px] border border-border bg-surface p-4 sm:p-6">
        <label htmlFor={inputId} className="text-sm font-semibold">
          Vehicle registration number
        </label>
        <div className="mt-2 flex flex-col sm:flex-row gap-2">
          <input
            id={inputId}
            value={plate}
            onChange={(e) => {
              setPlate(e.target.value.toUpperCase());
              setMessage(null);
            }}
            placeholder="AP39AB1234"
            maxLength={16}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="h-12 w-full sm:flex-1 min-w-0 shrink-0 sm:shrink rounded-[12px] border border-border bg-surface-2 px-4 text-lg font-bold tracking-wider uppercase"
          />
          <button type="submit" className="h-12 px-6 rounded-full border border-border bg-surface-2 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:border-accent">
            <Copy className="w-4 h-4" aria-hidden="true" /> Copy number
          </button>
          <a href={copy.site.href} target="_blank" rel="noopener noreferrer" className="h-12 px-6 rounded-full bg-cta text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-110">
            Open {copy.site.name} <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
        <p aria-live="polite" className={`mt-3 text-sm empty:mt-0 ${message?.ok ? "text-success" : "text-danger"}`}>
          {message?.text}
        </p>
      </form>

      <section className="rounded-[18px] border border-border bg-surface p-4 sm:p-6">
        <h2 className="font-display text-lg font-bold">How to check</h2>
        <ol className="mt-3 list-decimal pl-5 space-y-1 text-sm">
          <li>Enter your number and press Copy number.</li>
          <li>Press Open {copy.site.name}. It opens in a new tab.</li>
          <li>{copy.find}</li>
          <li>Paste the number and complete any verification the site asks for.</li>
        </ol>
        <p className="mt-3 text-xs text-muted">
          Results come from the government website, not from Sorts Vahan. We do not store the number you type.
        </p>
      </section>

      {"older" in copy && (
        <a href={copy.older.href} target="_blank" rel="noopener noreferrer" className="block text-sm text-accent hover:underline">
          {copy.older.label}
        </a>
      )}

      <Link href={copy.other.href} className="inline-block text-sm font-semibold text-accent hover:underline">
        {copy.other.label}
      </Link>
    </div>
  );
}
