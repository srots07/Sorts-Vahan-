"use client";

import { MapPin } from "lucide-react";
import { useCityPicker } from "@/components/shell/CityPicker";
import { useLocale } from "@/components/shell/LocaleContext";

/** Popular-city pills for the on-road price banner; "More cities" opens the full picker. */
export function CityQuickPick() {
  const { city, cities, chooseCity, openPicker, pending } = useCityPicker();
  const { t } = useLocale();
  const popular = cities.filter((c) => c.isPopular).slice(0, 7);
  return (
    <div className={`flex flex-wrap gap-2 ${pending ? "opacity-60" : ""}`} role="group" aria-label="Choose city">
      {popular.map((c) => {
        const on = c.slug === city.slug;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => chooseCity(c.slug)}
            aria-pressed={on}
            className={`rounded-full px-4 py-2 text-sm font-semibold border transition ${
              on ? "bg-white text-[#0B1B4D] border-white" : "border-white/30 text-white hover:bg-white/10"
            }`}
          >
            {c.name}
          </button>
        );
      })}
      <button type="button" onClick={openPicker} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold border border-white/30 text-white hover:bg-white/10">
        <MapPin className="w-4 h-4" aria-hidden="true" /> {t("moreCities")}
      </button>
    </div>
  );
}
