import Link from "next/link";
import Image from "next/image";
import { existsSync } from "node:fs";
import path from "node:path";
import { Smartphone } from "lucide-react";
import { getSetting } from "@/lib/settings";
import type { Locale } from "@/lib/i18n";
import { SortsVahanLogo } from "./SortsVahanLogo";
import { FooterLanguageSwitch } from "./FooterLanguageSwitch";
import { CookieSettingsButton } from "./shell/CookieSettingsButton";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { href: "/new-cars", label: "New cars" },
      { href: "/new-bikes", label: "New bikes" },
      { href: "/new-trucks", label: "New trucks" },
      { href: "/scooters", label: "Scooters" },
      { href: "/electric", label: "Electric" },
      { href: "/upcoming-cars", label: "Upcoming cars" },
      { href: "/compare", label: "Compare" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/advertise", label: "Advertise with us" },
      { href: "/careers", label: "Careers" },
      { href: "/contact", label: "Contact" },
      { href: "/credits", label: "Credits & licences" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of use" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/sitemap.xml", label: "Sitemap" },
    ],
  },
];

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  facebook: "Facebook",
  linkedin: "LinkedIn",
};

const FOOTER_SHOWCASE = [
  { label: "Bikes", href: "/new-bikes", image: "/brand/vehicle-types/bikes.png" },
  { label: "Cars", href: "/new-cars", image: "/brand/vehicle-types/cars.png" },
  { label: "Pickup", href: "/new-trucks/pickup", image: "/brand/vehicle-types/pickup.png" },
  { label: "Mini Truck", href: "/new-trucks/mini-trucks", image: "/brand/vehicle-types/mini-truck.png" },
  { label: "Trucks", href: "/new-trucks", image: "/brand/vehicle-types/trucks.png" },
  { label: "Tipper", href: "/new-trucks/tipper", image: "/brand/vehicle-types/tipper.png" },
  { label: "Trailer", href: "/new-trucks/trailers", image: "/brand/vehicle-types/trailer.png" },
  { label: "Auto Goods Carrier", href: "/new-autos/goods-carrier", image: "/brand/vehicle-types/auto-goods.png" },
  { label: "Auto Rickshaw", href: "/new-autos/passenger", image: "/brand/vehicle-types/auto-rickshaw.png" },
  { label: "EV Auto Rickshaw", href: "/new-autos/electric", image: "/brand/vehicle-types/ev-auto-rickshaw.png" },
] as const;

export async function Footer({ locale }: { locale: Locale }) {
  const social = await getSetting("social");
  const socialLinks = Object.entries(social).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1]);

  return (
    <footer className="cv-auto mt-16 border-t border-border bg-surface">
      {/* Automatic 3D moving vehicle showcase strip */}
      <div className="sv-road-wrap relative overflow-hidden border-b border-border bg-gradient-to-b from-surface-2/70 via-surface to-surface-2/90 py-4">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-2.5 h-px border-b border-dashed border-border/80"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 bg-gradient-to-r from-surface to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 bg-gradient-to-l from-surface to-transparent z-10"
          aria-hidden="true"
        />
        <div className="sv-road-track">
          {[...FOOTER_SHOWCASE, ...FOOTER_SHOWCASE].map((v, idx) => (
            <Link
              key={`${v.label}-${idx}`}
              href={v.href}
              tabIndex={idx >= FOOTER_SHOWCASE.length ? -1 : undefined}
              aria-hidden={idx >= FOOTER_SHOWCASE.length ? true : undefined}
              className="group mx-3 sm:mx-5 flex flex-col items-center shrink-0"
            >
              <div
                className="sv-3d-vehicle relative h-14 w-28 sm:h-16 sm:w-32"
                style={{ animationDelay: `${(idx % 5) * -0.7}s` }}
              >
                <Image
                  src={v.image}
                  alt={v.label}
                  fill
                  unoptimized
                  sizes="128px"
                  className="object-contain drop-shadow-[0_10px_10px_rgba(15,23,42,0.28)] transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-muted group-hover:text-accent transition-colors">
                {v.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="container-sv py-12 grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
        <div className="col-span-2 space-y-4">
          {existsSync(path.join(process.cwd(), "public", "brand", "logo.png")) ? (
            <span className="inline-flex rounded-[12px] bg-white px-2.5 py-1.5">
              <Image src="/brand/logo.png?v=2" alt="Sorts Vahan" width={1024} height={341} unoptimized className="h-20 sm:h-24 w-auto object-contain" />
            </span>
          ) : (
            <SortsVahanLogo />
          )}
          <p className="text-muted text-sm leading-relaxed max-w-sm">
            Sorts Vahan helps you find the right car or bike with city-wise on-road prices, photo galleries, comparisons and expert reviews.
          </p>
          {socialLinks.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Sorts Vahan on social media">
              {socialLinks.map(([key, href]) => (
                <li key={key}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-accent hover:text-accent">
                    {SOCIAL_LABELS[key] ?? key}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2" aria-label="Mobile apps">
            {["Android app", "iOS app"].map((label) => (
              <span key={label} className="inline-flex items-center gap-2 rounded-[12px] border border-border bg-surface-2 px-3 py-2 text-xs">
                <Smartphone className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-foreground">{label}</span>
                  <span className="block text-[10px] text-muted">Coming soon</span>
                </span>
              </span>
            ))}
          </div>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="space-y-3">
            <h2 className="font-bold text-xs uppercase tracking-wider text-muted">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-foreground/90 hover:text-accent">
                    {l.label}
                  </Link>
                </li>
              ))}
              {col.title === "Legal" && (
                <li>
                  <CookieSettingsButton />
                </li>
              )}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="container-sv py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <span>© {new Date().getFullYear()} Sorts Vahan. All rights reserved.</span>
          <FooterLanguageSwitch locale={locale} />
        </div>
      </div>
    </footer>
  );
}
