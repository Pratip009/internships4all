"use client";

import { useEffect } from "react";
import { SOURCE_COOKIE } from "@/lib/source-cookie";

/** Remembers which campaign or website first brought someone here, for 30 days. */
export function SourceTracker() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const tagged = q.get("utm_source");
    if (document.cookie.includes(`${SOURCE_COOKIE}=`) && !tagged) return;
    let referrer = "";
    try {
      const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
      if (host !== window.location.hostname.replace(/^www\./, "")) referrer = host;
    } catch {}
    const value = new URLSearchParams({ s: (tagged || referrer || "direct").slice(0, 120), c: (q.get("utm_campaign") ?? "").slice(0, 120) });
    document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(value.toString())}; path=/; max-age=2592000; samesite=lax`;
  }, []);
  return null;
}
