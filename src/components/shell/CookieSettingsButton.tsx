"use client";

import React from "react";

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("sv:open-cookie-settings"))}
      className="text-foreground/90 hover:text-accent text-left"
    >
      Cookie settings
    </button>
  );
}

