"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Scale, Star, Fuel, Gauge, Zap } from "lucide-react";
import { formatINR, formatINRRange, getModelUrl } from "@/lib/utils";
import { useCompare } from "./CompareContext";
import { SmartImage } from "@/components/SmartImage";

export interface VehicleCardProps {
  id: string;
  name: string;
  slug: string;
  brandName: string;
  brandSlug: string;
  type: "CAR" | "BIKE";
  bodyType: string;
  status: string;
  image: string;
  onRoadMin: number;
  onRoadMax: number;
  exMin: number;
  /** What onRoadMin/Max hold: on-road, ex-showroom (state rules missing) or expected (upcoming). */
  priceBasis?: "ON_ROAD" | "EX_SHOWROOM" | "EXPECTED";
  priceNote?: string | null;
  cityName: string;
  fuel: string;
  powerBhp?: number;
  mileage?: number;
  rangeKm?: number;
  expertScore?: number | null;
  isSample?: boolean;
}

export function VehicleCard(v: VehicleCardProps) {
  const { addItem, hasItem } = useCompare();
  const compared = hasItem(v.id);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const href = getModelUrl(v.type, v.brandSlug, v.slug);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 8, y: px * 8 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition: "transform 180ms ease-out",
      }}
      className="group relative rounded-[14px] border border-border bg-surface overflow-hidden shadow-sm hover:shadow-xl transition-shadow flex flex-col"
    >
      <Link href={href} className="relative aspect-[16/10] bg-surface-2 overflow-hidden block">
        <SmartImage
          width={640} height={400} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
          src={v.image || "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=800&q=75"}
          alt={`${v.brandName} ${v.name}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-foreground/80 text-background px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            {v.bodyType}
          </span>
          {v.status === "UPCOMING" && (
            <span className="rounded-full bg-coral text-white px-2.5 py-0.5 text-[10px] font-bold uppercase">
              Upcoming
            </span>
          )}
        </div>
        {v.expertScore && (
          <div className="absolute top-2.5 right-2.5 rounded-lg bg-cobalt text-white px-2 py-0.5 text-xs font-bold flex items-center gap-1 shadow">
            <Star className="w-3 h-3 fill-current" />
            {v.expertScore.toFixed(1)}
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {v.brandName}
            </span>
            {v.isSample && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-2 text-muted font-medium">
                SAMPLE
              </span>
            )}
          </div>
          <Link href={href} className="block mt-0.5 font-display font-bold text-lg hover:text-cobalt transition">
            {v.name}
          </Link>

          <div className="mt-2">
            <div className="text-base font-bold text-foreground">
              {v.onRoadMin > 0 ? formatINRRange(v.onRoadMin, v.onRoadMax) : "Price TBA"}
            </div>
            <div className="text-[11px] text-muted">
              {v.priceBasis === "EX_SHOWROOM"
                ? v.priceNote ?? "Ex-showroom price"
                : v.priceBasis === "EXPECTED"
                  ? "Expected price"
                  : <>On-Road in {v.cityName} · Ex-showroom {formatINR(v.exMin)}</>}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
              {v.fuel === "Electric" ? <Zap className="w-3 h-3 text-success" /> : <Fuel className="w-3 h-3 text-cobalt" />}
              {v.fuel}
            </span>
            {v.powerBhp ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
                <Gauge className="w-3 h-3 text-coral" /> {v.powerBhp} bhp
              </span>
            ) : null}
            {v.rangeKm ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1 text-success font-medium">
                {v.rangeKm} km range
              </span>
            ) : v.mileage ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
                {v.mileage} kmpl
              </span>
            ) : null}
          </div>
        </div>

        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
          <Link
            href={href}
            className="flex-1 text-center rounded-[10px] bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold py-2.5 transition"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={() =>
              addItem({
                id: v.id,
                slug: v.slug,
                brandSlug: v.brandSlug,
                name: v.name,
                brandName: v.brandName,
                type: v.type,
                image: v.image,
                price: v.onRoadMin,
              })
            }
            className={`inline-flex items-center gap-1 rounded-[10px] border px-3 py-2.5 text-xs font-semibold transition ${
              compared
                ? "border-coral bg-coral/10 text-coral"
                : "border-border hover:bg-surface-2 text-foreground"
            }`}
            aria-pressed={compared}
          >
            <Scale className="w-3.5 h-3.5" />
            {compared ? "Added" : "Compare"}
          </button>
        </div>
      </div>
    </div>
  );
}

