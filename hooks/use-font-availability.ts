"use client";

import { useCallback, useEffect, useState } from "react";
import { ATS_FONT_IDS, getFontFileUrls, type FontId } from "@/lib/pdf/fonts";

function allAvailable(): Record<FontId, boolean> {
  return Object.fromEntries(ATS_FONT_IDS.map((id) => [id, true])) as Record<
    FontId,
    boolean
  >;
}

/** A family is available online, or offline when all of its files are cached. */
export async function computeFontAvailability(): Promise<
  Record<FontId, boolean>
> {
  if (
    typeof navigator === "undefined" ||
    navigator.onLine !== false ||
    typeof caches === "undefined" ||
    typeof caches.match !== "function"
  ) {
    return allAvailable();
  }

  const entries = await Promise.all(
    ATS_FONT_IDS.map(async (id) => {
      try {
        const matches = await Promise.all(
          getFontFileUrls(id).map((url) => caches.match(url)),
        );

        return [id, matches.every(Boolean)] as const;
      } catch {
        return [id, true] as const;
      }
    }),
  );

  return Object.fromEntries(entries) as Record<FontId, boolean>;
}

export interface FontAvailabilityState {
  available: Record<FontId, boolean>;
  refresh: () => void;
}

export function useFontAvailability(): FontAvailabilityState {
  const [available, setAvailable] =
    useState<Record<FontId, boolean>>(allAvailable);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    const update = () => {
      void computeFontAvailability().then((result) => {
        if (active) {
          setAvailable(result);
        }
      });
    };

    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);

    return () => {
      active = false;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [revision]);

  return { available, refresh };
}
