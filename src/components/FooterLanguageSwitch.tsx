"use client";

import { Languages } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/components/shell/LocaleContext";

export function FooterLanguageSwitch({ locale }: { locale: Locale }) {
  const { locale: ctxLocale, switchLocale } = useLocale();
  const active = ctxLocale ?? locale;
  return (
    <div role="group" aria-label="Language" className="inline-flex items-center gap-1 rounded-full border border-border p-1">
      <Languages className="w-4 h-4 mx-1.5 text-accent" aria-hidden="true" />
      {(["en", "hi"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => void switchLocale(l)}
          aria-pressed={active === l}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${active === l ? "bg-accent-soft text-accent" : "hover:text-foreground"}`}
        >
          {l === "en" ? "English" : "हिंदी"}
        </button>
      ))}
    </div>
  );
}
