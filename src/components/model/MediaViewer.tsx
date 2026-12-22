"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, RotateCw } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { Lightbox } from "./Lightbox";
import {
  availableCategories,
  galleryPool,
  photosFor,
  wrap,
  type CategoryId,
  type GalleryColour,
  type GalleryMedia,
} from "./gallery";

const SWIPE_PX = 40;

/** Plain 360° photo spinner: swaps pre-shot frames on drag / arrow keys (no WebGL). */
function Spin360({ frames, alt }: { frames: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const step = (d: number) => setI((v) => wrap(v + d, frames.length));
  return (
    <div
      className="absolute inset-0 cursor-grab active:cursor-grabbing select-none touch-pan-y"
      role="slider"
      tabIndex={0}
      aria-label={`${alt} 360° photo view`}
      aria-valuemin={1}
      aria-valuemax={frames.length}
      aria-valuenow={i + 1}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
      }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, i };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        setI(wrap(drag.current.i - Math.round((e.clientX - drag.current.x) / 12), frames.length));
      }}
      onPointerUp={() => (drag.current = null)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- frames swap every few px; must not go through the optimizer */}
      <img src={frames[i]} alt={alt} className="w-full h-full object-contain" draggable={false} />
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 text-white text-xs font-semibold px-3 py-1">Drag to rotate</span>
    </div>
  );
}

const pill = (on: boolean) =>
  `shrink-0 rounded-full px-4 py-2 text-xs font-semibold border transition ${on ? "border-accent bg-accent-soft text-accent" : "border-border hover:border-accent/60"}`;

/**
 * Model-page hero gallery: category pills, colour swatches (swap to that colour's photos),
 * swipeable main photo with fade, thumbnail strip, fullscreen lightbox, optional 360° photo frames.
 */
export function MediaViewer({
  modelName,
  media,
  colours,
  spin360Frames,
}: {
  type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  modelName: string;
  media: GalleryMedia[];
  colours: GalleryColour[];
  spin360Frames: string[];
}) {
  const [colourId, setColourId] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | "spin">("overview");
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const thumbs = useRef<HTMLDivElement>(null);

  const pool = useMemo(() => galleryPool(media, colours, colourId), [media, colours, colourId]);
  const categories = useMemo(() => availableCategories(pool), [pool]);
  const showSpin = spin360Frames.length > 1;
  const isSpin = category === "spin" && showSpin;
  const list = useMemo(() => (category === "spin" ? pool : photosFor(pool, category)), [pool, category]);
  const at = wrap(index, list.length);
  const current = list[at];
  const colour = colours.find((c) => c.id === colourId) ?? null;

  useEffect(() => {
    thumbs.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [at]);

  const go = (d: number) => setIndex((i) => wrap(i + d, list.length));
  const pickCategory = (c: CategoryId | "spin") => {
    setCategory(c);
    setIndex(0);
  };
  const pickColour = (id: string) => {
    setColourId((cur) => (cur === id ? null : id));
    setCategory("overview");
    setIndex(0);
  };

  return (
    <div className="space-y-3">
      <div
        className="relative aspect-[16/10] rounded-[14px] overflow-hidden bg-surface-2 touch-pan-y"
        onPointerDown={(e) => {
          if (!isSpin && e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
        }}
      >
        {isSpin ? (
          <Spin360 frames={spin360Frames} alt={modelName} />
        ) : current ? (
          <button
            key={current.id}
            type="button"
            className="absolute inset-0 cursor-zoom-in animate-fade-in"
            aria-label={`Open ${current.alt || modelName} fullscreen`}
            onClick={() => setLightbox(true)}
          >
              <SmartImage src={current.url} alt={current.alt || modelName} fill loading={at === 0 ? "eager" : undefined} fetchPriority={at === 0 ? "high" : undefined} sizes="(min-width:1024px) 720px, 100vw" className="object-cover" />
          </button>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">Images coming soon</div>
        )}

        {!isSpin && current && (
          <>
            <span className="absolute top-3 left-3 rounded-full bg-black/55 text-white text-xs font-semibold px-2.5 py-1 pointer-events-none">
              {at + 1} / {list.length}
              {colour ? ` · ${colour.name}` : ""}
            </span>
            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="absolute top-3 right-3 h-9 w-9 rounded-full bg-black/45 text-white inline-flex items-center justify-center hover:bg-black/60"
              aria-label="View fullscreen"
            >
              <Expand className="w-4 h-4" />
            </button>
          </>
        )}

        {!isSpin && list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/45 text-white inline-flex items-center justify-center hover:bg-black/60"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/45 text-white inline-flex items-center justify-center hover:bg-black/60"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {!isSpin && list.length > 1 && (
        <div ref={thumbs} className="flex gap-2 overflow-x-auto no-scrollbar" aria-label="Thumbnails">
          {list.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-current={i === at}
              aria-label={`Image ${i + 1} of ${list.length}`}
              onClick={() => setIndex(i)}
              className={`relative h-14 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === at ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <SmartImage src={p.url} alt={p.alt || `${modelName} thumbnail ${i + 1}`} fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label="Image categories">
        {categories.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={category === c.id} onClick={() => pickCategory(c.id)} className={pill(category === c.id)}>
            {c.label}
          </button>
        ))}
        {showSpin && !colourId && (
          <button type="button" role="tab" aria-selected={isSpin} onClick={() => pickCategory("spin")} className={`${pill(isSpin)} inline-flex items-center gap-1.5`}>
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" /> 360°
          </button>
        )}
      </div>

      {colours.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted">
            Colour: <span className="font-semibold text-foreground">{colour ? colour.name : `${colours.length} options`}</span>
            {colour && colour.priceDelta > 0 && <span> · +₹{colour.priceDelta.toLocaleString("en-IN")}</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Colours">
            {colours.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={colourId === c.id}
                aria-label={c.name}
                title={c.name}
                onClick={() => pickColour(c.id)}
                className={`h-9 w-9 rounded-full p-0.5 border-2 transition hover:-translate-y-0.5 ${colourId === c.id ? "border-accent" : "border-transparent"}`}
              >
                <span
                  className="block h-full w-full rounded-full border border-black/10"
                  style={{ background: c.hex2 ? `linear-gradient(135deg, ${c.hex} 50%, ${c.hex2} 50%)` : c.hex }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {lightbox && list.length > 0 && (
        <Lightbox photos={list} index={at} onIndex={setIndex} onClose={() => setLightbox(false)} title={colour ? `${modelName} · ${colour.name}` : modelName} />
      )}
    </div>
  );
}
