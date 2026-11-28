"use client";

import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export function FooterLanguageSwitch({ locale }: { locale: Locale }) {
  const router = useRouter();
  const set = async (next: Locale) => {
    if (next === locale) return;
    await fetch("/api/locale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: next }) });
    router.refresh();
  };
  return (
    <div role="group" aria-label="Language" className="inline-flex items-center gap-1 rounded-full border border-border p-1">
      <Languages className="w-4 h-4 mx-1.5 text-accent" aria-hidden="true" />
      {(["en", "hi"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={locale === l}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${locale === l ? "bg-accent-soft text-accent" : "hover:text-foreground"}`}
        >
          {l === "en" ? "English" : "हिंदी"}
        </button>
      ))}
    </div>
  );
}
