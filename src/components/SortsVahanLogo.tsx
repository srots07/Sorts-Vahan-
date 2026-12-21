import React from "react";

export function SortsVahanLogo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 sm:gap-2.5 rounded-[14px] dark:bg-white dark:px-2 sm:dark:px-2.5 dark:py-0.5 sm:dark:py-1 transition-colors whitespace-nowrap ${className}`}
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-6 h-6 sm:w-8 sm:h-8 shrink-0"
      >
        <defs>
          <linearGradient id="sv-arc" x1="0%" y1="0%" x2="100%" y2="30%">
            <stop offset="0%" stopColor="#5A12D4" />
            <stop offset="52%" stopColor="#1B3FC4" />
            <stop offset="100%" stopColor="#00C2F0" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#sv-arc)" />
        <path
          d="M10 12L18.5 29H21.5L30 12H25.5L20 23.5L14.5 12H10Z"
          fill="#FFFFFF"
        />
        <path
          d="M8 28.5C15 33 27 32.5 33 25"
          stroke="#00C2F0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display font-extrabold text-base sm:text-xl tracking-tight text-[#0B1B4D]">
        Sorts <span className="text-[#1B3FC4]">Vahan</span>
      </span>
    </span>
  );
}

