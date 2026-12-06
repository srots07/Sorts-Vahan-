import { Suspense } from "react";
import { getSelectedLocale } from "@/lib/city";
import { getHeroSlides } from "@/lib/hero-slides";
import { t } from "@/lib/i18n";
import { HomeHero } from "@/components/home/HomeHero";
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
      <HomeHero slides={slides} title={t(locale, "findRide")} />
      <div className="container-sv mt-6 space-y-6">
        <Suspense fallback={<PanelSkeleton height={168} />}>
          <HomeAdBanner placement="HOME_BANNER_TOP" />
        </Suspense>
        {sections.map(([Section, h], i) => (
          <div key={i} className="space-y-6">
            <Suspense fallback={<PanelSkeleton height={h} />}>
              <Section locale={locale} />
            </Suspense>
            {/* Mid-page banner after Offers (index 2) */}
            {i === 2 ? (
              <Suspense fallback={<PanelSkeleton height={168} />}>
                <HomeAdBanner placement="HOME_BANNER_MID" />
              </Suspense>
            ) : null}
            {/* Bottom banner before Latest Updates (index 7 = OnRoadBanner) */}
            {i === 7 ? (
              <Suspense fallback={<PanelSkeleton height={168} />}>
                <HomeAdBanner placement="HOME_BANNER_BOTTOM" />
              </Suspense>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
