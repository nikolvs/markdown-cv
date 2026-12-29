import { ATS_FONT_IDS, getFontFileUrls, type FontId } from "@/lib/pdf/fonts";
import { CACHE_URLS_MESSAGE } from "./cache-urls";

/** Font file URLs to warm: the active family, or every family when asked. */
export function getWarmFontUrls(
  activeFontId: FontId,
  allFamilies = false,
): string[] {
  const ids = allFamilies ? ATS_FONT_IDS : [activeFontId];

  return ids.flatMap((id) => getFontFileUrls(id));
}

export function isStandaloneDisplayMode(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches
  );
}

/**
 * Asks the service worker to cache font files in its runtime cache. The page
 * never writes worker caches directly.
 */
export async function warmFonts(
  activeFontId: FontId,
  allFamilies = false,
): Promise<void> {
  if (
    typeof navigator === "undefined" ||
    navigator.onLine === false ||
    !("serviceWorker" in navigator)
  ) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const worker = registration.active;

    if (!worker) {
      return;
    }

    worker.postMessage({
      type: CACHE_URLS_MESSAGE,
      urls: getWarmFontUrls(activeFontId, allFamilies),
    });
  } catch {
    // Font warm-up is best-effort; selection availability is checked separately.
  }
}
