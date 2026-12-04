"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { t as translateKey, type Locale } from "@/lib/i18n";

type LocaleCtx = {
  locale: Locale;
  t: (key: string) => string;
  switchLocale: (next: Locale) => Promise<void>;
};

const LocaleContext = createContext<LocaleCtx | null>(null);

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [override, setOverride] = useState<{ base: Locale; value: Locale } | null>(null);
  const locale = override && override.base === initialLocale ? override.value : initialLocale;

  const switchLocale = useCallback(
    async (next: Locale) => {
      if (next === locale) return;
      setOverride({ base: initialLocale, value: next });
      await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      }).catch(() => {});
      router.refresh();
    },
    [initialLocale, locale, router]
  );

  const t = useCallback((key: string) => translateKey(locale, key), [locale]);

  return (
    <LocaleContext.Provider value={{ locale, t, switchLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleCtx {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: "en",
      t: (key: string) => translateKey("en", key),
      switchLocale: async () => {},
    };
  }
  return ctx;
}
