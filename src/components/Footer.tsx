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

export async function Footer({ locale }: { locale: Locale }) {
  const social = await getSetting("social");
  const socialLinks = Object.entries(social).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1]);

  return (
    <footer className="cv-auto mt-16 border-t border-border bg-surface">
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
