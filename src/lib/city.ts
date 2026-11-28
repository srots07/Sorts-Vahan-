import { cookies } from "next/headers";
import type { Locale } from "./i18n";

export const CITY_COOKIE = "gh_city";
export const LOCALE_COOKIE = "gh_locale";
export const DEFAULT_CITY_SLUG = "mumbai";

export async function getSelectedCitySlug(): Promise<string> {
  const store = await cookies();
  return store.get(CITY_COOKIE)?.value || DEFAULT_CITY_SLUG;
}

export async function getSelectedLocale(): Promise<Locale> {
  const store = await cookies();
  const val = store.get(LOCALE_COOKIE)?.value;
  return val === "hi" ? "hi" : "en";
}

