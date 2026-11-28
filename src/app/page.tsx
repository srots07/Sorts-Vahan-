import { Suspense } from "react";
import { getSelectedLocale } from "@/lib/city";
import { getHeroSlides } from "@/lib/hero-slides";
import { getSearchFacets } from "@/lib/home-data";
import { t } from "@/lib/i18n";
import { HomeHero } from "@/components/home/HomeHero";
import { PanelSkeleton } from "@/components/home/primitives";
import {
  BrandsSection,
  CompareSection,
  FuelSection,
  LatestUpdates,
  OffersSection,
  OnRoadBanner,
  PersonalPanel,
  PopularByBudget,
  UpcomingSection,
} from "@/components/home/sections";

export default async function HomePage() {
  const [locale, slides, facets] = await Promise.all([getSelectedLocale(), getHeroSlides(), getSearchFacets()]);

  // Each panel streams independently behind a same-size skeleton (no layout shift).
  const sections: Array<[React.ComponentType<{ locale: typeof locale }>, number]> = [
    [PersonalPanel, 760],
    [PopularByBudget, 620],
    [OffersSection, 460],
    [UpcomingSection, 500],
    [FuelSection, 460],
    [CompareSection, 420],
    [BrandsSection, 460],
    [OnRoadBanner, 180],
    [LatestUpdates, 440],
  ];

  return (
    <div className="pb-6">
      <HomeHero slides={slides} facets={facets} title={t(locale, "findRide")} />
      <div className="container-sv mt-6 space-y-6">
        {sections.map(([Section, h], i) => (
          <Suspense key={i} fallback={<PanelSkeleton height={h} />}>
            <Section locale={locale} />
          </Suspense>
        ))}
      </div>
    </div>
  );
}
