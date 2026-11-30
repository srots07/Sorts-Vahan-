"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check } from "lucide-react";

/** Saves the current comparison (model keys like "tata-nexon") to the signed-in customer's account. */
export function SaveComparisonButton({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  const save = async () => {
    setState("saving");
    setError("");
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save_comparison", comparisonSlugs: slugs }),
    });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (res.ok) {
      setState("saved");
      return;
    }
    const d = await res.json().catch(() => ({}));
    setError(d.error || "Could not save this comparison.");
    setState("idle");
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={save}
        disabled={state !== "idle"}
        className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 h-10 text-sm font-semibold hover:border-accent disabled:opacity-70"
      >
        {state === "saved" ? <Check className="w-4 h-4 text-success" /> : <Bookmark className="w-4 h-4" />}
        {state === "saved" ? "Saved to your account" : state === "saving" ? "Saving…" : "Save comparison"}
      </button>
      {error && <span className="text-xs font-semibold text-danger">{error}</span>}
    </div>
  );
}
