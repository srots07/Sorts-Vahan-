"use client";

import type { HomeCard } from "@/lib/home-data";
import { Rail } from "./Rail";
import { RailItem, VehicleCard } from "./primitives";
import { BreakupButton, Countdown, LeadCta, NotifyButton } from "./widgets";

export type CardFooter = "breakup" | "offers" | "upcoming" | "launched";

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function Footer({ c, kind }: { c: HomeCard; kind: CardFooter }) {
  const full = `${c.brandName} ${c.name}`;
  switch (kind) {
    case "offers":
      return (
        <div className="grid grid-cols-2 gap-2">
          <LeadCta modelId={c.id} modelName={full} kind="ONROAD" source="home-offers" className="h-10 rounded-full border border-border text-xs font-semibold hover:border-accent hover:text-accent">
            Check on-road price
          </LeadCta>
          <LeadCta modelId={c.id} modelName={full} kind="OFFER" source="home-offers" className="h-10 rounded-full bg-cta text-white text-xs font-bold hover:brightness-110">
            Get best offer
          </LeadCta>
        </div>
      );
    case "upcoming":
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            {c.launchDateMs && <span>Expected {fmtDate(c.launchDateMs)}</span>}
            {c.launchDateMs && <Countdown target={c.launchDateMs} />}
          </div>
          <NotifyButton modelId={c.id} modelName={full} />
        </div>
      );
    case "launched":
      return (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">Launched {c.launchDateMs ? fmtDate(c.launchDateMs) : ""}</span>
          <BreakupButton title={full} breakup={c.breakup} variantId={c.variantId} />
        </div>
      );
    default:
      return <BreakupButton title={full} breakup={c.breakup} variantId={c.variantId} />;
  }
}

/**
 * Card rail rendered on the client from compact card data. Tabs pass data (a few hundred bytes
 * per card) instead of pre-rendered markup, which keeps the page payload small.
 */
export function CardRail({ label, cards, footer = "breakup" }: { label: string; cards: HomeCard[]; footer?: CardFooter }) {
  if (cards.length === 0) {
    return <p className="rounded-[18px] border border-dashed border-border px-4 py-10 text-center text-sm text-muted">No models here yet.</p>;
  }
  return (
    <Rail label={label}>
      {cards.map((c) => (
        <RailItem key={c.id} wide>
          <VehicleCard card={c} footer={<Footer c={c} kind={footer} />} />
        </RailItem>
      ))}
    </Rail>
  );
}
