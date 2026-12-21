"use client";

import React from "react";
import Link from "next/link";
import { Download, MapPin, Phone } from "lucide-react";
import { AdSlot, type AdData } from "@/components/AdSlot";
import { SmartImage } from "@/components/SmartImage";
import { formatINR } from "@/lib/utils";
import { safeHref } from "@/lib/validation";
import { useLocale } from "@/components/shell/LocaleContext";

export function ModelSidebar({
  modelName,
  brandSlug,
  brochureUrl,
  modelBaseUrl,
  currentCity,
  dealers,
  cityPrices,
  articles,
  sidebarAd,
  onRequestBrochure,
}: {
  modelName: string;
  brandSlug: string;
  brochureUrl: string | null;
  modelBaseUrl: string;
  currentCity: { id: string; name: string; slug: string; state: string };
  dealers: Array<{ id: string; name: string; address: string; phone: string; hours: string }>;
  cityPrices: Array<{ id: string; name: string; slug: string; onRoadMin: number | null; exMin: number | null; note: string | null }>;
  articles: Array<{ id: string; title: string; slug: string; kind: string; coverUrl: string }>;
  sidebarAd: AdData | null;
  onRequestBrochure: () => void;
}) {
  const validBrochure = safeHref(brochureUrl);
  const { t } = useLocale();

  return (
    <aside className="space-y-6">
      {sidebarAd && <AdSlot ad={sidebarAd} page={modelBaseUrl} citySlug={currentCity.slug} />}

      {/* Dealers in City */}
      <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">{t("dealersIn")} {currentCity.name}</h3>
          <Link href={`/dealers/${brandSlug}/${currentCity.slug}`} className="text-xs text-cobalt font-semibold">
            {t("viewAll")}
          </Link>
        </div>
        {dealers.length === 0 ? (
          <p className="text-xs text-muted">Showrooms available across {currentCity.name}. Request a callback for nearest branch.</p>
        ) : (
          dealers.slice(0, 3).map((d) => (
            <div key={d.id} className="rounded-[14px] bg-surface-2 p-3 text-xs space-y-1">
              <div className="font-bold">{d.name}</div>
              <div className="text-muted flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-coral" />
                <span>{d.address}</span>
              </div>
              <div className="text-cobalt font-semibold flex items-center gap-1">
                <Phone className="w-3 h-3" /> {d.phone}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Price in Other Cities */}
      <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
        <h3 className="font-display font-bold text-base">{modelName} {t("priceInOtherCities")}</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="py-1.5 font-semibold">City</th>
              <th scope="col" className="py-1.5 font-semibold text-right">From (on-road)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {cityPrices.map((c) => (
              <tr key={c.id}>
                <td className="py-2">
                  <Link href={`${modelBaseUrl}/price-in-${c.slug}`} className="font-semibold hover:text-accent">
                    {c.name}
                  </Link>
                </td>
                <td className="py-2 text-right tabular-nums">
                  {c.onRoadMin !== null
                    ? formatINR(c.onRoadMin)
                    : c.exMin !== null
                      ? <span className="text-muted" title={c.note ?? undefined}>{formatINR(c.exMin)} ex-showroom</span>
                      : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Model-linked News */}
      {articles.length > 0 && (
        <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
          <h3 className="font-display font-bold text-base">Related Stories</h3>
          {articles.slice(0, 4).map((a) => (
            <Link key={a.id} href={`/news/${a.slug}`} className="flex items-center gap-3 group">
              <SmartImage width={128} height={96} src={a.coverUrl} alt={a.title} className="w-16 h-12 rounded-lg object-cover shrink-0" />
              <span className="text-xs font-semibold group-hover:text-cobalt line-clamp-2">{a.title}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Brochure section (always anchored for the Brochure tab) */}
      <div id="brochure" className="scroll-mt-36">
        {validBrochure ? (
          <a
            href={validBrochure}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-[14px] border border-border bg-surface p-4 flex items-center justify-center gap-2 text-xs font-bold hover:border-cobalt transition"
          >
            <Download className="w-4 h-4 text-cobalt" /> Download {modelName} Brochure
          </a>
        ) : (
          <button
            type="button"
            onClick={onRequestBrochure}
            className="w-full rounded-[14px] border border-border bg-surface p-4 flex items-center justify-center gap-2 text-xs font-bold hover:border-cobalt transition"
          >
            <Download className="w-4 h-4 text-cobalt" /> Request {modelName} Brochure &amp; Spec Sheet
          </button>
        )}
      </div>
    </aside>
  );
}
