"use client";

import { useEffect } from "react";

const MAX_TILT = 6; // degrees

/**
 * Page-wide behaviour attached once via event delegation, so cards and images stay plain
 * server-rendered HTML (no per-card hydration):
 *  - [data-tilt] cards: hover lift + subtle CSS perspective tilt (max 6°), mouse only, off under reduced motion.
 *  - broken <img>: hidden so the container's placeholder background shows instead of alt text.
 */
export function PageEnhancers() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current: HTMLElement | null = null;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce.matches) return;
      const el = (e.target as Element | null)?.closest?.("[data-tilt]") as HTMLElement | null;
      if (current && current !== el) current.style.transform = "";
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) translateY(-4px) rotateX(${(-y * MAX_TILT).toFixed(2)}deg) rotateY(${(x * MAX_TILT).toFixed(2)}deg)`;
    };
    const onLeaveDoc = () => {
      if (current) current.style.transform = "";
      current = null;
    };

    const hideBroken = (img: HTMLImageElement) => {
      img.style.visibility = "hidden";
    };
    const onError = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLImageElement) hideBroken(t);
    };
    // Images that failed before hydration.
    document.querySelectorAll("img").forEach((img) => {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) hideBroken(img);
    });

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveDoc);
    document.addEventListener("error", onError, true);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeaveDoc);
      document.removeEventListener("error", onError, true);
    };
  }, []);
  return null;
}
