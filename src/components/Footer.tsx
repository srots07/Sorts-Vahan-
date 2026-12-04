import Link from "next/link";
import Image from "next/image";
import { existsSync } from "node:fs";
import path from "node:path";
import { Mail, Smartphone } from "lucide-react";
import { getSetting } from "@/lib/settings";
import type { Locale } from "@/lib/i18n";
import { SortsVahanLogo } from "./SortsVahanLogo";
import { FooterLanguageSwitch } from "./FooterLanguageSwitch";
import { CookieSettingsButton } from "./shell/CookieSettingsButton";

const TOP_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/careers", label: "Careers" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/advertise", label: "Advertise" },
  { href: "/contact", label: "Contact" },
] as const;

const EXPLORE_LINKS = [
  { href: "/new-cars", label: "Cars" },
  { href: "/new-bikes", label: "Bikes" },
  { href: "/new-trucks", label: "Trucks" },
  { href: "/new-autos", label: "Auto (3-Wheel)" },
  { href: "/scooters", label: "Scooters" },
  { href: "/electric", label: "Electric" },
  { href: "/upcoming-cars", label: "Upcoming Car" },
  { href: "/compare", label: "Compare" },
] as const;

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

const DEFAULT_YOUTUBE = "https://www.youtube.com/@sorts_vahan";
const CONTACT_EMAIL = "srotsadmin@gmail.com";

function SocialIcon({ name }: { name: "youtube" | "instagram" | "facebook" | "x" | "linkedin" }) {
  if (name === "youtube") {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    );
  }
  if (name === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    );
  }
  if (name === "facebook") {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2Z" />
      </svg>
    );
  }
  if (name === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M6.5 8.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4ZM4.8 10h3.4v10H4.8V10Zm5.5 0h3.3v1.4h.1c.5-.9 1.6-1.8 3.3-1.8 3.5 0 4.2 2.3 4.2 5.3V20h-3.4v-4.5c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4V20h-3.4V10Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
      <path d="M18.9 3H22l-6.8 7.8L23 21h-6.1l-4.8-6.2L6.6 21H3.5l7.2-8.3L3 3h6.2l4.3 5.7L18.9 3Zm-1.1 16h1.7L8.2 4.9H6.4L17.8 19Z" />
    </svg>
  );
}

export async function Footer({ locale }: { locale: Locale }) {
  const social = await getSetting("social");
  const youtubeUrl = (typeof social.youtube === "string" && social.youtube.trim()) || DEFAULT_YOUTUBE;
  const instagramUrl = typeof social.instagram === "string" && social.instagram.trim() ? social.instagram.trim() : null;
  const facebookUrl = typeof social.facebook === "string" && social.facebook.trim() ? social.facebook.trim() : null;
  const xUrl = typeof social.x === "string" && social.x.trim() ? social.x.trim() : null;
  const linkedinUrl = typeof social.linkedin === "string" && social.linkedin.trim() ? social.linkedin.trim() : null;

  const socialItems = [
    { key: "youtube" as const, label: "YouTube", href: youtubeUrl, soon: false },
    { key: "instagram" as const, label: "Instagram", href: instagramUrl, soon: !instagramUrl },
    { key: "facebook" as const, label: "Facebook", href: facebookUrl, soon: !facebookUrl },
    { key: "x" as const, label: "X", href: xUrl, soon: !xUrl },
    { key: "linkedin" as const, label: "LinkedIn", href: linkedinUrl, soon: !linkedinUrl },
  ];

  return (
    <footer className="cv-auto mt-16 border-t border-border bg-surface">
      {/* Automatic 3D moving vehicle showcase strip */}
      <div className="sv-road-wrap relative overflow-hidden border-b border-border bg-gradient-to-b from-surface-2/70 via-surface to-surface-2/90 py-4">
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 h-px border-b border-dashed border-border/80" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 bg-gradient-to-r from-surface to-transparent z-10" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 bg-gradient-to-l from-surface to-transparent z-10" aria-hidden="true" />
        <div className="sv-road-track">
          {[...FOOTER_SHOWCASE, ...FOOTER_SHOWCASE].map((v, idx) => (
            <Link
              key={`${v.label}-${idx}`}
              href={v.href}
              tabIndex={idx >= FOOTER_SHOWCASE.length ? -1 : undefined}
              aria-hidden={idx >= FOOTER_SHOWCASE.length ? true : undefined}
              className="group mx-3 sm:mx-5 flex flex-col items-center shrink-0"
            >
              <div className="sv-3d-vehicle relative h-14 w-28 sm:h-16 sm:w-32" style={{ animationDelay: `${(idx % 5) * -0.7}s` }}>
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

      {/* Deep Navy Editorial Footer (Image 3 style) */}
      <div className="bg-[#061D42] text-white">
        <div className="container-sv">
          {/* Top utility bar: Language + Company links */}
          <div className="py-5 border-b border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-3">
              <span className="text-white/70">Language:</span>
              <FooterLanguageSwitch locale={locale} />
            </div>
            <nav aria-label="Company" className="flex flex-wrap items-center gap-4 sm:gap-7">
              {TOP_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="text-white/90 hover:text-white transition-colors font-medium">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Middle row: Brand + Explore + Connect With Us + Download App */}
          <div className="py-8 border-b border-white/15 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 space-y-4">
              {existsSync(path.join(process.cwd(), "public", "brand", "logo.png")) ? (
                <span className="inline-flex rounded-[12px] bg-white px-3 py-1.5">
                  <Image src="/brand/logo.png?v=2" alt="Sorts Vahan" width={1024} height={341} unoptimized className="h-16 sm:h-20 w-auto object-contain" />
                </span>
              ) : (
                <SortsVahanLogo />
              )}
              <p className="text-white/75 text-sm leading-relaxed max-w-md">
                Sorts Vahan helps you find the right car, bike, truck or auto with city-wise on-road prices, comparisons and Automobile News Live.
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                {CONTACT_EMAIL}
              </a>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">Explore Vehicles</h2>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {EXPLORE_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-white/85 hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 space-y-5">
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">Connect With Us</h2>
                <div className="flex flex-wrap items-center gap-3">
                  {socialItems.map(({ key, label, href, soon }) =>
                    href ? (
                      <a
                        key={key}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                        className="h-10 w-10 rounded-full border border-white/50 text-white inline-flex items-center justify-center hover:bg-white hover:text-[#061D42] transition-colors"
                      >
                        <SocialIcon name={key} />
                      </a>
                    ) : (
                      <span
                        key={key}
                        title={`${label} — Coming Soon`}
                        aria-label={`${label} (Coming Soon)`}
                        className="relative h-10 w-10 rounded-full border border-white/25 text-white/55 inline-flex items-center justify-center cursor-not-allowed"
                      >
                        <SocialIcon name={key} />
                        {soon && <span className="sr-only">Coming soon</span>}
                      </span>
                    )
                  )}
                </div>
                <p className="text-[11px] text-white/60">
                  YouTube active (<a href={youtubeUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">@sorts_vahan</a>) · Instagram &amp; other channels coming soon
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">Download Mobile App</h2>
                <div className="flex flex-wrap gap-2.5">
                  {["Android App", "iOS App"].map((label) => (
                    <span
                      key={label}
                      className="inline-flex items-center gap-2 rounded-[10px] border border-white/25 bg-white/10 px-3.5 py-2 text-xs"
                    >
                      <Smartphone className="w-4 h-4 text-sky-300" aria-hidden="true" />
                      <span>
                        <span className="block font-semibold text-white">{label}</span>
                        <span className="block text-[10px] text-white/65">Coming Soon</span>
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom copyright & legal bar */}
          <div className="py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
            <span>© {new Date().getFullYear()} Sorts Vahan. All rights reserved.</span>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
              <Link href="/credits" className="hover:text-white">Credits &amp; Licences</Link>
              <Link href="/sitemap.xml" className="hover:text-white">Sitemap</Link>
              <CookieSettingsButton />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
