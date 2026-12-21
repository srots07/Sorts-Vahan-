"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Car, Home, Scale, Search, User } from "lucide-react";
import { useCommandPalette } from "@/components/shell/CommandPalette";
import { useLocale } from "@/components/shell/LocaleContext";

// Admin and auth screens have their own chrome; model pages already pin a price bar to the bottom.
const HIDDEN = [/^\/admin/, /^\/login/, /^\/register/, /^\/forgot-password/, /^\/[a-z0-9-]+-(cars|bikes|trucks|autos|buses)\/[^/]+/];

const itemClass = "flex flex-1 flex-col items-center justify-center gap-0.5 h-full text-xs font-semibold";

/** Thumb-reach navigation on phones. */
export function MobileNav() {
  const path = usePathname() || "/";
  const { t } = useLocale();
  const { openPalette } = useCommandPalette();
  if (HIDDEN.some((re) => re.test(path))) return null;

  const link = (href: string, label: string, Icon: typeof Home) => {
    const active = href === "/" ? path === "/" : path.startsWith(href);
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className={`${itemClass} ${active ? "text-accent" : "text-muted"}`}>
        <Icon className="w-5 h-5" aria-hidden="true" />
        {label}
      </Link>
    );
  };

  return (
    <>
      {/* Keeps the end of the footer clear of the fixed bar. */}
      <div aria-hidden="true" className="h-16 md:hidden" />
      <nav aria-label="Quick links" className="no-print md:hidden fixed inset-x-0 bottom-0 z-40 h-16 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
        {link("/", t("navHome"), Home)}
        {link("/new-cars", t("navNewCars"), Car)}
        <button type="button" onClick={openPalette} className={`${itemClass} text-muted`}>
          <Search className="w-5 h-5" aria-hidden="true" />
          {t("navSearch")}
        </button>
        {link("/compare", t("navCompare"), Scale)}
        {link("/account", t("navAccount"), User)}
      </nav>
    </>
  );
}
