import Link from "next/link";
import { IndianRupee, Scale, Zap } from "lucide-react";
import { getHomeContext } from "@/lib/home-data";
import { t, type Locale } from "@/lib/i18n";

const TOOLS = [
  { href: "/new-cars", label: "toolPrice", hint: "toolPriceHint", Icon: IndianRupee },
  { href: "/compare", label: "toolCompare", hint: "toolCompareHint", Icon: Scale },
  { href: "/electric", label: "toolElectric", hint: "toolElectricHint", Icon: Zap },
];

const BUDGETS = [5, 10, 15, 20];

/** Tools and budget shortcuts under the search card. The counts come from the live catalogue. */
export async function HomeShortcuts({ locale }: { locale: Locale }) {
  const { catalog } = await getHomeContext();
  const launched = catalog.filter((m) => m.status === "LAUNCHED");
  const models = launched.length;
  const brands = new Set(launched.map((m) => m.brandId)).size;

  return (
    <section aria-label={t(locale, "quickTools")} className="space-y-4">
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {TOOLS.map(({ href, label, hint, Icon }) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col items-center gap-2 rounded-[14px] border border-border bg-surface p-3 sm:p-4 text-center transition hover:border-cobalt motion-safe:hover:-translate-y-1">
              <span className="h-11 w-11 rounded-full bg-cobalt/10 text-cobalt inline-flex items-center justify-center group-hover:bg-cobalt group-hover:text-white transition">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="font-display font-bold text-xs sm:text-sm leading-tight">{t(locale, label)}</span>
              <span className="hidden sm:block text-xs text-muted">{t(locale, hint)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="text-muted">{t(locale, "carsByBudget")}</span>
          {BUDGETS.map((lakh) => (
            <Link key={lakh} href={`/cars-under-${lakh}-lakh`} className="rounded-full border border-border bg-surface px-3.5 py-2 hover:border-cobalt hover:text-cobalt transition">
              {t(locale, "under")} ₹{lakh} {t(locale, "lakh")}
            </Link>
          ))}
        </div>
        {models > 0 && (
          <p className="text-xs text-muted">
            <strong className="text-foreground">{models.toLocaleString("en-IN")}</strong> {t(locale, "modelsLabel")} ·{" "}
            <strong className="text-foreground">{brands}</strong> {t(locale, "brandsLabel")}
          </p>
        )}
      </div>
    </section>
  );
}
