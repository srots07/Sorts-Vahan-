"use client";

import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Languages, LogIn, LogOut, MapPin, Menu, Moon, Search, ShieldCheck, Sun, User, X } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";
import { SortsVahanLogo } from "./SortsVahanLogo";
import { useCityPicker } from "./shell/CityPicker";
import { useCommandPalette } from "./shell/CommandPalette";
import { setTheme } from "./shell/theme";

type MenuItem = { href: string; key: string; soon?: boolean };

const CAR_LINKS: readonly MenuItem[] = [
  { href: "/new-cars", key: "newCar" },
  { href: "#used-cars", key: "usedCar", soon: true },
  { href: "/upcoming-cars", key: "upcomingCar" },
];

const BIKE_LINKS: readonly MenuItem[] = [
  { href: "/new-bikes", key: "newBike" },
  { href: "#used-bikes", key: "usedBike", soon: true },
  { href: "/upcoming-bikes", key: "upcomingBike" },
];

const TRUCK_LINKS: readonly MenuItem[] = [
  { href: "/new-trucks", key: "newTrucks" },
  { href: "/new-trucks/pickup", key: "pickup" },
  { href: "/new-trucks/mini-trucks", key: "miniTrucks" },
  { href: "/new-trucks/tipper", key: "tipper" },
  { href: "/new-trucks/trailers", key: "trailers" },
  { href: "/used-trucks", key: "usedHeavyVehicle", soon: true },
  { href: "/upcoming-trucks", key: "upcomingHeavyVehicle" },
];

const AUTO_LINKS: readonly MenuItem[] = [
  { href: "/new-autos/passenger", key: "autoRickshaw" },
  { href: "/new-autos/goods-carrier", key: "threeWheelers" },
  { href: "/new-autos/electric", key: "eRickshaw" },
  { href: "/used-autos", key: "usedAuto", soon: true },
  { href: "/upcoming-autos", key: "upcomingAuto" },
];

const NAV = [
  { href: "/new-cars", key: "newCars", menu: "car" as const, items: CAR_LINKS },
  { href: "/new-bikes", key: "newBikes", menu: "bike" as const, items: BIKE_LINKS },
  { href: "/new-trucks", key: "newTrucks", menu: "trucks" as const, items: TRUCK_LINKS },
  { href: "/new-trucks?body=Auto+Rickshaw", key: "autoThreeWheel", menu: "auto" as const, items: AUTO_LINKS },
  { href: "/electric", key: "electricShort" },
  { href: "/news", key: "reviewsNews", match: ["/news", "/expert-reviews", "/videos"] },
  { href: "/compare", key: "compare" },
] as const;

function themeSubscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}
const isDarkNow = () => document.documentElement.classList.contains("dark");

function Logo({ src }: { src: string | null }) {
  return src ? (
    <span className="inline-flex items-center dark:bg-white dark:rounded-[10px] sm:dark:rounded-[12px] dark:px-1.5 sm:dark:px-2.5 dark:py-0.5 sm:dark:py-1">
      <Image
        src={src}
        alt="Sorts Vahan"
        width={1024}
        height={341}
        unoptimized
        priority
        className="h-10 min-[360px]:h-11 sm:h-12 md:h-14 w-auto object-contain"
      />
    </span>
  ) : (
    <SortsVahanLogo />
  );
}

export function Header({
  locale,
  user,
  logoSrc = null,
  initialDark = true,
}: {
  locale: Locale;
  user: { name: string; role: string; isStaff?: boolean } | null;
  logoSrc?: string | null;
  initialDark?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { city, openPicker } = useCityPicker();
  const { openPalette } = useCommandPalette();
  const dark = useSyncExternalStore(themeSubscribe, isDarkNow, () => initialDark);
  const [sheet, setSheet] = useState(false);
  const [openMenu, setOpenMenu] = useState<"car" | "bike" | "trucks" | "auto" | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const sheetTitle = useId();

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => navRef.current && !navRef.current.contains(e.target as Node) && setOpenMenu(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenMenu(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  const toggleLocale = async () => {
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: locale === "en" ? "hi" : "en" }),
    });
    router.refresh();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSheet(false);
    router.push("/");
    router.refresh();
  };

  const isActive = (item: (typeof NAV)[number]) =>
    !("menu" in item) && ("match" in item ? item.match : [item.href]).some((m) => pathname === m || pathname.startsWith(m + "/"));

  const iconBtn = "h-9 w-9 sm:h-11 sm:w-11 shrink-0 inline-flex items-center justify-center rounded-full hover:bg-surface-2 transition";

  return (
    <header className="sticky top-0 z-50 h-16 md:h-[72px] bg-surface border-b border-border">
      <div className="container-sv h-full flex items-center justify-between md:justify-start gap-2 sm:gap-3 xl:gap-6 min-w-0">
        <Link href="/" aria-label="Sorts Vahan home" className="shrink-0 flex items-center min-w-0">
          <Logo src={logoSrc} />
        </Link>

        {/* Desktop nav */}
        <nav ref={navRef} aria-label="Main" className="hidden xl:flex items-center gap-4 2xl:gap-5 text-sm font-semibold">
          {NAV.map((item) => {
            const active = isActive(item);
            if ("menu" in item) {
              const isOpen = openMenu === item.menu;
              return (
                <div
                  key={item.menu}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.menu)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMenu(isOpen ? null : item.menu)}
                    className={`relative h-[72px] inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                      isOpen ? "text-accent" : "text-foreground hover:text-accent"
                    }`}
                  >
                    {t(locale, item.key)}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="absolute left-0 top-[calc(100%-4px)] z-50 min-w-[260px] rounded-[18px] bg-surface border border-border shadow-2xl p-2 flex flex-col gap-0.5">
                      {item.items.map((sub) =>
                        sub.soon ? (
                          <span
                            key={sub.href}
                            aria-disabled="true"
                            className="rounded-[12px] px-3 py-2 text-[13px] font-semibold text-muted flex items-center justify-between gap-2 cursor-not-allowed opacity-70 whitespace-nowrap"
                          >
                            {t(locale, sub.key)}
                            <span className="rounded-full bg-surface-2 border border-border px-1.5 py-0.5 text-[10px] font-bold uppercase">
                              {t(locale, "soon")}
                            </span>
                          </span>
                        ) : (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setOpenMenu(null)}
                            className="rounded-[12px] px-3 py-2 text-[13px] font-semibold text-foreground hover:bg-accent-soft hover:text-accent transition-colors whitespace-nowrap"
                          >
                            {t(locale, sub.key)}
                          </Link>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative h-[72px] inline-flex items-center whitespace-nowrap transition-colors ${
                  active ? "text-accent" : "text-foreground hover:text-accent"
                }`}
              >
                {t(locale, item.key)}
                {active && <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-cyan" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5 ml-auto shrink-0 min-w-0">
          <button
            type="button"
            onClick={openPalette}
            className={`${iconBtn} md:bg-surface-2 md:border md:border-border md:hover:border-accent/50`}
            aria-label="Search cars, bikes, brands and news"
            aria-keyshortcuts="Control+K Meta+K"
            title="Search (⌘K)"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={() => setTheme(dark ? "light" : "dark")}
            className={`hidden md:inline-flex ${iconBtn}`}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={openPicker}
            className="h-9 sm:h-11 inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 rounded-full hover:bg-surface-2 text-xs sm:text-sm font-semibold transition min-w-0 shrink-0"
            aria-label={`Change city, current: ${city.name}`}
          >
            <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent shrink-0" aria-hidden="true" />
            <span className="max-w-[58px] min-[360px]:max-w-[76px] sm:max-w-[110px] truncate">{city.name}</span>
          </button>

          <button
            type="button"
            onClick={toggleLocale}
            className="hidden md:inline-flex h-11 items-center gap-1 px-3 rounded-full hover:bg-surface-2 text-sm font-semibold shrink-0"
            aria-label={locale === "en" ? "हिंदी में देखें" : "View in English"}
          >
            <Languages className="w-4 h-4 text-accent" aria-hidden="true" />
            {locale === "en" ? "EN" : "हिंदी"}
          </button>

          {user ? (
            <div className="hidden md:inline-flex items-center gap-1 shrink-0">
              <Link href="/account" className="inline-flex h-11 items-center gap-2 pl-1.5 pr-3 rounded-full hover:bg-surface-2 text-sm font-semibold" aria-label="Your account">
                <span className="h-8 w-8 rounded-full bg-cta text-white inline-flex items-center justify-center text-xs font-bold">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[90px] truncate">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden lg:inline-flex h-10 items-center gap-1.5 px-3 rounded-full border border-border hover:bg-surface-2 text-xs font-semibold"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                Sign out
              </button>
            </div>
          ) : (
            <Link href="/login" className="hidden md:inline-flex h-11 items-center gap-1.5 px-4 rounded-full bg-cta text-white text-sm font-semibold hover:brightness-110 shrink-0">
              <LogIn className="w-4 h-4" aria-hidden="true" /> {t(locale, "login")}
            </Link>
          )}

          <button type="button" onClick={() => setSheet(true)} className={`xl:hidden ${iconBtn}`} aria-label="Open menu" aria-expanded={sheet}>
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile bottom sheet */}
      {sheet && (
        <div className="fixed inset-0 z-[60] bg-black/60 xl:hidden" onMouseDown={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby={sheetTitle} className="absolute inset-x-0 bottom-0 rounded-t-[24px] bg-surface border-t border-border p-5 pb-8 max-h-[85vh] overflow-y-auto">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h2 id={sheetTitle} className="font-display font-bold text-lg">Menu</h2>
              <button onClick={() => setSheet(false)} className={iconBtn} aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Main" className="mt-2 divide-y divide-border">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSheet(false)}
                  aria-current={isActive(item) ? "page" : undefined}
                  className={`flex items-center justify-between py-3.5 text-base font-semibold ${isActive(item) ? "text-accent" : ""}`}
                >
                  {t(locale, item.key)} <ChevronRight className="w-4 h-4 text-muted" aria-hidden="true" />
                </Link>
              ))}
            </nav>
            <div className="mt-3 pt-3 border-t border-border space-y-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted mb-2">{t(locale, "newCars")}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAR_LINKS.map((sub) =>
                    sub.soon ? (
                      <span
                        key={sub.href}
                        aria-disabled="true"
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold text-muted opacity-65 flex items-center justify-between gap-1"
                      >
                        {t(locale, sub.key)}
                        <span className="text-[10px] font-bold uppercase">{t(locale, "soon")}</span>
                      </span>
                    ) : (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSheet(false)}
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold hover:border-accent/60"
                      >
                        {t(locale, sub.key)}
                      </Link>
                    )
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted mb-2">{t(locale, "newBikes")}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {BIKE_LINKS.map((sub) =>
                    sub.soon ? (
                      <span
                        key={sub.href}
                        aria-disabled="true"
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold text-muted opacity-65 flex items-center justify-between gap-1"
                      >
                        {t(locale, sub.key)}
                        <span className="text-[10px] font-bold uppercase">{t(locale, "soon")}</span>
                      </span>
                    ) : (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSheet(false)}
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold hover:border-accent/60"
                      >
                        {t(locale, sub.key)}
                      </Link>
                    )
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted mb-2">Trucks</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {TRUCK_LINKS.slice(1).map((sub) =>
                    sub.soon ? (
                      <span
                        key={sub.href}
                        aria-disabled="true"
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold text-muted opacity-65 flex items-center justify-between gap-1"
                      >
                        <span className="truncate">{t(locale, sub.key)}</span>
                        <span className="text-[10px] font-bold uppercase shrink-0">{t(locale, "soon")}</span>
                      </span>
                    ) : (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSheet(false)}
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold hover:border-accent/60"
                      >
                        {t(locale, sub.key)}
                      </Link>
                    )
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted mb-2">{t(locale, "autoThreeWheel")}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {AUTO_LINKS.map((sub) =>
                    sub.soon ? (
                      <span
                        key={sub.href}
                        aria-disabled="true"
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold text-muted opacity-65 flex items-center justify-between gap-1"
                      >
                        <span className="truncate">{t(locale, sub.key)}</span>
                        <span className="text-[10px] font-bold uppercase shrink-0">{t(locale, "soon")}</span>
                      </span>
                    ) : (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSheet(false)}
                        className="rounded-[12px] bg-surface-2 border border-border px-3 py-2 text-xs font-semibold hover:border-accent/60"
                      >
                        {t(locale, sub.key)}
                      </Link>
                    )
                  )}
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme(dark ? "light" : "dark")}
                className="h-12 rounded-[14px] bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-sm font-semibold"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />} {dark ? "Light mode" : "Dark mode"}
              </button>
              <button
                type="button"
                onClick={toggleLocale}
                className="h-12 rounded-[14px] bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <Languages className="w-4 h-4" /> {locale === "en" ? "हिंदी" : "English"}
              </button>
              {user ? (
                <Link href="/account" onClick={() => setSheet(false)} className="h-12 rounded-[14px] bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-sm font-semibold">
                  <User className="w-4 h-4" /> {user.name.split(" ")[0]}
                </Link>
              ) : (
                <Link href="/login" onClick={() => setSheet(false)} className="h-12 rounded-[14px] bg-cta text-white inline-flex items-center justify-center gap-2 text-sm font-semibold">
                  <LogIn className="w-4 h-4" /> {t(locale, "login")}
                </Link>
              )}
              {user?.isStaff && (
                <Link href="/admin" onClick={() => setSheet(false)} className="h-12 rounded-[14px] bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="w-4 h-4" /> Admin
                </Link>
              )}
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="h-12 rounded-[14px] bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-sm font-semibold text-danger col-span-2"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
