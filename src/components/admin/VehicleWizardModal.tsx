"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Plus, Trash2, Copy, Check, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { formatINR, slugify } from "@/lib/utils";
import { BIKE_TRANSMISSIONS, CAR_TRANSMISSIONS, normalizeTransmission } from "@/lib/transmissions";

interface FeatureCatalogItem {
  key: string;
  label: string;
  group: string;
  type: "BOOLEAN" | "NUMBER" | "TEXT" | "ENUM";
  unit?: string | null;
  options: string[];
  appliesTo: string;
  isKey: boolean;
}

interface WizardProps {
  open: boolean;
  initialType?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  editModelId?: string | null;
  brands: Array<{ id: string; name: string; types: string[] }>;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const STEPS = [
  "1. Basics",
  "2. Powertrains",
  "3. Variants",
  "4. Features Matrix",
  "5. Dimensions & Safety",
  "6. Colours",
  "7. Media",
  "8. Expert Review",
  "9. FAQs",
  "10. SEO & Publish",
];

const CAR_BODIES = ["Hatchback", "Sedan", "Compact SUV", "SUV", "MUV", "Coupe", "Pickup", "Convertible"];
const BIKE_BODIES = ["Commuter", "Street", "Sports", "Super Bike", "Cruiser", "Cafe Racer", "Scrambler", "Adventure", "Tourer", "Scooter", "Maxi-Scooter", "Moped"];
const TRUCK_BODIES = ["Mini Truck", "Pickup Truck", "Commercial Truck", "Tipper", "Trailer", "Tractor Trailer"];
const BUS_BODIES = ["School Bus", "Staff Bus", "Mini Bus", "City Bus", "Coach", "Intercity Bus", "Bus Chassis"];
const AUTO_BODIES = ["Auto Rickshaw", "Auto Goods Carrier", "EV Auto Rickshaw", "3 Wheeler", "E Rickshaw"];

export function VehicleWizardModal({ open, initialType = "CAR", editModelId, brands, onClose, onSaved }: WizardProps) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [catalog, setCatalog] = useState<FeatureCatalogItem[]>([]);
  const [featSearch, setFeatSearch] = useState("");

  // Step 1: Basics
  const [type, setType] = useState<"CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS">(initialType);
  const typeBrands = useMemo(
    () => brands.filter((b) => b.types.includes(type)),
    [brands, type]
  );
  const [brandId, setBrandId] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [bodyType, setBodyType] = useState("SUV");
  const [segment, setSegment] = useState("Compact SUV");
  const [status, setStatus] = useState<"DRAFT" | "RUMOURED" | "UPCOMING" | "LAUNCHED" | "DISCONTINUED" | "ARCHIVED">("LAUNCHED");
  const [modelYear, setModelYear] = useState("2026");
  const [generation, setGeneration] = useState("");
  const [launchDate, setLaunchDate] = useState("");
  const [seating, setSeating] = useState("5");
  const [showroomChannel, setShowroomChannel] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");

  // Step 2: Powertrains & Transmissions
  const [powertrains, setPowertrains] = useState([
    {
      fuel: "PETROL" as "PETROL" | "DIESEL" | "CNG" | "ELECTRIC" | "HYBRID" | "LPG",
      engineName: "1.2L Turbo Petrol",
      engineCc: 1199,
      cylinders: 3,
      powerBhp: 118,
      powerRpm: 5500,
      torqueNm: 170,
      torqueRpm: 1750,
      emissionNorm: "BS6 Phase 2",
      turbo: true,
      idleStartStop: true,
      batteryKwh: 0,
      motorKw: 0,
      rangeKmClaimed: 0,
      chargeAcHours: 0,
      chargeDcMins: 0,
      chargerType: "",
      cngTankLitresWaterEq: 0,
      petrolTankLitres: 44,
      transmissions: [
        { type: "MANUAL" as const, gears: 6, paddleShifters: false, araiMileage: 17.5, realWorldMileage: 14.5, zeroTo60: 4.8, zeroTo100: 10.8, topSpeed: 180 },
      ],
    },
  ]);

  // Step 3: Variants
  const [variants, setVariants] = useState([
    {
      /** Existing variant id when editing; the API updates that variant instead of replacing it. */
      id: undefined as string | undefined,
      name: "Smart",
      code: "SM-MT",
      trimRank: 1,
      fuel: "Petrol",
      transmission: "Manual",
      powertrainIdx: 0,
      transmissionIdx: 0,
      drivetrain: "FWD",
      availability: "In Stock",
      description: "",
      exShowroomPrice: 800000,
      isBase: true,
      isTop: false,
      status: "PUBLISHED" as const,
      featureValues: [] as Array<{ featureKey: string; value?: string | null; availability: "AVAILABLE" | "NOT_AVAILABLE" | "NOT_APPLICABLE" | "NOT_VERIFIED" }>,
    },
  ]);

  // Step 5: Dimensions, Chassis, Safety
  const [dims, setDims] = useState({
    lengthMm: 3995,
    widthMm: 1804,
    heightMm: 1620,
    wheelbaseMm: 2498,
    groundClearanceMm: 208,
    kerbWeightKg: 1250,
    bootLitres: 382,
    turningRadiusM: 5.1,
    fuelTankLitres: 44,
    seatHeightMm: 795,
    doors: 5,
  });
  const [chassis, setChassis] = useState({
    frontSuspension: "Independent MacPherson Strut",
    rearSuspension: "Twist Beam with Coil Spring",
    frontBrake: "Disc",
    rearBrake: "Drum",
    steeringType: "Electric Power Steering",
    absType: "DUAL" as "NONE" | "SINGLE" | "DUAL",
    tyreSizeFront: "215/60 R16",
    tyreSizeRear: "215/60 R16",
    wheelType: "ALLOY" as "ALLOY" | "STEEL" | "SPOKE",
    wheelSizeInch: 16,
  });
  const [safetyRating, setSafetyRating] = useState({
    agency: "GLOBAL_NCAP" as "BHARAT_NCAP" | "GLOBAL_NCAP" | "ASEAN_NCAP" | "NONE",
    adultStars: 5,
    childStars: 5,
    testedYear: 2024,
    reportUrl: "",
  });

  // Step 6: Colours
  const [colours, setColours] = useState([
    { name: "Cobalt Blue", hex: "#1B3FC4", hex2: "", imageUrl: "", priceDelta: 0 },
  ]);

  // Step 7: Media
  const [media, setMedia] = useState<
    Array<{ kind: "EXTERIOR" | "INTERIOR" | "DASHBOARD" | "ENGINE" | "BOOT" | "WHEEL" | "HIGHLIGHT"; url: string; alt: string; order: number; colourName: string }>
  >([]);
  const [brochureUrl, setBrochureUrl] = useState("");

  // Step 8: Expert Review
  const [expertScore, setExpertScore] = useState("8.7");
  const [prosText, setProsText] = useState("Strong safety package\nRefined powertrain");
  const [consText, setConsText] = useState("Rear seat width for 3 adults");
  const [verdict, setVerdict] = useState("");

  // Step 9: FAQs
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string }>>([]);

  // Step 10: SEO
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDesc, setSeoDesc] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [dataSource, setDataSource] = useState("Official Manufacturer Brochure");

  // Reset defaults when opening for new Car or Bike
  useEffect(() => {
    if (!open || editModelId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- seed defaults from initialType on mount; the parent remounts via key when the wizard opens
    setType(initialType);
    const matching = brands.filter((b) => b.types.includes(initialType));
    setBrandId(matching[0]?.id || "");
    if (initialType === "BIKE") {
      setBodyType("Cruiser");
      setSegment("350cc Classic");
      setSeating("2");
      setShowroomChannel("");
      setPowertrains((prev) => [
        {
          ...prev[0],
          fuel: "PETROL",
          engineName: "349cc Single-Cylinder",
          engineCc: 349,
          cylinders: 1,
          powerBhp: 20.2,
          torqueNm: 27,
          turbo: false,
          petrolTankLitres: 13,
          transmissions: [
            { type: "MANUAL", gears: 5, paddleShifters: false, araiMileage: 35, realWorldMileage: 32, zeroTo60: 4.5, zeroTo100: 14.0, topSpeed: 120 },
          ],
        },
      ]);
      setVariants((prev) => [
        { ...prev[0], id: undefined, name: "Standard", code: "STD", fuel: "Petrol", transmission: "Manual", drivetrain: "Chain Drive", exShowroomPrice: 195000 },
      ]);
      setDims((d) => ({ ...d, lengthMm: 2145, widthMm: 785, heightMm: 1090, wheelbaseMm: 1390, groundClearanceMm: 170, kerbWeightKg: 195, seatHeightMm: 805, fuelTankLitres: 13, bootLitres: 0 }));
      setChassis((c) => ({ ...c, frontSuspension: "41mm Telescopic Forks", rearSuspension: "Twin Tube Emulsion Shock", frontBrake: "300mm Disc", rearBrake: "270mm Disc", absType: "DUAL", wheelType: "SPOKE", wheelSizeInch: 19 }));
      setSafetyRating({ agency: "NONE", adultStars: 0, childStars: 0, testedYear: 2024, reportUrl: "" });
    } else if (initialType === "TRUCK") {
      setBodyType("Mini Truck");
      setSegment("Small Commercial");
      setSeating("2");
      setVariants((prev) => [
        { ...prev[0], id: undefined, name: "Standard", code: "STD", fuel: "Diesel", transmission: "Manual", drivetrain: "RWD", exShowroomPrice: 650000 },
      ]);
    } else if (initialType === "AUTO") {
      setBodyType("Auto Rickshaw");
      setSegment("Passenger 3-Wheeler");
      setSeating("4");
      setVariants((prev) => [
        { ...prev[0], id: undefined, name: "CNG", code: "CNG", fuel: "CNG", transmission: "Manual", drivetrain: "RWD", exShowroomPrice: 235000 },
      ]);
    } else if (initialType === "BUS") {
      setBodyType("Staff Bus");
      setSegment("Staff Bus");
      setSeating("32");
      setVariants((prev) => [
        { ...prev[0], id: undefined, name: "Standard", code: "STD", fuel: "Diesel", transmission: "Manual", drivetrain: "RWD", exShowroomPrice: 2500000 },
      ]);
    } else {
      setBodyType("SUV");
      setSegment("Compact SUV");
      setSeating("5");
    }
  }, [open, editModelId, initialType, brands]);

  // Keep brandId valid if user switches type manually inside wizard
  useEffect(() => {
    if (typeBrands.length > 0 && !typeBrands.some((b) => b.id === brandId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- keep the selected brand valid when the vehicle type changes
      setBrandId(typeBrands[0].id);
    }
  }, [type, typeBrands, brandId]);

  // Load FeatureCatalog + existing model if editing
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initialise step/error on mount; model data loads asynchronously below
    setStep(0);
    setError("");
    const url = editModelId ? `/api/admin/catalog?id=${encodeURIComponent(editModelId)}` : "/api/admin/catalog";
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (d.featureCatalog) setCatalog(d.featureCatalog);
        if (d.model) {
          const m = d.model;
          setType(m.type);
          setBrandId(m.brandId);
          setName(m.name);
          setSlug(m.slug);
          setBodyType(m.bodyType);
          setSegment(m.segment);
          setStatus(m.status);
          setModelYear(m.modelYear ? String(m.modelYear) : "2026");
          setGeneration(m.generation || "");
          setSeating(m.seating ? String(m.seating) : "5");
          setShowroomChannel(m.showroomChannel || "");
          setSummary(m.summary || "");
          setDescription(m.description || "");
          if (m.dimensions) setDims((prev) => ({ ...prev, ...m.dimensions }));
          if (m.chassis) setChassis((prev) => ({ ...prev, ...m.chassis }));
          if (m.safetyRating) setSafetyRating(m.safetyRating);
          if (m.powertrains?.length) setPowertrains(m.powertrains);
          if (m.variants?.length) {
            // Point each variant back at its own powertrain/transmission (by transmission id), not always the first.
            const ptList = (m.powertrains ?? []) as Array<{ transmissions?: Array<{ id: string }> }>;
            const locate = (trId: unknown) => {
              for (let p = 0; p < ptList.length; p++) {
                const t = (ptList[p].transmissions ?? []).findIndex((x) => x.id === trId);
                if (t !== -1) return { powertrainIdx: p, transmissionIdx: t };
              }
              return { powertrainIdx: 0, transmissionIdx: 0 };
            };
            setVariants(
              m.variants.map((v: Record<string, unknown>, idx: number) => ({
                id: String(v.id),
                name: String(v.name),
                code: (v.code as string) || "",
                trimRank: Number(v.trimRank || idx + 1),
                fuel: String(v.fuel),
                transmission: String(v.transmission),
                ...locate(v.transmissionId),
                drivetrain: (v.drivetrain as string) || "FWD",
                availability: (v.availability as string) || "In Stock",
                description: (v.description as string) || "",
                exShowroomPrice: Number(v.exShowroomPrice),
                isBase: Boolean(v.isBase),
                isTop: Boolean(v.isTop),
                status: (v.status as "PUBLISHED") || "PUBLISHED",
                featureValues: (v.featureValues as typeof variants[0]["featureValues"]) || [],
              }))
            );
          }
          if (m.colours?.length) setColours(m.colours);
          if (m.media?.length)
            setMedia(
              m.media.map((x: (typeof media)[number] & { colourId?: string | null }) => ({
                kind: x.kind,
                url: x.url,
                alt: x.alt,
                order: x.order,
                colourName: m.colours?.find((c: { id: string; name: string }) => c.id === x.colourId)?.name ?? "",
              }))
            );
          if (m.faqs?.length) setFaqs(m.faqs);
          setProsText((m.pros || []).join("\n"));
          setConsText((m.cons || []).join("\n"));
          setVerdict(m.verdict || "");
          setExpertScore(m.expertScore ? String(m.expertScore) : "8.5");
          setBrochureUrl(m.brochureUrl || "");
          setSeoTitle(m.seoTitle || "");
          setSeoDesc(m.seoDesc || "");
        }
      })
      .catch(() => {});
  }, [open, editModelId]);

  const filteredCatalog = useMemo(() => {
    return catalog.filter(
      (f) =>
        (f.appliesTo === "BOTH" || f.appliesTo === type) &&
        (!featSearch.trim() || f.label.toLowerCase().includes(featSearch.toLowerCase()) || f.group.toLowerCase().includes(featSearch.toLowerCase()))
    );
  }, [catalog, type, featSearch]);

  const priceStats = useMemo(() => {
    const prices = variants.map((v) => v.exShowroomPrice).filter((p) => p > 0);
    if (!prices.length) return { min: 0, max: 0 };
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [variants]);

  const setVariantFeature = (vIdx: number, key: string, availability: "AVAILABLE" | "NOT_AVAILABLE" | "NOT_APPLICABLE" | "NOT_VERIFIED", value?: string) => {
    setVariants((prev) =>
      prev.map((v, idx) => {
        if (idx !== vIdx) return v;
        const others = v.featureValues.filter((f) => f.featureKey !== key);
        return { ...v, featureValues: [...others, { featureKey: key, availability, value: value ?? null }] };
      })
    );
  };

  const copyFeaturesFromLower = (vIdx: number) => {
    if (vIdx <= 0) return;
    setVariants((prev) =>
      prev.map((v, idx) => (idx === vIdx ? { ...v, featureValues: [...prev[vIdx - 1].featureValues] } : v))
    );
  };

  const autoGenerateFaqs = () => {
    const bName = brands.find((b) => b.id === brandId)?.name || "";
    const pt = powertrains[0];
    const tr = pt?.transmissions[0];
    setFaqs([
      {
        question: `What is the ex-showroom price range of ${bName} ${name}?`,
        answer: `${bName} ${name} is priced between ${formatINR(priceStats.min)} and ${formatINR(priceStats.max)} (ex-showroom).`,
      },
      {
        question: `What is the claimed mileage of ${bName} ${name}?`,
        answer: pt?.fuel === "ELECTRIC" ? `It offers a claimed range of ${pt.rangeKmClaimed} km per charge.` : `ARAI-certified mileage is ${tr?.araiMileage || "N/A"} kmpl.`,
      },
      {
        question: `What is the ground clearance and NCAP safety rating of ${bName} ${name}?`,
        answer: `Ground clearance is ${dims.groundClearanceMm} mm. Safety rating: ${safetyRating.agency === "NONE" ? "Not tested yet" : `${safetyRating.adultStars} stars (${safetyRating.agency})`}.`,
      },
    ]);
  };

  const submitWizard = async (publishStatus: typeof status) => {
    setError("");
    setSaving(true);
    try {
      const payload = {
        id: editModelId || undefined,
        type,
        brandId,
        name,
        slug: slug || slugify(name),
        bodyType,
        segment,
        status: publishStatus,
        modelYear: modelYear ? Number(modelYear) : null,
        generation: generation || null,
        launchDate: launchDate || null,
        seating: seating ? Number(seating) : null,
        showroomChannel: showroomChannel || null,
        summary,
        description: description || null,
        dataSource,
        powertrains,
        variants,
        dimensions: dims,
        chassis,
        safetyRating,
        colours: colours.map((c) => ({ ...c, hex2: c.hex2 || null, imageUrl: c.imageUrl || null })),
        media,
        pros: prosText.split("\n").map((s) => s.trim()).filter(Boolean),
        cons: consText.split("\n").map((s) => s.trim()).filter(Boolean),
        verdict: verdict || null,
        expertScore: expertScore ? Number(expertScore) : null,
        faqs,
        brochureUrl: brochureUrl || null,
        seoTitle: seoTitle || null,
        seoDesc: seoDesc || null,
        seoKeywords: seoKeywords.split(",").map((s) => s.trim()).filter(Boolean),
      };

      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save vehicle");
      onSaved(`${name} saved (${publishStatus}) with ${variants.length} variants!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl max-h-[92vh] rounded-[16px] bg-surface border border-border shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-coral">
              Sorts Vahan {type === "CAR" ? "Car" : "Bike & Scooter"} Catalog Wizard
            </span>
            <h2 className="font-display font-extrabold text-xl">
              {editModelId ? `Edit ${name || (type === "CAR" ? "Car" : "Bike")}` : `Add New ${type === "CAR" ? "Car" : "Bike / Scooter"}`}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-surface-2" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="px-6 py-3 border-b border-border bg-surface-2/50 flex gap-1.5 overflow-x-auto text-[11px] font-bold">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`px-3 py-1.5 rounded-full whitespace-nowrap transition ${
                step === idx ? "bg-cobalt text-white" : idx < step ? "bg-success/15 text-success" : "bg-surface border border-border text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {error && (
            <div className="rounded-xl bg-danger/10 border border-danger/30 text-danger px-4 py-3 font-semibold">
              {error}
            </div>
          )}

          {/* STEP 1: BASICS */}
          {step === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="font-bold block mb-1">Category</label>
                <select value={type} onChange={(e) => setType(e.target.value as "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS")} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
                  <option value="CAR">Car / EV Car</option>
                  <option value="BIKE">Bike / Scooter / EV Two-Wheeler</option>
                  <option value="TRUCK">Commercial Truck / Pickup / Tipper / Trailer</option>
                  <option value="AUTO">Auto (3-Wheeler / EV Auto)</option>
                  <option value="BUS">Bus (School / Staff / City / Coach / EV)</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">
                  {type === "CAR" ? "Car Brand *" : type === "TRUCK" ? "Truck Brand *" : type === "AUTO" ? "Auto Brand *" : type === "BUS" ? "Bus Brand *" : "Bike / Scooter Brand *"}
                </label>
                <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
                  {typeBrands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Model Name *</label>
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editModelId) setSlug(slugify(e.target.value));
                  }}
                  placeholder="e.g. Fronx"
                  className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">URL Slug *</label>
                <input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} placeholder="fronx" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">Body Type</label>
                <select value={bodyType} onChange={(e) => setBodyType(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
                  {(type === "CAR" ? CAR_BODIES : type === "TRUCK" ? TRUCK_BODIES : type === "AUTO" ? AUTO_BODIES : type === "BUS" ? BUS_BODIES : BIKE_BODIES).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Segment</label>
                <input value={segment} onChange={(e) => setSegment(e.target.value)} placeholder="Compact SUV" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">Model Year</label>
                <input type="number" value={modelYear} onChange={(e) => setModelYear(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">Generation / Facelift</label>
                <input value={generation} onChange={(e) => setGeneration(e.target.value)} placeholder="e.g. 2026 Facelift" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
                  <option value="LAUNCHED">LAUNCHED</option>
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="RUMOURED">RUMOURED</option>
                  <option value="DISCONTINUED">DISCONTINUED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Launch Date</label>
                <input type="date" value={launchDate} onChange={(e) => setLaunchDate(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">Seating Capacity</label>
                <input type="number" value={seating} onChange={(e) => setSeating(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">Showroom Channel (optional)</label>
                <input value={showroomChannel} onChange={(e) => setShowroomChannel(e.target.value)} placeholder="e.g. Nexa / Arena" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-bold block mb-1">Summary (10–300 chars) *</label>
                <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} maxLength={300} placeholder="Concise overview..." className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-bold block mb-1">Detailed Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Full editorial overview..." className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
              </div>
            </div>
          )}

          {/* STEP 2: POWERTRAINS */}
          {step === 1 && (
            <div className="space-y-4">
              {powertrains.map((pt, pIdx) => (
                <div key={pIdx} className="rounded-xl border border-border bg-surface-2/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">Powertrain #{pIdx + 1}</span>
                    {powertrains.length > 1 && (
                      <button type="button" onClick={() => setPowertrains((p) => p.filter((_, i) => i !== pIdx))} className="text-danger font-bold">
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <select value={pt.fuel} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, fuel: e.target.value as typeof pt.fuel } : x)))} className="h-9 px-2 rounded-lg bg-surface border border-border">
                      <option value="PETROL">PETROL</option>
                      <option value="DIESEL">DIESEL</option>
                      <option value="CNG">CNG</option>
                      <option value="ELECTRIC">ELECTRIC</option>
                      <option value="HYBRID">HYBRID</option>
                      <option value="LPG">LPG</option>
                    </select>
                    <input value={pt.engineName} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, engineName: e.target.value } : x)))} placeholder="Engine Name" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                    <input type="number" value={pt.powerBhp} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, powerBhp: Number(e.target.value) } : x)))} placeholder="Power (bhp)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                    <input type="number" value={pt.torqueNm} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, torqueNm: Number(e.target.value) } : x)))} placeholder="Torque (Nm)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                  </div>

                  {pt.fuel === "ELECTRIC" ? (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <input type="number" value={pt.batteryKwh} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, batteryKwh: Number(e.target.value) } : x)))} placeholder="Battery (kWh)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input type="number" step="0.1" value={pt.motorKw ?? 0} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, motorKw: Number(e.target.value) } : x)))} placeholder="Motor (kW)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input type="number" value={pt.rangeKmClaimed} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, rangeKmClaimed: Number(e.target.value) } : x)))} placeholder="Claimed Range (km)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input type="number" value={pt.chargeAcHours} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, chargeAcHours: Number(e.target.value) } : x)))} placeholder="AC Charge (hrs)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input type="number" value={pt.chargeDcMins} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, chargeDcMins: Number(e.target.value) } : x)))} placeholder="DC Fast Charge (mins)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <input type="number" value={pt.engineCc} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, engineCc: Number(e.target.value) } : x)))} placeholder="Displacement (cc)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input type="number" value={pt.cylinders} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, cylinders: Number(e.target.value) } : x)))} placeholder="Cylinders" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input value={pt.emissionNorm} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, emissionNorm: e.target.value } : x)))} placeholder="Emission Norm" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                      <input type="number" value={pt.transmissions[0]?.araiMileage ?? 18} onChange={(e) => setPowertrains((prev) => prev.map((x, i) => (i === pIdx ? { ...x, transmissions: x.transmissions.map((t, ti) => (ti === 0 ? { ...t, araiMileage: Number(e.target.value) } : t)) } : x)))} placeholder="ARAI Mileage (kmpl)" className="h-9 px-2 rounded-lg bg-surface border border-border" />
                    </div>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setPowertrains((p) => [...p, { ...p[0], engineName: "New Powertrain" }])}
                className="inline-flex items-center gap-1 rounded-lg bg-cobalt/10 text-cobalt px-3 py-2 font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Powertrain
              </button>
            </div>
          )}

          {/* STEP 3: VARIANTS GRID */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold">Computed Range: </span>
                  <span className="text-cobalt font-bold">{formatINR(priceStats.min)} – {formatINR(priceStats.max)}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((v) => [
                      ...v,
                      { ...v[v.length - 1], id: undefined, name: `Trim ${v.length + 1}`, trimRank: v.length + 1, isBase: false, isTop: true, exShowroomPrice: v[v.length - 1].exShowroomPrice + 100000 },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-cobalt text-white px-3 py-2 font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Variant
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border text-muted uppercase">
                      <th className="py-2 pr-2">Rank</th>
                      <th className="py-2 pr-2">Variant Name</th>
                      <th className="py-2 pr-2">Fuel</th>
                      <th className="py-2 pr-2">Transmission</th>
                      <th className="py-2 pr-2">Ex-Showroom ₹</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {variants.map((v, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-2 w-16">
                          <input type="number" value={v.trimRank} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, trimRank: Number(e.target.value) } : x)))} className="w-14 h-8 px-2 rounded bg-surface-2 border border-border" />
                        </td>
                        <td className="py-2 pr-2">
                          <input value={v.name} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} className="w-full h-8 px-2 rounded bg-surface-2 border border-border" />
                        </td>
                        <td className="py-2 pr-2">
                          <input value={v.fuel} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, fuel: e.target.value } : x)))} className="w-24 h-8 px-2 rounded bg-surface-2 border border-border" />
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            value={normalizeTransmission(v.transmission, type, v.name)}
                            onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, transmission: e.target.value } : x)))}
                            className="w-40 h-8 px-2 rounded bg-surface-2 border border-border text-xs"
                            aria-label="Variant transmission"
                          >
                            {(type === "CAR" ? CAR_TRANSMISSIONS : BIKE_TRANSMISSIONS).map((opt) => (
                              <option key={opt.value} value={opt.value} title={opt.label}>
                                {opt.value}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <input type="number" value={v.exShowroomPrice} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, exShowroomPrice: Number(e.target.value) } : x)))} className="w-28 h-8 px-2 rounded bg-surface-2 border border-border" />
                        </td>
                        <td className="py-2 text-right space-x-2">
                          <button type="button" onClick={() => setVariants((prev) => [...prev, { ...v, id: undefined, name: `${v.name} Copy`, trimRank: prev.length + 1 }])} title="Duplicate" className="text-cobalt"><Copy className="w-3.5 h-3.5 inline" /></button>
                          {variants.length > 1 && (
                            <button type="button" onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))} title="Delete" className="text-danger"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 4: FEATURES MATRIX */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input value={featSearch} onChange={(e) => setFeatSearch(e.target.value)} placeholder="Search feature or group..." className="h-9 px-3 rounded-lg bg-surface-2 border border-border w-64" />
                <div className="flex gap-2">
                  {variants.map((v, idx) =>
                    idx > 0 ? (
                      <button key={idx} type="button" onClick={() => copyFeaturesFromLower(idx)} className="rounded-lg bg-surface-2 px-3 py-1.5 font-semibold hover:bg-cobalt hover:text-white">
                        Copy {variants[idx - 1].name} → {v.name}
                      </button>
                    ) : null
                  )}
                </div>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto border border-border rounded-xl">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-surface border-b border-border">
                    <tr>
                      <th className="p-2.5">Feature (Group)</th>
                      {variants.map((v, idx) => (
                        <th key={idx} className="p-2.5">{v.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredCatalog.map((f) => (
                      <tr key={f.key}>
                        <td className="p-2.5">
                          <div className="font-semibold">{f.label}</div>
                          <div className="text-[10px] text-muted">{f.group}</div>
                        </td>
                        {variants.map((v, vIdx) => {
                          const existing = v.featureValues.find((fv) => fv.featureKey === f.key);
                          return (
                            <td key={vIdx} className="p-2.5">
                              <select
                                value={existing?.availability || "NOT_VERIFIED"}
                                onChange={(e) => setVariantFeature(vIdx, f.key, e.target.value as "AVAILABLE", existing?.value || "")}
                                className="h-8 px-2 rounded bg-surface-2 border border-border text-[11px]"
                              >
                                <option value="AVAILABLE">Available</option>
                                <option value="NOT_AVAILABLE">Not Available</option>
                                <option value="NOT_APPLICABLE">N/A</option>
                                <option value="NOT_VERIFIED">Unverified</option>
                              </select>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 5: DIMENSIONS, CHASSIS & SAFETY */}
          {step === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="font-bold text-sm">Dimensions &amp; Capacity</h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">Length (mm)<input type="number" value={dims.lengthMm} onChange={(e) => setDims({ ...dims, lengthMm: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Width (mm)<input type="number" value={dims.widthMm} onChange={(e) => setDims({ ...dims, widthMm: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Height (mm)<input type="number" value={dims.heightMm} onChange={(e) => setDims({ ...dims, heightMm: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Ground Clearance (mm)<input type="number" value={dims.groundClearanceMm} onChange={(e) => setDims({ ...dims, groundClearanceMm: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Wheelbase (mm)<input type="number" value={dims.wheelbaseMm} onChange={(e) => setDims({ ...dims, wheelbaseMm: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Kerb Weight (kg)<input type="number" value={dims.kerbWeightKg} onChange={(e) => setDims({ ...dims, kerbWeightKg: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  {type === "CAR" ? (
                    <label className="block">Boot Space (L)<input type="number" value={dims.bootLitres} onChange={(e) => setDims({ ...dims, bootLitres: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  ) : (
                    <>
                      <label className="block">Seat Height (mm)<input type="number" value={dims.seatHeightMm} onChange={(e) => setDims({ ...dims, seatHeightMm: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                      <label className="block">Fuel Tank (L)<input type="number" value={dims.fuelTankLitres} onChange={(e) => setDims({ ...dims, fuelTankLitres: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="font-bold text-sm">{type === "CAR" ? "Chassis & NCAP Safety Rating" : "Bike Chassis, Suspension & ABS"}</h3>
                <div className="grid grid-cols-2 gap-3">
                  {type === "CAR" ? (
                    <>
                      <label className="block">NCAP Agency
                        <select value={safetyRating.agency} onChange={(e) => setSafetyRating({ ...safetyRating, agency: e.target.value as typeof safetyRating.agency })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border">
                          <option value="GLOBAL_NCAP">Global NCAP</option>
                          <option value="BHARAT_NCAP">Bharat NCAP</option>
                          <option value="ASEAN_NCAP">ASEAN NCAP</option>
                          <option value="NONE">Not Tested</option>
                        </select>
                      </label>
                      <label className="block">Adult Stars (0-5)<input type="number" max={5} min={0} value={safetyRating.adultStars} onChange={(e) => setSafetyRating({ ...safetyRating, adultStars: Number(e.target.value) })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                    </>
                  ) : (
                    <>
                      <label className="block">ABS Type
                        <select value={chassis.absType} onChange={(e) => setChassis({ ...chassis, absType: e.target.value as typeof chassis.absType })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border">
                          <option value="DUAL">Dual-Channel ABS</option>
                          <option value="SINGLE">Single-Channel ABS</option>
                          <option value="NONE">None / CBS</option>
                        </select>
                      </label>
                      <label className="block">Wheel Type
                        <select value={chassis.wheelType} onChange={(e) => setChassis({ ...chassis, wheelType: e.target.value as typeof chassis.wheelType })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border">
                          <option value="ALLOY">Alloy</option>
                          <option value="SPOKE">Spoke / Wire</option>
                          <option value="STEEL">Steel</option>
                        </select>
                      </label>
                    </>
                  )}
                  <label className="block">Front Suspension<input value={chassis.frontSuspension} onChange={(e) => setChassis({ ...chassis, frontSuspension: e.target.value })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Rear Suspension<input value={chassis.rearSuspension} onChange={(e) => setChassis({ ...chassis, rearSuspension: e.target.value })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Front Brakes<input value={chassis.frontBrake} onChange={(e) => setChassis({ ...chassis, frontBrake: e.target.value })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                  <label className="block">Rear Brakes<input value={chassis.rearBrake} onChange={(e) => setChassis({ ...chassis, rearBrake: e.target.value })} className="mt-1 w-full h-9 px-2 rounded bg-surface-2 border border-border" /></label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: COLOURS */}
          {step === 5 && (
            <div className="space-y-3">
              {colours.map((c, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
                  <input value={c.name} onChange={(e) => setColours((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} placeholder="Colour Name" className="h-9 px-2 rounded bg-surface-2 border border-border" />
                  <input type="color" value={c.hex} onChange={(e) => setColours((p) => p.map((x, i) => (i === idx ? { ...x, hex: e.target.value } : x)))} className="h-9 w-full rounded bg-surface-2 border border-border" />
                  <input value={c.hex2 || ""} onChange={(e) => setColours((p) => p.map((x, i) => (i === idx ? { ...x, hex2: e.target.value } : x)))} placeholder="Roof Hex (optional)" className="h-9 px-2 rounded bg-surface-2 border border-border" />
                  <input type="number" value={c.priceDelta} onChange={(e) => setColours((p) => p.map((x, i) => (i === idx ? { ...x, priceDelta: Number(e.target.value) } : x)))} placeholder="Price Delta ₹" className="h-9 px-2 rounded bg-surface-2 border border-border" />
                  <button type="button" onClick={() => setColours((p) => p.filter((_, i) => i !== idx))} className="text-danger font-bold">Remove</button>
                </div>
              ))}
              <button type="button" onClick={() => setColours((p) => [...p, { name: "Pearl White", hex: "#F5F6FA", hex2: "", imageUrl: "", priceDelta: 0 }])} className="inline-flex items-center gap-1 rounded-lg bg-cobalt/10 text-cobalt px-3 py-2 font-bold">
                <Plus className="w-3.5 h-3.5" /> Add Colour
              </button>
            </div>
          )}

          {/* STEP 7: MEDIA */}
          {step === 6 && (
            <div className="space-y-4">
              {media.map((m, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                  <select value={m.kind} onChange={(e) => setMedia((p) => p.map((x, i) => (i === idx ? { ...x, kind: e.target.value as typeof m.kind } : x)))} className="h-9 px-2 rounded bg-surface-2 border border-border">
                    <option value="EXTERIOR">EXTERIOR</option>
                    <option value="INTERIOR">INTERIOR</option>
                    <option value="DASHBOARD">DASHBOARD</option>
                    <option value="SEATS">SEATS</option>
                    <option value="BOOT">BOOT</option>
                    <option value="ENGINE">ENGINE</option>
                    <option value="WHEELS">WHEELS</option>
                  </select>
                  <input value={m.url} onChange={(e) => setMedia((p) => p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))} placeholder="Image URL" className="sm:col-span-2 h-9 px-2 rounded bg-surface-2 border border-border" />
                  <select
                    aria-label="Colour shown in this photo"
                    value={m.colourName}
                    onChange={(e) => setMedia((p) => p.map((x, i) => (i === idx ? { ...x, colourName: e.target.value } : x)))}
                    className="h-9 px-2 rounded bg-surface-2 border border-border"
                  >
                    <option value="">Any colour (general)</option>
                    {colours.filter((c) => c.name.trim()).map((c, i) => (
                      <option key={`${c.name}-${i}`} value={c.name}>
                        {c.name} only
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input value={m.alt} onChange={(e) => setMedia((p) => p.map((x, i) => (i === idx ? { ...x, alt: e.target.value } : x)))} placeholder="Alt text *" className="flex-1 h-9 px-2 rounded bg-surface-2 border border-border" />
                    <button type="button" onClick={() => setMedia((p) => p.filter((_, i) => i !== idx))} className="text-danger font-bold">×</button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setMedia((p) => [...p, { kind: "EXTERIOR", url: "", alt: `${name} photo`, order: p.length + 1, colourName: "" }])} className="inline-flex items-center gap-1 rounded-lg bg-cobalt/10 text-cobalt px-3 py-2 font-bold">
                <Plus className="w-3.5 h-3.5" /> Add Media
              </button>
              <div>
                <label className="font-bold block mb-1">Official Brochure PDF URL</label>
                <input value={brochureUrl} onChange={(e) => setBrochureUrl(e.target.value)} placeholder="https://.../brochure.pdf" className="w-full h-9 px-3 rounded bg-surface-2 border border-border" />
              </div>
            </div>
          )}

          {/* STEP 8: EXPERT REVIEW */}
          {step === 7 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold block mb-1">Overall Expert Score (0–10)</label>
                  <input type="number" step="0.1" max={10} min={0} value={expertScore} onChange={(e) => setExpertScore(e.target.value)} className="w-full h-9 px-3 rounded bg-surface-2 border border-border" />
                </div>
                <div>
                  <label className="font-bold block mb-1">Verdict</label>
                  <input value={verdict} onChange={(e) => setVerdict(e.target.value)} placeholder="Final verdict summary..." className="w-full h-9 px-3 rounded bg-surface-2 border border-border" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold block mb-1">Pros (one per line)</label>
                  <textarea value={prosText} onChange={(e) => setProsText(e.target.value)} rows={4} className="w-full p-3 rounded bg-surface-2 border border-border" />
                </div>
                <div>
                  <label className="font-bold block mb-1">Cons (one per line)</label>
                  <textarea value={consText} onChange={(e) => setConsText(e.target.value)} rows={4} className="w-full p-3 rounded bg-surface-2 border border-border" />
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: FAQs */}
          {step === 8 && (
            <div className="space-y-4">
              <button type="button" onClick={autoGenerateFaqs} className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt text-white px-4 py-2 font-bold">
                <Sparkles className="w-4 h-4" /> Auto-Suggest FAQs from Entered Specs
              </button>
              {faqs.map((f, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-surface-2 space-y-2">
                  <input value={f.question} onChange={(e) => setFaqs((p) => p.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)))} placeholder="Question" className="w-full h-9 px-2 rounded bg-surface border border-border" />
                  <textarea value={f.answer} onChange={(e) => setFaqs((p) => p.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x)))} placeholder="Answer" rows={2} className="w-full p-2 rounded bg-surface border border-border" />
                </div>
              ))}
              <button type="button" onClick={() => setFaqs((p) => [...p, { question: "", answer: "" }])} className="inline-flex items-center gap-1 rounded-lg bg-surface-2 px-3 py-2 font-bold">
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
          )}

          {/* STEP 10: SEO & PUBLISH */}
          {step === 9 && (
            <div className="space-y-4">
              <div>
                <label className="font-bold block mb-1">SEO Meta Title</label>
                <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder={`${name} Price, Mileage, Features & Reviews | Sorts Vahan`} className="w-full h-10 px-3 rounded bg-surface-2 border border-border" />
              </div>
              <div>
                <label className="font-bold block mb-1">SEO Meta Description</label>
                <textarea value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} rows={2} className="w-full p-3 rounded bg-surface-2 border border-border" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold block mb-1">Search Keywords (comma separated)</label>
                  <input value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} placeholder="suv, turbo, 5-star safety" className="w-full h-10 px-3 rounded bg-surface-2 border border-border" />
                </div>
                <div>
                  <label className="font-bold block mb-1">Data Source Attribution</label>
                  <input value={dataSource} onChange={(e) => setDataSource(e.target.value)} className="w-full h-10 px-3 rounded bg-surface-2 border border-border" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-surface-2/40 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 rounded-[10px] border border-border px-4 py-2 text-xs font-bold disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => submitWizard("DRAFT")}
              className="rounded-[10px] border border-border bg-surface px-4 py-2 text-xs font-bold hover:bg-surface-2"
            >
              Save Draft
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="inline-flex items-center gap-1 rounded-[10px] bg-cobalt text-white px-5 py-2 text-xs font-bold"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => submitWizard("LAUNCHED")}
                className="inline-flex items-center gap-1 rounded-[10px] bg-success text-white px-5 py-2 text-xs font-bold"
              >
                <Check className="w-4 h-4" /> {saving ? "Publishing..." : "Publish Vehicle"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

