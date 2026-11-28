import Link from "next/link";
import { getCatalogModels } from "@/lib/catalog";
import { getCitiesAndCurrent } from "@/lib/queries";
import { formatINR, getModelUrl } from "@/lib/utils";
import { Tag } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";

export default async function OffersPage() {
  const [{ currentCity }, catalog] = await Promise.all([getCitiesAndCurrent(), getCatalogModels()]);
  const models = catalog.filter((m) => m.status === "LAUNCHED").slice(0, 12);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-coral">
          <Tag className="w-4 h-4" /> Festive &amp; Corporate Deals
        </span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl mt-1">
          Best Car &amp; Bike Offers in {currentCity.name}
        </h1>
        <p className="text-sm text-muted mt-1">
          Unlock dealer cash discounts, exchange bonuses, and zero-down-payment finance schemes.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {models.map((m, idx) => (
          <div key={m.id} className="rounded-[14px] border border-border bg-surface overflow-hidden flex flex-col">
            <SmartImage width={640} height={352} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" src={m.image} alt={m.name} className="w-full h-44 object-cover" />
            <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
              <div>
                <span className="rounded-full bg-coral/15 text-coral px-2.5 py-0.5 text-[11px] font-bold">
                  Up to ₹{((idx % 4) + 1) * 15},000 Benefit
                </span>
                <h2 className="font-display font-bold text-lg mt-2">
                  {m.brand.name} {m.name}
                </h2>
                <p className="text-xs text-muted">
                  Starting Ex-Showroom {formatINR(m.variants[0]?.exShowroomPrice ?? 0)}
                </p>
              </div>
              <Link
                href={getModelUrl(m.type, m.brand.slug, m.slug)}
                className="mt-2 block text-center rounded-[10px] bg-cobalt text-white py-2.5 text-xs font-bold hover:bg-cobalt-hover"
              >
                Claim Offer in {currentCity.name}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

