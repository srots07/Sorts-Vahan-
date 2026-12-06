/**
 * Upserts broad SAMPLE ads for every live placement.
 * Safe to re-run: updates the known sample titles or creates missing rows.
 */
import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const startAt = new Date();
const endAt = new Date(startAt.getTime() + 365 * 86_400_000);

const DEMOS = [
  {
    placement: "HOME_BANNER_TOP",
    advertiser: "Sorts Vahan Sample",
    title: "Drive home for less this month",
    text: "Sample top home banner under the hero. Promote finance, insurance, or launch offers.",
    cta: "Explore offers",
    link: "/offers",
    imageDesktop: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80",
    imageMobile: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=800&q=80",
  },
  {
    placement: "HOME_BANNER_MID",
    advertiser: "Sorts Vahan Sample",
    title: "Compare before you buy",
    text: "Sample mid-page home banner after Offers. Spotlights compare, EV, or dealer campaigns.",
    cta: "Start comparing",
    link: "/compare",
    imageDesktop: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?auto=format&fit=crop&w=1400&q=80",
    imageMobile: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?auto=format&fit=crop&w=800&q=80",
  },
  {
    placement: "HOME_RAIL",
    advertiser: "Sorts Vahan Sample",
    title: "Home 7.4kW AC Wallbox Installation",
    text: "Sample home-rail ad. Book a certified EV charger install — replace with your campaign in Admin → Ads.",
    cta: "Book install",
    link: "/advertise",
    imageDesktop: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80",
    imageMobile: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=600&q=80",
  },
  {
    placement: "LISTING_INLINE",
    advertiser: "Sorts Vahan Sample",
    title: "Get on-road price in your city",
    text: "Demo listing-grid ad. Request dealer quotes and compare EMI — visible on all vehicle listings.",
    cta: "Get quotes",
    link: "/advertise",
    imageDesktop: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1200&q=80",
    imageMobile: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=600&q=80",
  },
  {
    placement: "MODEL_SIDEBAR",
    advertiser: "Sorts Vahan Sample",
    title: "Save up to 70% on Zero-Dep Car Insurance",
    text: "Sample model-page sidebar campaign. Swap for your insurer or dealer offer anytime.",
    cta: "View plans",
    link: "/advertise",
    imageDesktop: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
    imageMobile: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80",
  },
  {
    placement: "NEWS_INLINE",
    advertiser: "Sorts Vahan Sample",
    title: "ECE 22.06 Certified Carbon Helmets",
    text: "Demo inline ad after news and reviews. Promote launches, accessories, or brand stories.",
    cta: "Shop gear",
    link: "/advertise",
    imageDesktop: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=80",
    imageMobile: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=600&q=80",
  },
  {
    placement: "SEARCH_TOP",
    advertiser: "Sorts Vahan Sample",
    title: "Ceramic Coating & PPF Studio",
    text: "Sample search-page ad for high-intent shoppers. Target by city when you go live.",
    cta: "Advertise here",
    link: "/advertise",
    imageDesktop: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
    imageMobile: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80",
  },
];

for (const d of DEMOS) {
  const existing = await p.ad.findFirst({
    where: { placement: d.placement },
    orderBy: { createdAt: "asc" },
  });

  const data = {
    ...d,
    targeting: {},
    startAt,
    endAt,
    priority: 10,
    status: "ACTIVE",
    dailyCap: 10000,
  };

  if (existing) {
    await p.ad.update({ where: { id: existing.id }, data });
    console.log(`updated ${d.placement} → ${existing.id}`);
  } else {
    const created = await p.ad.create({ data });
    console.log(`created ${d.placement} → ${created.id}`);
  }
}

await p.$disconnect();
console.log("Demo ads ready for all live placements.");
