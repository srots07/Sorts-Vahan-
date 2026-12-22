"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { wrap, type GalleryMedia } from "./gallery";

const MAX_ZOOM = 4;
const SWIPE_PX = 50;

type Pt = { x: number; y: number };

/**
 * Fullscreen photo viewer: arrows/keys/swipe to navigate, double-click / pinch / wheel / buttons to zoom,
 * drag to pan while zoomed, Esc to close. Focus moves in on open and back to the opener on close.
 */
export function Lightbox({
  photos,
  index,
  onIndex,
  onClose,
  title,
}: {
  photos: GalleryMedia[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  title: string;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pt>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<{ start: Pt; pan: Pt; pinchDist: number; pinchZoom: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const current = photos[wrap(index, photos.length)];

  const setZoomClamped = useCallback((z: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, z));
    setZoom(next);
    if (next === 1) setPan({ x: 0, y: 0 });
  }, []);

  const go = useCallback(
    (d: number) => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      onIndex(wrap(index + d, photos.length));
    },
    [index, onIndex, photos.length],
  );

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") setZoomClamped(zoom + 0.5);
      else if (e.key === "-") setZoomClamped(zoom - 0.5);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, setZoomClamped, zoom]);

  useEffect(() => {
    thumbs.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [index]);

  const dist = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = { start: { x: e.clientX, y: e.clientY }, pan, pinchDist: dist(), pinchZoom: zoom };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 2 && g.pinchDist) {
      setZoomClamped((g.pinchZoom * dist()) / g.pinchDist);
    } else if (pointers.current.size === 1 && zoom > 1) {
      setPan({ x: g.pan.x + (e.clientX - g.start.x) / zoom, y: g.pan.y + (e.clientY - g.start.y) / zoom });
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (g && wasSingle && zoom === 1) {
      const dx = e.clientX - g.start.x;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - g.start.y)) go(dx < 0 ? 1 : -1);
    }
    // Pinch → one finger left: continue as a pan from where that finger is now.
    const rest = [...pointers.current.values()];
    gesture.current = rest.length ? { start: rest[0], pan, pinchDist: 0, pinchZoom: zoom } : null;
    if (!rest.length) setDragging(false);
  };

  if (!current) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${title} photos`} className="fixed inset-0 z-[100] flex flex-col bg-black/95 text-white animate-fade-in">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="text-sm font-semibold truncate">
          {title} <span className="text-white/60 font-normal">· {wrap(index, photos.length) + 1} / {photos.length}</span>
        </p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setZoomClamped(zoom - 0.5)} disabled={zoom <= 1} className="h-10 w-10 rounded-full inline-flex items-center justify-center hover:bg-white/10 disabled:opacity-40" aria-label="Zoom out">
            <ZoomOut className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => setZoomClamped(zoom + 0.5)} disabled={zoom >= MAX_ZOOM} className="h-10 w-10 rounded-full inline-flex items-center justify-center hover:bg-white/10 disabled:opacity-40" aria-label="Zoom in">
            <ZoomIn className="w-5 h-5" />
          </button>
          <button ref={closeRef} type="button" onClick={onClose} className="h-10 w-10 rounded-full inline-flex items-center justify-center hover:bg-white/10" aria-label="Close photos">
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div
        className={`relative flex-1 overflow-hidden touch-none select-none ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => setZoomClamped(zoom > 1 ? 1 : 2.5)}
        onWheel={(e) => setZoomClamped(zoom - e.deltaY / 400)}
      >
        <div key={current.id} className="absolute inset-0 animate-fade-in">
          <div
              className="absolute inset-0"
              style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`, transition: dragging ? "none" : "transform 150ms ease-out" }}
            >
            <SmartImage src={current.url} alt={current.alt || title} fill sizes="100vw" className="object-contain pointer-events-none" draggable={false} />
          </div>
        </div>

        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} onPointerDown={(e) => e.stopPropagation()} className="absolute left-3 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center" aria-label="Previous photo">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button type="button" onClick={() => go(1)} onPointerDown={(e) => e.stopPropagation()} className="absolute right-3 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 inline-flex items-center justify-center" aria-label="Next photo">
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {photos.length > 1 && (
        <div ref={thumbs} className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-3" aria-label="Photo thumbnails">
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-current={i === wrap(index, photos.length)}
              aria-label={`Photo ${i + 1}`}
              onClick={() => {
                setZoomClamped(1);
                onIndex(i);
              }}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === wrap(index, photos.length) ? "border-white" : "border-transparent opacity-60 hover:opacity-100"}`}
            >
              <SmartImage src={p.url} alt={p.alt || `${title} thumbnail ${i + 1}`} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
