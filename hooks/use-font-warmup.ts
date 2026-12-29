"use client";

import { useEffect } from "react";
import type { FontId } from "@/lib/pdf/fonts";
import { isStandaloneDisplayMode, warmFonts } from "@/lib/pwa/warm-fonts";

/**
 * Warms the active font family once the worker is ready and the app is online;
 * installed PWAs warm every family so all fonts stay selectable offline.
 */
export function useFontWarmup(activeFontId: FontId): void {
  useEffect(() => {
    const warm = (allFamilies: boolean) => {
      void warmFonts(activeFontId, allFamilies);
    };
    const handleInstalled = () => warm(true);

    warm(isStandaloneDisplayMode());
    window.addEventListener("appinstalled", handleInstalled);

    return () => window.removeEventListener("appinstalled", handleInstalled);
  }, [activeFontId]);
}
