import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFontWarmup } from "@/hooks/use-font-warmup";
import { ATS_FONT_IDS, getFontFileUrls } from "@/lib/pdf/fonts";
import { CACHE_URLS_MESSAGE } from "./cache-urls";
import { getWarmFontUrls } from "./warm-fonts";

const originalMatchMedia = window.matchMedia;
const originalServiceWorker = Object.getOwnPropertyDescriptor(
  navigator,
  "serviceWorker",
);
const originalOnLine = Object.getOwnPropertyDescriptor(
  window.navigator,
  "onLine",
);

let postMessage: ReturnType<typeof vi.fn>;

function stubServiceWorker(ready = true) {
  postMessage = vi.fn();

  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      ready: ready
        ? Promise.resolve({ active: { postMessage } })
        : new Promise(() => {}),
    },
  });
}

function stubStandalone(standalone: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: standalone,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
}

function stubOnline(online: boolean) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: online,
  });
}

function warmMessage(urls: string[]) {
  return { type: CACHE_URLS_MESSAGE, urls };
}

describe("font warm-up", () => {
  beforeEach(() => {
    stubStandalone(false);
    stubOnline(true);
    stubServiceWorker();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    window.matchMedia = originalMatchMedia;

    if (originalServiceWorker) {
      Object.defineProperty(navigator, "serviceWorker", originalServiceWorker);
    } else {
      delete (navigator as unknown as { serviceWorker?: unknown })
        .serviceWorker;
    }

    if (originalOnLine) {
      Object.defineProperty(navigator, "onLine", originalOnLine);
    }
  });

  it("builds urls for only the active family by default", () => {
    expect(getWarmFontUrls("arimo")).toEqual(getFontFileUrls("arimo"));
    expect(getWarmFontUrls("arimo")).toHaveLength(3);
  });

  it("warms the active font family when online in a browser tab", async () => {
    renderHook(() => useFontWarmup("carlito"));

    await waitFor(() => expect(postMessage).toHaveBeenCalledTimes(1));

    expect(postMessage).toHaveBeenCalledWith(
      warmMessage(getFontFileUrls("carlito")),
    );
  });

  it("warms every family in standalone display mode", async () => {
    stubStandalone(true);

    renderHook(() => useFontWarmup("carlito"));

    const allUrls = ATS_FONT_IDS.flatMap((id) => getFontFileUrls(id));

    await waitFor(() => expect(postMessage).toHaveBeenCalledTimes(1));
    expect(postMessage).toHaveBeenCalledWith(warmMessage(allUrls));
  });

  it("warms every family after the appinstalled event", async () => {
    renderHook(() => useFontWarmup("tinos"));

    await waitFor(() => expect(postMessage).toHaveBeenCalledTimes(1));

    window.dispatchEvent(new Event("appinstalled"));

    const allUrls = ATS_FONT_IDS.flatMap((id) => getFontFileUrls(id));

    await waitFor(() => expect(postMessage).toHaveBeenCalledTimes(2));
    expect(postMessage).toHaveBeenLastCalledWith(warmMessage(allUrls));
  });

  it("does not message the worker while offline", async () => {
    stubOnline(false);

    renderHook(() => useFontWarmup("arimo"));

    await Promise.resolve();
    await Promise.resolve();
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("does nothing when the worker is not available", async () => {
    delete (navigator as unknown as { serviceWorker?: unknown }).serviceWorker;

    renderHook(() => useFontWarmup("arimo"));

    await Promise.resolve();
    expect(postMessage).not.toHaveBeenCalled();
  });
});
