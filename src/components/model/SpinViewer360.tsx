"use client";

import React, { useState, useRef, useEffect } from "react";
import { RotateCw, Play, Pause, ChevronLeft, ChevronRight } from "lucide-react";
import { SmartImage } from "../SmartImage";

export interface SpinImage {
  id: string;
  url: string;
  alt: string;
}

export function SpinViewer360({
  images,
  modelName,
}: {
  images: SpinImage[];
  modelName: string;
}) {
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const dragStartX = useRef<number | null>(null);
  const count = images.length;

  useEffect(() => {
    if (!autoPlay || count < 2) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 650);
    return () => clearInterval(timer);
  }, [autoPlay, count]);

  if (count < 2) return null;

  const current = images[index % count];

  const step = (delta: number) => {
    setIndex((prev) => (prev + delta + count) % count);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
    setAutoPlay(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const diff = e.clientX - dragStartX.current;
    if (Math.abs(diff) >= 36) {
      step(diff > 0 ? -1 : 1);
      dragStartX.current = e.clientX;
    }
  };

  const handlePointerUp = () => {
    dragStartX.current = null;
  };

  return (
    <section
      id="view-360"
      className="scroll-mt-36 rounded-[14px] border border-border bg-surface p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RotateCw className="w-5 h-5 text-cobalt" />
          <h2 className="font-display font-bold text-xl">{modelName} 360° View</h2>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-surface-2 px-3 py-1 font-semibold text-muted">
            Angle {(index % count) + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-semibold hover:border-cobalt transition"
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoPlay ? "Pause" : "Auto-Rotate"}
          </button>
        </div>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative aspect-[16/9] w-full overflow-hidden rounded-[14px] bg-surface-2 select-none cursor-grab active:cursor-grabbing"
      >
        <SmartImage
          width={960}
          height={540}
          sizes="(min-width:1024px) 60vw, 100vw"
          src={current.url}
          alt={current.alt || `${modelName} 360 degree view`}
          className="w-full h-full object-cover pointer-events-none"
        />
        <span className="absolute top-3 left-3 rounded-full bg-black/65 text-white px-3 py-1 text-xs font-bold inline-flex items-center gap-1.5">
          <RotateCw className="w-3.5 h-3.5" />
          Drag to rotate 360°
        </span>

        <button
          type="button"
          aria-label="Previous angle"
          onClick={() => step(-1)}
          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 text-white p-2 hover:bg-black/80 transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Next angle"
          onClick={() => step(1)}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 text-white p-2 hover:bg-black/80 transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}
