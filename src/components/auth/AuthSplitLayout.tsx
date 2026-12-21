"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const SLIDES = [
  {
    image: "/brand/auth-slides/slide-1.jpg",
    title: "Compare Verified On-Road Prices",
    subtitle: "Transparent RTO, insurance & variant breakups across India",
  },
  {
    image: "/brand/auth-slides/slide-2.jpg",
    title: "Real-World Cars, Bikes & EVs",
    subtitle: "Track launches, range, mileage & expert verdicts",
  },
  {
    image: "/brand/auth-slides/slide-3.png",
    title: "Your Garage, Your Way",
    subtitle: "Save favourites, price snapshots & dealer enquiries in one place",
  },
];

export function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
    </svg>
  );
}

export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[slideIndex];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[22px] border border-border bg-surface shadow-2xl overflow-hidden">
        {/* Left Showcase Panel */}
        <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between min-h-[580px] p-6 bg-slate-950 text-white overflow-hidden">
          {SLIDES.map((s, idx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.image}
              src={s.image}
              alt={s.title}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                idx === slideIndex ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/60" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-2 bg-white/95 rounded-[14px] px-3 py-1.5 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo.png" alt="Sorts Vahan" className="h-6 w-auto" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
            >
              <span>Back to website</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Bottom Caption & Indicators */}
          <div className="relative z-10 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display font-extrabold text-2xl leading-tight">{current.title}</h2>
              <p className="text-xs text-white/80">{current.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.image}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIndex ? "w-8 bg-white" : "w-4 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-6 p-6 sm:p-9 flex flex-col justify-center">
          {children}
        </div>
      </div>
    </div>
  );
}

