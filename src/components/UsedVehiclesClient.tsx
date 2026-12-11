"use client";

import React, { useMemo, useState } from "react";
import { MapPin, Plus, ShieldCheck, X } from "lucide-react";
import { formatINR } from "@/lib/utils";

export type UsedListingView = {
  id: string;
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO";
  brandName: string;
  modelName: string;
  bodyType: string;
  year: number;
  price: number;
  kmDriven: number;
  owners: number;
  fuel: string;
  transmission: string;
  city: string;
  state: string;
  description: string | null;
};

const SAMPLE_LISTINGS: UsedListingView[] = [
  { id: "sample-car", type: "CAR", brandName: "Sample", modelName: "Family SUV (Example)", bodyType: "SUV", year: 2023, price: 1450000, kmDriven: 18000, owners: 1, fuel: "Petrol", transmission: "Automatic", city: "New Delhi", state: "Delhi", description: "Example listing — not available for purchase." },
  { id: "sample-bike", type: "BIKE", brandName: "Sample", modelName: "Premium Commuter", bodyType: "Motorcycle", year: 2024, price: 145000, kmDriven: 8200, owners: 1, fuel: "Petrol", transmission: "Manual", city: "Pune", state: "Maharashtra", description: "Example listing — not available for purchase." },
  { id: "sample-truck", type: "TRUCK", brandName: "Sample", modelName: "Light Commercial Truck", bodyType: "Mini Truck", year: 2022, price: 780000, kmDriven: 62000, owners: 1, fuel: "Diesel", transmission: "Manual", city: "Ahmedabad", state: "Gujarat", description: "Example listing — not available for purchase." },
  { id: "sample-auto", type: "AUTO", brandName: "Sample", modelName: "Electric Passenger 3-Wheeler", bodyType: "Auto Rickshaw", year: 2024, price: 260000, kmDriven: 11000, owners: 1, fuel: "Electric", transmission: "Automatic", city: "Bengaluru", state: "Karnataka", description: "Example listing — not available for purchase." },
];

export function UsedVehiclesClient({
  title,
  subtitle,
  vehicleType,
  initialListings,
  defaultCity,
  defaultState,
  publicUploads = false,
  marketplaceEnabled = false,
}: {
  title: string;
  subtitle: string;
  vehicleType: "CAR" | "BIKE" | "TRUCK" | "AUTO";
  initialListings: UsedListingView[];
  defaultCity: string;
  defaultState: string;
  publicUploads?: boolean;
  marketplaceEnabled?: boolean;
}) {
  const [cityFilter, setCityFilter] = useState("all");
  const [fuelFilter, setFuelFilter] = useState("all");
  const [openPost, setOpenPost] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    sellerType: "INDIVIDUAL" as "INDIVIDUAL" | "DEALER",
    brandName: "",
    modelName: "",
    bodyType: vehicleType === "CAR" ? "Hatchback" : vehicleType === "BIKE" ? "Motorcycle" : vehicleType === "AUTO" ? "Auto Rickshaw" : "Mini Truck",
    year: 2022,
    price: vehicleType === "AUTO" ? 165000 : 650000,
    kmDriven: 28000,
    owners: 1,
    fuel: vehicleType === "AUTO" ? "CNG" : vehicleType === "BIKE" ? "Petrol" : vehicleType === "CAR" ? "Petrol" : "Diesel",
    city: defaultCity,
    state: defaultState,
    sellerName: "",
    sellerPhone: "",
    description: "",
  });

  const displayedListings = useMemo(
    () =>
      marketplaceEnabled
        ? initialListings
        : initialListings.length > 0
          ? initialListings
          : SAMPLE_LISTINGS.filter((listing) => listing.type === vehicleType),
    [initialListings, marketplaceEnabled, vehicleType]
  );

  const cities = useMemo(() => Array.from(new Set(displayedListings.map((l) => l.city))).sort(), [displayedListings]);
  const fuels = useMemo(() => Array.from(new Set(displayedListings.map((l) => l.fuel))).sort(), [displayedListings]);

  const filtered = useMemo(
    () =>
      displayedListings.filter(
        (l) =>
          (cityFilter === "all" || l.city === cityFilter) &&
          (fuelFilter === "all" || l.fuel.toLowerCase() === fuelFilter.toLowerCase())
      ),
    [displayedListings, cityFilter, fuelFilter]
  );

  const submitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/used-vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: vehicleType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Please check all fields and try again.");
      } else {
        setMessage("Your used vehicle listing has been submitted for admin verification.");
        setOpenPost(false);
      }
    } catch {
      setMessage("Network error while submitting listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {!marketplaceEnabled && (
        <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Preview mode: the used-vehicle UI is enabled for review, but live listings and public submissions are disabled.
          Cards below are clearly marked sample data.
        </div>
      )}
      <div className="rounded-[14px] border border-border bg-surface p-4 text-sm text-muted">
        <strong className="text-foreground">Who can list a used vehicle?</strong>{" "}
        Individual owners and showroom/dealer businesses can submit a listing when public submissions are enabled.
        Selecting dealer identifies the seller type only; it does not verify the business. New listings remain in DRAFT
        until staff review them.
      </div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">{title}</h1>
          <p className="text-sm text-muted mt-1">{subtitle}</p>
        </div>
        {publicUploads ? (
          <button
            type="button"
            onClick={() => setOpenPost(true)}
            className="inline-flex items-center gap-2 rounded-full bg-cta text-white px-5 py-2.5 text-sm font-bold hover:brightness-110 shrink-0"
          >
            <Plus className="w-4 h-4" /> Sell Used Vehicle
          </button>
        ) : (
          <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-4 py-2 text-xs font-bold text-muted">
            Public listing uploads coming soon
          </span>
        )}
      </div>

      {message && (
        <div className="rounded-[14px] border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-surface border border-border text-xs font-semibold"
        >
          <option value="all">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={fuelFilter}
          onChange={(e) => setFuelFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-surface border border-border text-xs font-semibold"
        >
          <option value="all">All Fuels</option>
          {fuels.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[18px] border border-border bg-surface p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg">No verified used listings in {cityFilter === "all" ? "your area" : cityFilter} yet</p>
          <p className="text-sm text-muted max-w-md mx-auto">
            Have a pre-owned {vehicleType === "AUTO" ? "auto rickshaw or 3-wheeler" : "truck, pickup, or tipper"} to sell? Submit it for verification above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div key={item.id} className="rounded-[16px] border border-border bg-surface p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="rounded-full bg-surface-2 border border-border px-2.5 py-0.5 font-semibold">{item.bodyType}</span>
                <span>{item.year}</span>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted">{item.brandName}</div>
                <h2 className="font-display font-bold text-lg">{item.modelName}</h2>
                {!marketplaceEnabled && (
                  <span className="mt-1 inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    Sample listing
                  </span>
                )}
              </div>
              <div className="font-display font-extrabold text-xl text-accent">{formatINR(item.price)}</div>
              <div className="grid grid-cols-3 gap-2 text-xs text-muted border-t border-border pt-3">
                <span>{item.kmDriven.toLocaleString("en-IN")} km</span>
                <span>{item.fuel}</span>
                <span>{item.owners} Owner</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <MapPin className="w-3.5 h-3.5 text-accent" />
                <span>{item.city}, {item.state}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {openPost && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpenPost(false)}>
          <form onSubmit={submitListing} className="w-full max-w-lg rounded-[20px] bg-surface border border-border p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl">
                List Used {vehicleType === "AUTO" ? "Auto (3-Wheeler)" : vehicleType === "TRUCK" ? "Truck" : vehicleType === "BIKE" ? "Bike" : "Car"}
              </h2>
              <button type="button" onClick={() => setOpenPost(false)} className="p-1.5 rounded-full hover:bg-surface-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <label className="sm:col-span-2 flex items-center gap-3 rounded-[10px] bg-surface-2 border border-border px-3 py-2">
                <span className="text-xs font-semibold">Seller type</span>
                <select
                  value={form.sellerType}
                  onChange={(e) => setForm({ ...form, sellerType: e.target.value as "INDIVIDUAL" | "DEALER" })}
                  className="h-8 flex-1 rounded-[8px] bg-surface border border-border px-2"
                >
                  <option value="INDIVIDUAL">Individual seller / owner</option>
                  <option value="DEALER">Showroom / dealer business</option>
                </select>
              </label>
              <input required placeholder="Brand (e.g. Tata / Bajaj)" value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required placeholder="Model (e.g. Ace Gold / RE)" value={form.modelName} onChange={(e) => setForm({ ...form, modelName: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required type="number" placeholder="Year" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required type="number" placeholder="Asking Price (INR)" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required type="number" placeholder="Kilometres Driven" value={form.kmDriven} onChange={(e) => setForm({ ...form, kmDriven: Number(e.target.value) })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <select value={form.fuel} onChange={(e) => setForm({ ...form, fuel: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border">
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="Electric">Electric</option>
                <option value="Petrol">Petrol</option>
                <option value="LPG">LPG</option>
              </select>
              <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required placeholder="Seller Name" value={form.sellerName} onChange={(e) => setForm({ ...form, sellerName: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
              <input required placeholder="Phone Number" value={form.sellerPhone} onChange={(e) => setForm({ ...form, sellerPhone: e.target.value })} className="h-10 px-3 rounded-[10px] bg-surface-2 border border-border" />
            </div>
            <textarea rows={3} placeholder="Condition, permit status, service history (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-3 rounded-[10px] bg-surface-2 border border-border text-sm" />
            <button type="submit" disabled={submitting} className="w-full h-11 rounded-full bg-cta text-white font-bold text-sm hover:brightness-110 disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit for Verification"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

