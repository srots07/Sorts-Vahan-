"use client";

import { isPublicSpec, specLabel, specValue } from "@/lib/spec-labels";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, Flag } from "lucide-react";
import { ModelHeader } from "./model/ModelHeader";
import { ModelVariantsSection, type ModelVariantItem } from "./model/ModelVariantsSection";
import { ModelReviewsSection, type ModelReviewItem } from "./model/ModelReviewsSection";
import { ModelSidebar } from "./model/ModelSidebar";
import { PriceBreakdown } from "./pricing/PriceBreakdown";
import { EmiCalculatorWidget } from "./EmiCalculatorWidget";
import { TotalCostOfOwnership } from "./TotalCostOfOwnership";
import { CommercialRoiCalculator } from "./CommercialRoiCalculator";
import { EvSubsidyChecker } from "./EvSubsidyChecker";
import { ModelHighlights } from "./model/ModelHighlights";
import { LeadModal } from "./LeadModal";
import { AdSlot, type AdData } from "./AdSlot";
import { VehicleCard, type VehicleCardProps } from "./VehicleCard";
import { useCompare } from "./CompareContext";
import { SmartImage } from "@/components/SmartImage";
import { useLocale } from "@/components/shell/LocaleContext";
import { getBrandUrl, getModelUrl } from "@/lib/utils";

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
  topAd = null,
  sidebarAd,
  midAd = null,
  bottomAd = null,
  initialTab,
  cityPrices,
}: {
  model: {
    id: string;
    name: string;
    slug: string;
    type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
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
  variants: ModelVariantItem[];
  colours: Array<{ id: string; name: string; hex: string; hex2: string | null; priceDelta: number; imageUrl: string | null }>;
  media: Array<{ id: string; kind: string; url: string; alt: string; colourId: string | null }>;
  faqs: Array<{ id: string; question: string; answer: string }>;
  reviews: ModelReviewItem[];
  dealers: Array<{ id: string; name: string; address: string; phone: string; hours: string }>;
  articles: Array<{ id: string; title: string; slug: string; kind: string; coverUrl: string }>;
  similar: VehicleCardProps[];
  cities: Array<{ id: string; name: string; slug: string }>;
  currentCity: { id: string; name: string; slug: string; state: string };
  topAd?: AdData | null;
  sidebarAd: AdData | null;
  midAd?: AdData | null;
  bottomAd?: AdData | null;
  initialTab?: string;
  cityPrices: Array<{ id: string; name: string; slug: string; onRoadMin: number | null; exMin: number | null; note: string | null }>;
}) {
  const { t } = useLocale();
  const { addItem, hasItem } = useCompare();
  // Syncs across the price breakup, variants table, specs section, and EMI calculator.
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id || "");
  const [mediaKind, setMediaKind] = useState("ALL");
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [leadKind, setLeadKind] = useState<"OFFER" | "TEST_DRIVE" | "ONROAD" | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(faqs[0]?.id || null);

  // Notify me state
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifySent, setNotifySent] = useState(false);
  const [notifyError, setNotifyError] = useState("");

  // Spec report state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportField, setReportField] = useState("Mileage / Range");
  const [reportMsg, setReportMsg] = useState("");
  const [reportDone, setReportDone] = useState(false);

  // Review state
  const [reviewList, setReviewList] = useState(reviews);

  // Deep-link tab routes like /[segment]/[model]/variants or /price-in-mumbai scroll smoothly to the matching section.
  useEffect(() => {
    if (!initialTab) return;
    const targetId = initialTab.startsWith("price-in-") ? "price" : initialTab;
    const el = document.getElementById(targetId);
    if (el) {
      const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72 - 52 - 8);
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }, [initialTab]);

  const discontinued = model.status === "DISCONTINUED";
  const lastPrices = variants.map((v) => v.exShowroomPrice).filter((p) => p > 0);
  const lastPriceMin = lastPrices.length ? Math.min(...lastPrices) : 0;
  const lastPriceMax = lastPrices.length ? Math.max(...lastPrices) : 0;
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  const onRoadComplete = variants.length > 0 && variants.every((v) => v.onRoad.onRoadTotal !== null);
  const minOnRoad = variants.length
    ? onRoadComplete
      ? variants[0].onRoad.onRoadTotal!
      : variants[0].onRoad.exShowroom
    : model.expectedPriceMin ?? 0;
  const priceComingSoon = variants.length === 0 && !model.expectedPriceMin;
  const priceNote = variants.length && !onRoadComplete ? `Ex-showroom · on-road price for ${currentCity.state} not available yet` : null;

  const ratingValues = reviewList.flatMap((r) => Object.values(r.ratings).filter((v): v is number => typeof v === "number"));
  const userRating = ratingValues.length ? ratingValues.reduce((a, b) => a + b, 0) / ratingValues.length : null;
  const maxOnRoad = variants.length
    ? onRoadComplete
      ? variants[variants.length - 1].onRoad.onRoadTotal!
      : variants[variants.length - 1].onRoad.exShowroom
    : model.expectedPriceMax ?? 0;

  const filteredMedia = useMemo(
    () => (mediaKind === "ALL" ? media : media.filter((m) => m.kind === mediaKind)),
    [media, mediaKind]
  );

  const ownerAvgMileage = useMemo(() => {
    const valid = reviewList.map((r) => r.reportedMileage).filter((m): m is number => typeof m === "number" && m > 0);
    if (valid.length === 0) return null;
    return (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1);
  }, [reviewList]);

  const baseSpecs = selectedVariant?.specs || {};
  const specEntries = Object.entries(baseSpecs).filter(([k, val]) => isPublicSpec(k) && val !== 0 && val !== undefined && val !== "");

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

  const modelBaseUrl = getModelUrl(model.type, model.brandSlug, model.slug);
  const categoryHref =
    model.type === "CAR"
      ? "/new-cars"
      : model.type === "TRUCK"
        ? "/new-trucks"
        : model.type === "AUTO"
          ? "/new-autos"
          : model.type === "BUS"
            ? "/new-buses"
          : "/new-bikes";
  const categoryLabel =
    model.type === "CAR"
      ? t("cars")
      : model.type === "TRUCK"
        ? t("trucks")
        : model.type === "AUTO"
          ? t("autoThreeWheel")
          : t("bikes");
  const brandHref = getBrandUrl(model.type, model.brandSlug);

  const effectiveVariantPrice = selectedVariant?.onRoad.onRoadTotal ?? selectedVariant?.onRoad.exShowroom ?? minOnRoad;

  return (
    <div className="container-sv py-6 pb-28 lg:pb-6 space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-foreground">{t("home")}</Link>
        <span>/</span>
        <Link href={categoryHref} className="hover:text-foreground">{categoryLabel}</Link>
        <span>/</span>
        <Link href={brandHref} className="hover:text-foreground">{model.brandName}</Link>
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

      {topAd && <AdSlot ad={topAd} page={modelBaseUrl} citySlug={currentCity.slug} variant="banner" />}

      <ModelHighlights
        type={model.type}
        bodyType={model.bodyType}
        fuel={selectedVariant?.fuel ?? ""}
        specs={baseSpecs}
      />

      {discontinued && (
        <section
          id="discontinued"
          className="rounded-[14px] border border-danger/40 bg-danger/10 p-6 space-y-2"
          aria-label="Discontinued"
        >
          <div className="text-xs font-bold uppercase tracking-wide text-danger">Discontinued</div>
          <p className="text-sm font-semibold">
            The {model.brandName} {model.name} has been discontinued and is no longer sold new in India.
          </p>
          {lastPriceMin > 0 && (
            <p className="text-sm text-muted">
              Last ex-showroom price:{" "}
              <strong className="text-foreground">
                {inr(lastPriceMin)}
                {lastPriceMax > lastPriceMin ? ` – ${inr(lastPriceMax)}` : ""}
              </strong>
            </p>
          )}
        </section>
      )}

      {/* Offers + colours (anchors for the section tab bar) */}
      {!discontinued && (
      <div className="grid gap-6 md:grid-cols-2">
        <section id="offers" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-3">
          <h2 className="font-display font-bold text-xl">{t("offersOnThe")} {model.name}</h2>
          <p className="text-sm text-muted">
            Dealer discounts, exchange bonuses and finance schemes change every month. Share your number and partner dealers in{" "}
            <strong className="text-foreground">{currentCity.name}</strong> will send you their best current offer
            {dealers.length ? ` (${dealers.length} dealer${dealers.length > 1 ? "s" : ""} nearby)` : ""}.
          </p>
          <button type="button" onClick={() => setLeadKind("OFFER")} className="h-11 px-5 rounded-full bg-cta text-white text-sm font-bold">
            {t("getBestOffer")}
          </button>
        </section>

        <section id="colours" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-3">
          <h2 className="font-display font-bold text-xl">{model.name} {t("coloursTitle")}</h2>
          {colours.length ? (
            <ul className="flex flex-wrap gap-3">
              {colours.map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  <span
                    className="h-8 w-8 rounded-full border border-border"
                    style={{ background: c.hex2 ? `linear-gradient(135deg, ${c.hex} 50%, ${c.hex2} 50%)` : c.hex }}
                    aria-hidden="true"
                  />
                  {c.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Colour options will be listed soon.</p>
          )}
        </section>
      </div>
      )}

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
                    className="h-10 px-3 rounded-lg bg-surface border border-border text-xs flex-1"
                  />
                  <button type="submit" className="rounded-lg bg-coral text-white px-4 py-2 text-xs font-bold">
                    Notify Me
                  </button>
                  {notifyError && <span className="self-center text-xs font-semibold text-danger">{notifyError}</span>}
                </form>
              )}
            </div>
          )}

          {/* On-Road Price Breakup (not shown for discontinued models: they can't be bought new) */}
          {!discontinued && (
          <section id="price" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div>
              <h2 className="font-display font-bold text-xl">
                {model.name} {t("onRoadPriceIn")} {currentCity.name}
              </h2>
              <p className="text-xs text-muted">{t("roadTaxCaption")}</p>
            </div>
            {selectedVariant ? (
              <PriceBreakdown variantId={selectedVariant.id} onVariantChange={setSelectedVariantId} compact />
            ) : (
              <p className="text-xs text-muted">On-road price breakup will be available once variant pricing is published.</p>
            )}
          </section>
          )}

          <ModelVariantsSection
            brandName={model.brandName}
            modelName={model.name}
            variants={variants}
            selectedVariantId={selectedVariant?.id || ""}
            onSelectVariant={setSelectedVariantId}
            cityName={currentCity.name}
          />

          {midAd && <AdSlot ad={midAd} page={modelBaseUrl} citySlug={currentCity.slug} variant="banner" />}

          {/* Image Gallery by Category (a discontinued model keeps only its one hero photo) */}
          {!discontinued && (
          <section id="gallery" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl">Images by Category</h2>
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "EXTERIOR", "INTERIOR", "DASHBOARD", "SEATS", "BOOT"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMediaKind(k)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      mediaKind === k ? "bg-cobalt text-white" : "bg-surface-2 text-muted"
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
            {filteredMedia.length === 0 ? (
              <p className="text-xs text-muted">No images found in this category yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(showAllPhotos ? filteredMedia : filteredMedia.slice(0, 9)).map((m) => (
                  <div key={m.id} className="rounded-[14px] overflow-hidden aspect-[16/10] bg-surface-2 relative">
                    <SmartImage width={640} height={400} sizes="(min-width:640px) 33vw, 50vw" src={m.url} alt={m.alt} className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 rounded bg-black/60 text-white px-2 py-0.5 text-xs font-bold">
                      {m.kind}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {filteredMedia.length > 9 && (
              <button type="button" onClick={() => setShowAllPhotos((x) => !x)} aria-expanded={showAllPhotos} className="w-full rounded-lg border border-border bg-surface-2 py-2.5 text-xs font-bold hover:border-accent">
                {showAllPhotos ? t("showFewerPhotos") : `${t("showAllPhotos")} (${filteredMedia.length})`}
              </button>
            )}
          </section>
          )}

          {/* Specs & Mileage */}
          <section id="specs" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display font-bold text-xl">
                {t("specsAndMileage")} {selectedVariant ? `(${selectedVariant.name})` : ""}
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(!reportOpen)}
                className="text-xs font-semibold text-muted hover:text-coral inline-flex items-center gap-1"
              >
                <Flag className="w-3.5 h-3.5" /> {t("reportIncorrectSpec")}
              </button>
            </div>

            {ownerAvgMileage && (
              <div className="rounded-[14px] bg-cobalt/10 border border-cobalt/20 p-3 text-xs flex flex-wrap gap-4">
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
                <div key={k} className="rounded-[14px] bg-surface-2 p-3">
                  <div className="text-xs uppercase text-muted font-semibold">{specLabel(k)}</div>
                  <div className="font-bold text-sm mt-0.5 break-words">{specValue(val)}</div>
                </div>
              ))}
            </div>

            {reportOpen && (
              <form onSubmit={submitSpecReport} className="p-4 rounded-[14px] bg-surface-2 space-y-3 text-xs">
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

          <ModelReviewsSection
            modelId={model.id}
            expertScore={model.expertScore}
            expertScores={model.expertScores}
            pros={model.pros}
            cons={model.cons}
            verdict={model.verdict}
            reviewList={reviewList}
            onReviewsChange={setReviewList}
          />

          {effectiveVariantPrice > 0 && (
            <>
              <EmiCalculatorWidget
                key={selectedVariant?.id ?? "default"}
                vehiclePrice={effectiveVariantPrice}
                modelName={`${model.brandName} ${model.name}${selectedVariant ? ` · ${selectedVariant.name}` : ""}`}
              />
              <TotalCostOfOwnership
                modelName={`${model.brandName} ${model.name}`}
                vehicleType={model.type}
                onRoadPrice={effectiveVariantPrice}
                fuel={selectedVariant?.fuel ?? "Petrol"}
                claimedMileage={Number(selectedVariant?.specs?.mileageArai ?? selectedVariant?.specs?.mileage ?? 0) || null}
                rangeKm={Number(selectedVariant?.specs?.rangeKm ?? 0) || null}
                batteryKwh={Number(selectedVariant?.specs?.batteryKwh ?? 0) || null}
                reportedMileages={reviewList.map((r) => r.reportedMileage).filter((m): m is number => typeof m === "number" && m > 0)}
              />
              {(model.type === "TRUCK" || model.type === "AUTO" || model.type === "BUS") && (
                <CommercialRoiCalculator
                  modelName={`${model.brandName} ${model.name}`}
                  vehicleType={model.type}
                  onRoadPrice={effectiveVariantPrice}
                  fuel={selectedVariant?.fuel ?? (model.type === "AUTO" ? "CNG" : "Diesel")}
                  claimedMileage={Number(selectedVariant?.specs?.mileageArai ?? selectedVariant?.specs?.mileage ?? 0) || null}
                  rangeKm={Number(selectedVariant?.specs?.rangeKm ?? 0) || null}
                  batteryKwh={Number(selectedVariant?.specs?.batteryKwh ?? 0) || null}
                />
              )}
              {(selectedVariant?.fuel ?? "").toLowerCase().includes("electric") && (
                <EvSubsidyChecker
                  defaultType={model.type === "BUS" ? "TRUCK" : model.type}
                  defaultPrice={selectedVariant?.exShowroomPrice ?? effectiveVariantPrice}
                  defaultKwh={Number(selectedVariant?.specs?.batteryKwh ?? 0) || undefined}
                  modelName={`${model.brandName} ${model.name}`}
                />
              )}
            </>
          )}

          {/* FAQs */}
          <section id="faqs" className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-xl">{t("faqsTitle")}</h2>
            {faqs.length === 0 ? (
              <p className="text-xs text-muted">FAQs for {model.name} will be added shortly.</p>
            ) : (
              faqs.map((f) => (
                <div key={f.id} className="border border-border rounded-[14px] overflow-hidden">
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
              ))
            )}
          </section>
        </div>

        <ModelSidebar
          modelName={model.name}
          brandSlug={model.brandSlug}
          brochureUrl={model.brochureUrl}
          modelBaseUrl={modelBaseUrl}
          currentCity={currentCity}
          dealers={dealers}
          cityPrices={cityPrices}
          articles={articles}
          sidebarAd={sidebarAd}
          onRequestBrochure={() => setLeadKind("OFFER")}
        />
      </div>

      {bottomAd && <AdSlot ad={bottomAd} page={modelBaseUrl} citySlug={currentCity.slug} variant="banner" />}

      {/* Similar Vehicles */}
      <section id="similar" className="scroll-mt-36 space-y-4 pt-6 border-t border-border">
        <h2 className="font-display font-extrabold text-2xl">
          {t("similarTitle")} {model.type === "CAR" ? t("cars") : model.type === "TRUCK" ? t("trucks") : model.type === "AUTO" ? t("autoThreeWheel") : model.type === "BUS" ? t("buses") : t("bikes")}
        </h2>
        {similar.length === 0 ? (
          <p className="text-xs text-muted">Explore all models in {categoryLabel} to compare alternatives.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similar.slice(0, 4).map((s) => (
              <VehicleCard key={s.id} {...s} />
            ))}
          </div>
        )}
      </section>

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
