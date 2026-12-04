"use client";

import type { HomeCard } from "@/lib/home-data";
import { useLocale } from "@/components/shell/LocaleContext";
import { Rail } from "./Rail";
import { RailItem, VehicleCard } from "./primitives";
import { BreakupButton, Countdown, LeadCta, NotifyButton } from "./widgets";

export type CardFooter = "breakup" | "offers" | "upcoming" | "launched";

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function Footer({ c, kind }: { c: HomeCard; kind: CardFooter }) {
  const { t } = useLocale();
  const full = `${c.brandName} ${c.name}`;
  switch (kind) {
    case "offers":
      return (
        <div className="grid grid-cols-2 gap-2">
          <LeadCta modelId={c.id} modelName={full} kind="ONROAD" source="home-offers" className="h-10 rounded-full border border-border text-xs font-semibold hover:border-accent hover:text-accent">
            {t("checkOnRoadPrice")}
          </LeadCta>
          <LeadCta modelId={c.id} modelName={full} kind="OFFER" source="home-offers" className="h-10 rounded-full bg-cta text-white text-xs font-bold hover:brightness-110">
            {t("getBestOffer")}
          </LeadCta>
        </div>
      );
    case "upcoming":
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            {c.launchDateMs && <span>{t("expectedOn")} {fmtDate(c.launchDateMs)}</span>}
            {c.launchDateMs && <Countdown target={c.launchDateMs} />}
          </div>
          <NotifyButton modelId={c.id} modelName={full} />
        </div>
      );
    case "launched":
      return (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">{t("launchedOn")} {c.launchDateMs ? fmtDate(c.launchDateMs) : ""}</span>
          <BreakupButton title={full} breakup={c.breakup} variantId={c.variantId} />
        </div>
      );
    default:
      return <BreakupButton title={full} breakup={c.breakup} variantId={c.variantId} />;
  }
}

export function CardRail({ label, cards, footer = "breakup" }: { label: string; cards: HomeCard[]; footer?: CardFooter }) {
  const { locale, t } = useLocale();
  if (cards.length === 0) {
    return <p className="rounded-[18px] border border-dashed border-border px-4 py-10 text-center text-sm text-muted">{t("noModelsYet")}</p>;
  }
  return (
    <Rail label={label}>
      {cards.map((c) => (
        <RailItem key={c.id} wide>
          <VehicleCard card={c} locale={locale} footer={<Footer c={c} kind={footer} />} />
        </RailItem>
      ))}
    </Rail>
  );
}
