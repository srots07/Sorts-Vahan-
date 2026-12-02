"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  X,
  MapPin,
  Download,
  Bell,
  ThumbsUp,
  Flag,
  ChevronDown,
  Phone,
} from "lucide-react";
import { ModelHeader } from "./model/ModelHeader";
import { PriceBreakdown } from "./pricing/PriceBreakdown";
import { EmiCalculatorWidget } from "./EmiCalculatorWidget";
import { TotalCostOfOwnership } from "./TotalCostOfOwnership";
import { LeadModal } from "./LeadModal";
import { AdSlot, type AdData } from "./AdSlot";
import { VehicleCard, type VehicleCardProps } from "./VehicleCard";
import { useCompare } from "./CompareContext";
import { formatINR } from "@/lib/utils";
import type { OnRoadBreakup } from "@/lib/onroad";
import { SmartImage } from "@/components/SmartImage";
import { safeHref } from "@/lib/validation";

interface VariantItem {
  id: string;
  name: string;
  fuel: string;
  transmission: string;
  exShowroomPrice: number;
  onRoad: OnRoadBreakup;
  specs: Record<string, string | number | boolean>;
  features: Record<string, boolean>;
}

interface ReviewItem {
  id: string;
  userName: string;
  title: string;
  body: string;
  ownershipMonths: number;
  kmDriven: number;
  reportedMileage: number | null;
  helpful: number;
  ratings: Record<string, number>;
  createdAt: string;
}

export function ModelDetailClient({
  model,
  variants,
  colours,
  media,
  faqs,
  reviews,
  dealers,
  articles,
  similar,
  currentCity,
  sidebarAd,
  initialTab,
  cityPrices,
}: {
  model: {
    id: string;
    name: string;
    slug: string;
    type: "CAR" | "BIKE" | "TRUCK";
    brandId: string;
    brandName: string;
    brandSlug: string;
    bodyType: string;
    segment: string;
    status: string;
    launchDate: string | null;
    expectedPriceMin: number | null;
    expectedPriceMax: number | null;
    expertScore: number | null;
    expertScores: Record<string, number>;
    summary: string;
    pros: string[];
    cons: string[];
    verdict: string | null;
    brochureUrl: string | null;
    spin360Frames: string[];
  };
  variants: VariantItem[];
  colours: Array<{ id: string; name: string; hex: string; hex2: string | null; priceDelta: number; imageUrl: string | null }>;
  media: Array<{ id: string; kind: string; url: string; alt: string; colourId: string | null }>;
  faqs: Array<{ id: string; question: string; answer: string }>;
  reviews: ReviewItem[];
  dealers: Array<{ id: string; name: string; address: string; phone: string; hours: string }>;
  articles: Array<{ id: string; title: string; slug: string; kind: string; coverUrl: string }>;
  similar: VehicleCardProps[];
  cities: Array<{ id: string; name: string; slug: string }>;
  currentCity: { id: string; name: string; slug: string; state: string };
  sidebarAd: AdData | null;
  initialTab?: string;
  cityPrices: Array<{ id: string; name: string; slug: string; onRoadMin: number | null; exMin: number | null; note: string | null }>;
}) {
  const { addItem, hasItem } = useCompare();
  const router = useRouter();
  // Syncs across the price breakup, variants table, specs section, and EMI calculator.
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id || "");
  const [fuelFilter, setFuelFilter] = useState("ALL");
  const [transFilter, setTransFilter] = useState("ALL");
  const [mediaKind, setMediaKind] = useState("ALL");
  const [leadKind, setLeadKind] = useState<"OFFER" | "TEST_DRIVE" | "ONROAD" | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(faqs[0]?.id || null);

  // Notify me state
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifySent, setNotifySent] = useState(false);

  // Spec report state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportField, setReportField] = useState("Mileage / Range");
  const [reportMsg, setReportMsg] = useState("");
  const [reportDone, setReportDone] = useState(false);

  // Review state
  const [reviewSort, setReviewSort] = useState<"helpful" | "latest" | "positive" | "critical">("helpful");
  const [reviewList, setReviewList] = useState(reviews);
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [revMileage, setRevMileage] = useState("");
  const [revRating, setRevRating] = useState(0);
  const [revSubmitted, setRevSubmitted] = useState(false);
  const [revError, setRevError] = useState("");
  const [notifyError, setNotifyError] = useState("");

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  // On-road when every mandatory rule exists for the state; otherwise the (labelled) ex-showroom price.
  const onRoadComplete = variants.length > 0 && variants.every((v) => v.onRoad.onRoadTotal !== null);
  const minOnRoad = variants.length ? (onRoadComplete ? variants[0].onRoad.onRoadTotal! : variants[0].onRoad.exShowroom) : model.expectedPriceMin ?? 0;
  // Published (e.g. from the data pack) before any variant or expected price was added.
  const priceComingSoon = variants.length === 0 && !model.expectedPriceMin;
  const priceNote = variants.length && !onRoadComplete ? `Ex-showroom · on-road price for ${currentCity.state} not available yet` : null;
  // Average of every category score across approved reviews (1–5 scale).
  const ratingValues = reviewList.flatMap((r) => Object.values(r.ratings).filter((v): v is number => typeof v === "number"));
  const userRating = ratingValues.length ? ratingValues.reduce((a, b) => a + b, 0) / ratingValues.length : null;
  const maxOnRoad = variants.length
    ? onRoadComplete
      ? variants[variants.length - 1].onRoad.onRoadTotal!
      : variants[variants.length - 1].onRoad.exShowroom
    : model.expectedPriceMax ?? 0;

  const filteredVariants = useMemo(
    () =>
      variants.filter((v) => {
        if (fuelFilter !== "ALL" && v.fuel !== fuelFilter) return false;
        if (transFilter !== "ALL" && v.transmission !== transFilter) return false;
        return true;
      }),
    [variants, fuelFilter, transFilter]
  );

  const filteredMedia = useMemo(
    () => (mediaKind === "ALL" ? media : media.filter((m) => m.kind === mediaKind)),
    [media, mediaKind]
  );

  const sortedReviews = useMemo(() => {
    const avg = (r: ReviewItem) => {
      const vals = Object.values(r.ratings);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 4;
    };
    const copy = [...reviewList];
    if (reviewSort === "helpful") return copy.sort((a, b) => b.helpful - a.helpful);
    if (reviewSort === "positive") return copy.sort((a, b) => avg(b) - avg(a));
    if (reviewSort === "critical") return copy.sort((a, b) => avg(a) - avg(b));
    return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [reviewList, reviewSort]);

  const ownerAvgMileage = useMemo(() => {
    const valid = reviewList.map((r) => r.reportedMileage).filter((m): m is number => typeof m === "number" && m > 0);
    if (valid.length === 0) return null;
    return (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1);
  }, [reviewList]);

  const baseSpecs = selectedVariant?.specs || {};
  const specEntries = Object.entries(baseSpecs).filter(([, val]) => val !== 0 && val !== undefined && val !== "");

  const submitAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifyError("");
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId: model.id, email: notifyEmail || undefined, channel: "EMAIL" }),
    });
    if (res.ok) setNotifySent(true);
    else setNotifyError((await res.json().catch(() => ({}))).error || "Could not save the alert. Please try again.");
  };

  const submitSpecReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/spec-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId: model.id, field: reportField, message: reportMsg }),
    });
    if (res.ok) {
      setReportDone(true);
      setReportMsg("");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError("");
    if (!revRating) {
      setRevError("Please choose a star rating.");
      return;
    }
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId: model.id,
        title: revTitle,
        body: revBody,
        reportedMileage: revMileage ? Number(revMileage) : undefined,
        // One overall star rating from the owner, applied to every category.
        ratings: { design: revRating, performance: revRating, comfort: revRating, mileage: revRating, value: revRating, service: revRating },
      }),
    });
    if (res.ok) {
      setRevSubmitted(true);
      setRevTitle("");
      setRevBody("");
      setRevMileage("");
      setRevRating(0);
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (data.loginRequired) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname + "#reviews")}`);
      return;
    }
    setRevError(data.error || "Could not submit your review. Please try again.");
  };

  const markHelpful = async (reviewId: string) => {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "helpful", reviewId }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      setReviewList((prev) => prev.map((r) => (r.id === reviewId ? { ...r, helpful: typeof data.helpful === "number" ? data.helpful : r.helpful + 1 } : r)));
    }
  };

  const modelBaseUrl =
    model.type === "CAR"
      ? `/${model.brandSlug}-cars/${model.slug}`
      : model.type === "TRUCK"
        ? `/${model.brandSlug.endsWith("-trucks") ? model.brandSlug : `${model.brandSlug}-trucks`}/${model.slug}`
        : `/${model.brandSlug}-bikes/${model.slug}`;
  const categoryHref = model.type === "CAR" ? "/new-cars" : model.type === "TRUCK" ? "/new-trucks" : "/new-bikes";
  const categoryLabel = model.type === "CAR" ? "New Cars" : model.type === "TRUCK" ? "New Trucks" : "New Bikes";
  const brandHref =
    model.type === "CAR"
      ? `/${model.brandSlug}-cars`
      : model.type === "TRUCK"
        ? `/${model.brandSlug.endsWith("-trucks") ? model.brandSlug : `${model.brandSlug}-trucks`}`
        : `/${model.brandSlug}-bikes`;

  return (
    <div className="container-sv py-6 pb-28 lg:pb-6 space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href={categoryHref} className="hover:text-foreground">
          {categoryLabel}
        </Link>
        <span>/</span>
        <Link
          href={brandHref}
          className="hover:text-foreground"
        >
          {model.brandName}
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">{model.name}</span>
        {initialTab && (
          <>
            <span>/</span>
            <span className="capitalize text-coral font-semibold">{initialTab.replace(/-/g, " ")}</span>
          </>
        )}
      </nav>

      <ModelHeader
        model={{ id: model.id, name: model.name, brandName: model.brandName, type: model.type, summary: model.summary }}
        priceMin={minOnRoad}
        priceMax={maxOnRoad}
        priceNote={priceNote}
        priceComingSoon={priceComingSoon}
        baseVariantId={variants[0]?.id ?? null}
        breakup={variants[0]?.onRoad ?? null}
        expertScore={model.expertScore}
        userRating={userRating}
        userRatingCount={reviewList.length}
        media={media}
        colours={colours}
        spin360Frames={model.spin360Frames}
        variants={variants.map((v) => ({ id: v.id, name: v.name }))}
        compare={{
          added: hasItem(model.id),
          onAdd: () =>
            addItem({
              id: model.id,
              slug: model.slug,
              brandSlug: model.brandSlug,
              name: model.name,
              brandName: model.brandName,
              type: model.type,
              image: media[0]?.url || "",
              price: minOnRoad,
            }),
        }}
      />

      {/* Offers + colours (anchors for the section tab bar) */}
      <div className="grid gap-6 md:grid-cols-2">
        <section id="offers" className="scroll-mt-36 rounded-[24px] border border-border bg-surface p-6 space-y-3">
          <h2 className="font-display font-bold text-xl">Offers on the {model.name}</h2>
          <p className="text-sm text-muted">
            Dealer discounts, exchange bonuses and finance schemes change every month. Share your number and partner dealers in{" "}
            <strong className="text-foreground">{currentCity.name}</strong> will send you their best current offer{dealers.length ? ` (${dealers.length} dealer${dealers.length > 1 ? "s" : ""} nearby)` : ""}.
          </p>
          <button type="button" onClick={() => setLeadKind("OFFER")} className="h-11 px-5 rounded-full bg-cta text-white text-sm font-bold">
            Get best offer
          </button>
        </section>
        <section id="colours" className="scroll-mt-36 rounded-[24px] border border-border bg-surface p-6 space-y-3">
          <h2 className="font-display font-bold text-xl">{model.name} colours</h2>
          {colours.length ? (
            <ul className="flex flex-wrap gap-3">
              {colours.map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  <span className="h-8 w-8 rounded-full border border-border" style={{ background: c.hex2 ? `linear-gradient(135deg, ${c.hex} 50%, ${c.hex2} 50%)` : c.hex }} aria-hidden="true" />
                  {c.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Colour options will be listed soon.</p>
          )}
        </section>
      </div>

      {/* Main Content + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-10">
          {/* Upcoming Notify Me Banner */}
          {model.status === "UPCOMING" && (
            <div className="rounded-[14px] border border-coral/40 bg-coral/10 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase text-coral flex items-center gap-1">
                  <Bell className="w-3.5 h-3.5" /> Upcoming Launch Alert
                </div>
                <p className="text-sm font-semibold mt-1">Get notified the moment {model.name} launches in India.</p>
              </div>
              {notifySent ? (
                <span className="text-xs font-bold text-success">Alert registered!</span>
              ) : (
                <form onSubmit={submitAlert} className="flex gap-2 w-full sm:w-auto">
                  <input
                    type="email"
                    required
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 px-3 rounded-[10px] bg-surface border border-border text-xs flex-1"
                  />
                  <button type="submit" className="rounded-[10px] bg-coral text-white px-4 py-2 text-xs font-bold">
                    Notify Me
                  </button>
                  {notifyError && <span className="self-center text-xs font-semibold text-danger">{notifyError}</span>}
                </form>
              )}
            </div>
          )}

          {/* On-Road Price Breakup */}
          {selectedVariant && (
            <section id="price" className="scroll-mt-36 rounded-[24px] border border-border bg-surface p-6 space-y-4">
              <div>
                <h2 className="font-display font-bold text-xl">
                  {model.name} on-road price in {currentCity.name}
                </h2>
                <p className="text-xs text-muted">Road tax, registration and insurance for where you register — every line shows its source.</p>
              </div>
              <PriceBreakdown variantId={selectedVariant.id} onVariantChange={setSelectedVariantId} compact />
            </section>
          )}

          {/* Variants Table */}
          {variants.length === 0 ? (
            <section id="variants" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-2">
              <h2 className="font-display font-bold text-xl">Variants &amp; Prices</h2>
              <p className="text-sm text-muted">Variants and prices for the {model.brandName} {model.name} are coming soon.</p>
            </section>
          ) : (
          <section id="variants" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-xl">Variants &amp; Prices</h2>
              <div className="flex gap-2">
                <select
                  value={fuelFilter}
                  onChange={(e) => setFuelFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border text-xs"
                >
                  <option value="ALL">All Fuels</option>
                  {Array.from(new Set(variants.map((v) => v.fuel))).map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <select
                  value={transFilter}
                  onChange={(e) => setTransFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border text-xs"
                >
                  <option value="ALL">All Transmissions</option>
                  {Array.from(new Set(variants.map((v) => v.transmission))).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted uppercase">
                    <th className="py-2.5 pr-3">Variant</th>
                    <th className="py-2.5 pr-3">Fuel / Trans</th>
                    <th className="py-2.5 pr-3">Ex-Showroom</th>
                    <th className="py-2.5 pr-3">RTO</th>
                    <th className="py-2.5 pr-3">Insurance</th>
                    <th className="py-2.5 pr-3">On-Road ({currentCity.name})</th>
                    <th className="py-2.5 text-right">Breakup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredVariants.map((v) => {
                    const active = v.id === selectedVariant?.id;
                    return (
                      <tr key={v.id} className={active ? "bg-accent-soft/40" : "hover:bg-surface-2/60"}>
                        <td className="py-3 pr-3 font-bold">{v.name}</td>
                        <td className="py-3 pr-3 text-muted">{v.fuel} · {v.transmission}</td>
                        <td className="py-3 pr-3 tabular-nums">{formatINR(v.onRoad.exShowroom)}</td>
                        <td className="py-3 pr-3 tabular-nums text-muted">{v.onRoad.rto > 0 ? formatINR(v.onRoad.rto) : "—"}</td>
                        <td className="py-3 pr-3 tabular-nums text-muted">{v.onRoad.insurance > 0 ? formatINR(v.onRoad.insurance) : "—"}</td>
                        <td className="py-3 pr-3 font-bold text-cobalt tabular-nums">{v.onRoad.onRoadTotal !== null ? formatINR(v.onRoad.onRoadTotal) : "—"}</td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVariantId(v.id);
                              document.getElementById("price")?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className="font-semibold text-accent hover:underline"
                          >
                            {active ? "Selected" : "View breakup"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          )}

          {/* Image Gallery by Category */}
          <section id="gallery" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl">Images by Category</h2>
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "EXTERIOR", "INTERIOR", "DASHBOARD", "SEATS", "BOOT"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMediaKind(k)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      mediaKind === k ? "bg-cobalt text-white" : "bg-surface-2 text-muted"
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredMedia.map((m) => (
                <div key={m.id} className="rounded-xl overflow-hidden aspect-[16/10] bg-surface-2 relative">
                  <SmartImage width={640} height={400} sizes="(min-width:640px) 33vw, 50vw" src={m.url} alt={m.alt} className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 rounded bg-black/60 text-white px-2 py-0.5 text-[10px] font-bold">
                    {m.kind}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Specs & Mileage (Single Source of Truth) */}
          <section id="specs" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display font-bold text-xl">
                Specifications &amp; Mileage ({selectedVariant?.name})
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(!reportOpen)}
                className="text-xs font-semibold text-muted hover:text-coral inline-flex items-center gap-1"
              >
                <Flag className="w-3.5 h-3.5" /> Report incorrect spec
              </button>
            </div>

            {ownerAvgMileage && (
              <div className="rounded-xl bg-cobalt/10 border border-cobalt/20 p-3 text-xs flex flex-wrap gap-4">
                <span>
                  ARAI Claimed: <strong>{String(baseSpecs.mileageArai || baseSpecs.mileage || "N/A")} kmpl</strong>
                </span>
                <span>
                  Owner-Reported Avg: <strong className="text-cobalt">{ownerAvgMileage} kmpl</strong> ({reviewList.length} reviews)
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {specEntries.map(([k, val]) => (
                <div key={k} className="rounded-xl bg-surface-2 p-3">
                  <div className="text-[11px] uppercase text-muted font-semibold">{k.replace(/([A-Z])/g, " $1")}</div>
                  <div className="font-bold text-sm mt-0.5">{String(val)}</div>
                </div>
              ))}
            </div>

            {reportOpen && (
              <form onSubmit={submitSpecReport} className="p-4 rounded-xl bg-surface-2 space-y-3 text-xs">
                <div className="font-bold">Report Incorrect Specification</div>
                <input
                  value={reportField}
                  onChange={(e) => setReportField(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-surface border border-border"
                  placeholder="Field name (e.g. Boot space)"
                />
                <textarea
                  required
                  value={reportMsg}
                  onChange={(e) => setReportMsg(e.target.value)}
                  className="w-full p-3 rounded-lg bg-surface border border-border"
                  placeholder="Describe the discrepancy..."
                  rows={2}
                />
                {reportDone && <p className="text-success font-semibold">Thank you! Our data team will review this.</p>}
                <button type="submit" className="rounded-lg bg-cobalt text-white px-4 py-2 font-bold">
                  Submit Report
                </button>
              </form>
            )}
          </section>

          {/* Expert Review */}
          <section id="expert" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl">Sorts Vahan Expert Verdict</h2>
              {model.expertScore && (
                <span className="rounded-xl bg-cobalt text-white px-3 py-1.5 font-display font-extrabold text-sm">
                  {model.expertScore}/10
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(model.expertScores).map(([cat, score]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold capitalize">
                    <span>{cat}</span>
                    <span>{score}/10</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                    <div className="h-full bg-cobalt rounded-full" style={{ width: `${(score / 10) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-success/10 p-4 space-y-2">
                <div className="font-bold text-success uppercase">Pros</div>
                {model.pros.map((p, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <Check className="w-4 h-4 text-success shrink-0" />
                    <span>{p}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-danger/10 p-4 space-y-2">
                <div className="font-bold text-danger uppercase">Cons</div>
                {model.cons.map((c, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <X className="w-4 h-4 text-danger shrink-0" />
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            </div>

            {model.verdict && <p className="text-sm text-muted italic">&ldquo;{model.verdict}&rdquo;</p>}
          </section>

          {/* User Reviews */}
          <section id="reviews" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl">Owner Reviews ({reviewList.length})</h2>
              <select
                value={reviewSort}
                onChange={(e) => setReviewSort(e.target.value as typeof reviewSort)}
                className="h-9 px-3 rounded-lg bg-surface-2 border border-border text-xs"
              >
                <option value="helpful">Most Helpful</option>
                <option value="latest">Latest</option>
                <option value="positive">Most Positive</option>
                <option value="critical">Most Critical</option>
              </select>
            </div>

            <div className="space-y-3">
              {sortedReviews.map((r) => (
                <div key={r.id} className="rounded-xl bg-surface-2 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm">{r.title}</div>
                    <button
                      type="button"
                      onClick={() => markHelpful(r.id)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-cobalt"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" /> Helpful ({r.helpful})
                    </button>
                  </div>
                  <p className="text-xs text-muted">{r.body}</p>
                  <div className="text-[11px] text-muted flex flex-wrap gap-3">
                    <span>By {r.userName}</span>
                    <span>{r.ownershipMonths} months owned</span>
                    <span>{r.kmDriven.toLocaleString("en-IN")} km driven</span>
                    {r.reportedMileage && <span className="text-cobalt font-semibold">{r.reportedMileage} kmpl</span>}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={submitReview} className="border-t border-border pt-4 space-y-3 text-xs">
              <div className="font-bold text-sm">Write an Owner Review</div>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={revRating === n}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => setRevRating(n)}
                    className={`text-xl leading-none ${n <= revRating ? "text-amber-500" : "text-muted"}`}
                  >
                    ★
                  </button>
                ))}
                <span className="ml-2 text-muted">{revRating ? `${revRating}/5` : "Tap to rate"}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Review headline"
                  className="h-10 px-3 rounded-lg bg-surface-2 border border-border"
                />
                <input
                  type="number"
                  step="0.1"
                  value={revMileage}
                  onChange={(e) => setRevMileage(e.target.value)}
                  placeholder="Real-world mileage (kmpl)"
                  className="h-10 px-3 rounded-lg bg-surface-2 border border-border"
                />
              </div>
              <textarea
                required
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
                rows={3}
                placeholder="Share your ownership experience..."
                className="w-full p-3 rounded-lg bg-surface-2 border border-border"
              />
              {revSubmitted && (
                <p className="text-success font-semibold">Review submitted for moderation! It will appear once approved.</p>
              )}
              {revError && <p className="text-danger font-semibold">{revError}</p>}
              <button type="submit" className="rounded-[10px] bg-cobalt text-white px-5 py-2.5 font-bold">
                Submit Review
              </button>
            </form>
          </section>

          {/* EMI Calculator */}
          {(selectedVariant?.onRoad.onRoadTotal ?? selectedVariant?.onRoad.exShowroom ?? minOnRoad) > 0 && (
            <EmiCalculatorWidget
              key={selectedVariant?.id ?? "default"}
              vehiclePrice={selectedVariant?.onRoad.onRoadTotal ?? selectedVariant?.onRoad.exShowroom ?? minOnRoad}
              modelName={`${model.brandName} ${model.name}${selectedVariant ? ` · ${selectedVariant.name}` : ""}`}
            />
          )}

          {/* 5-Year Total Cost of Ownership */}
          {(selectedVariant?.onRoad.onRoadTotal ?? selectedVariant?.onRoad.exShowroom ?? minOnRoad) > 0 && (
            <TotalCostOfOwnership
              modelName={`${model.brandName} ${model.name}`}
              vehicleType={model.type}
              onRoadPrice={selectedVariant?.onRoad.onRoadTotal ?? selectedVariant?.onRoad.exShowroom ?? minOnRoad}
              fuel={selectedVariant?.fuel ?? "Petrol"}
              claimedMileage={Number(selectedVariant?.specs?.mileageArai ?? selectedVariant?.specs?.mileage ?? 0) || null}
              rangeKm={Number(selectedVariant?.specs?.rangeKm ?? 0) || null}
              batteryKwh={Number(selectedVariant?.specs?.batteryKwh ?? 0) || null}
              reportedMileages={reviewList.map((r) => r.reportedMileage).filter((m): m is number => typeof m === "number" && m > 0)}
            />
          )}

          {/* FAQs */}
          <section id="faqs" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-xl">Frequently Asked Questions</h2>
            {faqs.map((f) => (
              <div key={f.id} className="border border-border rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)}
                  className="w-full p-4 text-left text-sm font-bold flex items-center justify-between hover:bg-surface-2"
                >
                  <span>{f.question}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === f.id ? "rotate-180" : ""}`} />
                </button>
                {openFaq === f.id && <div className="px-4 pb-4 text-xs text-muted">{f.answer}</div>}
              </div>
            ))}
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6">
          {sidebarAd && <AdSlot ad={sidebarAd} page={modelBaseUrl} citySlug={currentCity.slug} />}

          {/* Dealers in City */}
          <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Dealers in {currentCity.name}</h3>
              <Link href={`/dealers/${model.brandSlug}/${currentCity.slug}`} className="text-xs text-cobalt font-semibold">
                View All
              </Link>
            </div>
            {dealers.length === 0 ? (
              <p className="text-xs text-muted">Showrooms available across {currentCity.name}. Request a callback for nearest branch.</p>
            ) : (
              dealers.slice(0, 3).map((d) => (
                <div key={d.id} className="rounded-xl bg-surface-2 p-3 text-xs space-y-1">
                  <div className="font-bold">{d.name}</div>
                  <div className="text-muted flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-coral" />
                    <span>{d.address}</span>
                  </div>
                  <div className="text-cobalt font-semibold flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {d.phone}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Price in Other Cities — same engine, each city priced with its own state rules */}
          <div className="rounded-[18px] border border-border bg-surface p-5 space-y-3">
            <h3 className="font-display font-bold text-base">{model.name} price in other cities</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th scope="col" className="py-1.5 font-semibold">City</th>
                  <th scope="col" className="py-1.5 font-semibold text-right">From (on-road)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cityPrices.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2">
                      <Link href={`${modelBaseUrl}/price-in-${c.slug}`} className="font-semibold hover:text-accent">
                        {c.name}
                      </Link>
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {c.onRoadMin !== null ? formatINR(c.onRoadMin) : c.exMin !== null ? <span className="text-muted" title={c.note ?? undefined}>{formatINR(c.exMin)} ex-showroom</span> : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Model-linked News */}
          {articles.length > 0 && (
            <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
              <h3 className="font-display font-bold text-base">Related Stories</h3>
              {articles.slice(0, 4).map((a) => (
                <Link key={a.id} href={`/news/${a.slug}`} className="flex items-center gap-3 group">
                  <SmartImage width={128} height={96} src={a.coverUrl} alt={a.title} className="w-16 h-12 rounded-lg object-cover shrink-0" />
                  <span className="text-xs font-semibold group-hover:text-cobalt line-clamp-2">{a.title}</span>
                </Link>
              ))}
            </div>
          )}

          {/* Brochure Download (only when the model has a real brochure link) */}
          {safeHref(model.brochureUrl) && (
            <a
              id="brochure"
              href={safeHref(model.brochureUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="scroll-mt-36 w-full rounded-[14px] border border-border bg-surface p-4 flex items-center justify-center gap-2 text-xs font-bold hover:border-cobalt transition"
            >
              <Download className="w-4 h-4 text-cobalt" /> Download {model.name} Brochure
            </a>
          )}
        </aside>
      </div>

      {/* Similar Vehicles */}
      {similar.length > 0 && (
        <section id="similar" className="scroll-mt-36 space-y-4 pt-6 border-t border-border">
          <h2 className="font-display font-extrabold text-2xl">Similar {model.type === "CAR" ? "Cars" : "Bikes"}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similar.slice(0, 4).map((s) => (
              <VehicleCard key={s.id} {...s} />
            ))}
          </div>
        </section>
      )}

      {leadKind && (
        <LeadModal
          open={true}
          onClose={() => setLeadKind(null)}
          kind={leadKind}
          modelId={model.id}
          modelName={`${model.brandName} ${model.name}`}
          cityId={currentCity.id}
          cityName={currentCity.name}
          variants={variants.map((v) => ({ id: v.id, name: v.name }))}
        />
      )}
    </div>
  );
}

