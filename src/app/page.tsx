import { Suspense } from "react";
import { getSelectedLocale } from "@/lib/city";
import { getHeroSlides } from "@/lib/hero-slides";
import { t } from "@/lib/i18n";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeShortcuts } from "@/components/home/HomeShortcuts";
import { PanelSkeleton } from "@/components/home/primitives";
import {
  BrandsSection,
  CompareSection,
  FuelSection,
  HomeAdBanner,
  LatestUpdates,
  OffersSection,
  OnRoadBanner,
  PersonalPanel,
  PopularByBudget,
  UpcomingSection,
} from "@/components/home/sections";

export default async function HomePage() {
  const [locale, slides] = await Promise.all([getSelectedLocale(), getHeroSlides()]);

  // Each panel streams independently behind a same-size skeleton (no layout shift).
  const sections: Array<[React.ComponentType<{ locale: typeof locale }>, number]> = [
    [PersonalPanel, 760],
    [PopularByBudget, 620],
    [BrandsSection, 460],
    [OffersSection, 460],
    [UpcomingSection, 500],
    [FuelSection, 460],
    [CompareSection, 420],
    [OnRoadBanner, 180],
    [LatestUpdates, 440],
  ];

  return (
    <div className="pb-6">
      <HomeHero slides={slides} title={t(locale, "findRide")} />
      <div className="container-sv mt-8 md:mt-10 space-y-8 md:space-y-10">
        <Suspense fallback={<PanelSkeleton height={210} />}>
          <HomeShortcuts locale={locale} />
        </Suspense>
        {sections.map(([Section, h], i) => (
          <div key={i} className="space-y-8 md:space-y-10">
            <Suspense fallback={<PanelSkeleton height={h} />}>
              <Section locale={locale} />
            </Suspense>
            {/* Mid-page banner after Offers (index 3) */}
            {i === 3 ? (
              <Suspense fallback={<PanelSkeleton height={168} />}>
                <HomeAdBanner placement="HOME_BANNER_MID" />
              </Suspense>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
