import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ATS_FONT_IDS, getFontFileUrls } from "@/lib/pdf/fonts";
import {
  computeFontAvailability,
  useFontAvailability,
} from "./use-font-availability";

const originalOnLine = Object.getOwnPropertyDescriptor(
  window.navigator,
  "onLine",
);
const originalCaches = Object.getOwnPropertyDescriptor(globalThis, "caches");

function stubOnline(online: boolean) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: online,
  });
}

function stubCaches(cachedUrls: Set<string> | null) {
  if (cachedUrls === null) {
    vi.stubGlobal("caches", undefined);

    return;
  }

  vi.stubGlobal("caches", {
    match: vi.fn(async (url: string) =>
      cachedUrls.has(url) ? new Response("cached") : undefined,
    ),
  });
}

function fontUrls(ids = ATS_FONT_IDS): Set<string> {
  return new Set(ids.flatMap((id) => getFontFileUrls(id)));
}

describe("useFontAvailability", () => {
  afterEach(() => {
    vi.unstubAllGlobals();

    if (originalOnLine) {
      Object.defineProperty(navigator, "onLine", originalOnLine);
    }

    if (originalCaches) {
      Object.defineProperty(globalThis, "caches", originalCaches);
    }
  });

  it("treats every font as available while online", async () => {
    stubOnline(true);
    stubCaches(new Set());

    const available = await computeFontAvailability();

    expect(ATS_FONT_IDS.every((id) => available[id] === true)).toBe(true);

    expect(globalThis.caches.match).not.toHaveBeenCalled();
  });

  it("keeps cached fonts available while offline", async () => {
    stubOnline(false);
    stubCaches(fontUrls());

    const available = await computeFontAvailability();

    expect(ATS_FONT_IDS.every((id) => available[id] === true)).toBe(true);

    expect(globalThis.caches.match).toHaveBeenCalledWith(
      "/fonts/Gelasio-Italic.ttf",
    );
  });

  it("disables uncached fonts while offline and re-enables when online", async () => {
    stubOnline(false);
    stubCaches(fontUrls(["arimo"]));

    const { result } = renderHook(() => useFontAvailability());

    await waitFor(() => {
      expect(result.current.available.arimo).toBe(true);
      expect(result.current.available.carlito).toBe(false);
    });

    expect(result.current.available.tinos).toBe(false);
    expect(result.current.available.gelasio).toBe(false);

    stubOnline(true);

    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() => expect(result.current.available.carlito).toBe(true));
    expect(result.current.available.tinos).toBe(true);
  });

  it("recomputes availability when the picker opens", async () => {
    stubOnline(false);
    stubCaches(new Set());

    const { result } = renderHook(() => useFontAvailability());

    await waitFor(() => expect(result.current.available.arimo).toBe(false));

    stubCaches(fontUrls(["arimo"]));

    act(() => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.available.arimo).toBe(true);
      expect(result.current.available.carlito).toBe(false);
    });
  });

  it("treats fonts as available when the Cache API is missing", async () => {
    stubOnline(false);
    stubCaches(null);

    const available = await computeFontAvailability();

    expect(ATS_FONT_IDS.every((id) => available[id] === true)).toBe(true);
  });

  it("recomputes on offline events", async () => {
    stubOnline(true);
    stubCaches(new Set());

    const { result } = renderHook(() => useFontAvailability());

    await waitFor(() => expect(result.current.available.arimo).toBe(true));

    stubOnline(false);

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    await waitFor(() => expect(result.current.available.arimo).toBe(false));
  });
});
