import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EXAMPLE_RESUME } from "@/lib/resume/example";
import {
  STORAGE_KEYS,
  DEFAULT_APP_SETTINGS,
  DEFAULT_EXPORT_SETTINGS,
  saveAppSettings,
  saveContent,
  saveExportSettings,
  saveThemeSettings,
  type StorageLike,
} from "@/lib/state/persistence";
import { getDefaultThemeSettings } from "@/lib/state/theme-settings";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import { THEMES, getDefaultColors } from "@/lib/themes/registry";
import { useWorkspaceState } from "./use-workspace-state";

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  failWrites = false;
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    if (this.failWrites) {
      throw new Error("quota exceeded");
    }

    this.data.set(key, value);
  }
}

const CUSTOM_COLORS: ThemeColorscheme = {
  paper: "#FFFFFF",
  ink: "#0F172A",
  muted: "#334155",
  accent: "#6D28D9",
  rule: "#CBD5E1",
  link: "#2563EB",
};

describe("useWorkspaceState", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
  });

  it("uses light appearance, A4 paper, and default theme settings/colors by default", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    expect(result.current.appSettings).toEqual(DEFAULT_APP_SETTINGS);
    expect(result.current.appSettings.appAppearance).toBe("light");
    expect(result.current.exportSettings).toEqual(DEFAULT_EXPORT_SETTINGS);
    expect(result.current.exportSettings.pageSize).toBe("A4");
    expect(result.current.themeSettings).toEqual(getDefaultThemeSettings());
    expect(result.current.markdown).toBe(EXAMPLE_RESUME);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("persists content, custom theme colors, export, and appearance across reloads", async () => {
    const storage = new MemoryStorage();
    const first = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(first.result.current.hydrated).toBe(true));

    let error: string | null = "unset";

    act(() => {
      first.result.current.setMarkdown("# Saved\nContent");

      error = first.result.current.setColors({
        ...first.result.current.themeSettings.colors,
        accent: "#6D28D9",
      });

      first.result.current.setPageSize("Letter");
      first.result.current.toggleAppearance();
    });

    expect(error).toBeNull();

    await waitFor(() => {
      expect(
        JSON.parse(storage.getItem(STORAGE_KEYS.content) as string),
      ).toEqual({
        markdown: "# Saved\nContent",
      });
    });

    first.unmount();

    const second = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(second.result.current.hydrated).toBe(true));

    expect(second.result.current.markdown).toBe("# Saved\nContent");
    expect(second.result.current.themeSettings.colors.accent).toBe("#6D28D9");
    expect(second.result.current.themeSettings.themeId).toBe("classic");
    expect(second.result.current.exportSettings.pageSize).toBe("Letter");
    expect(second.result.current.appSettings.appAppearance).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("rejects invalid hex, green, and low-contrast color edits without changing settings", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    const before = result.current.themeSettings;
    const keyBefore = storage.getItem(STORAGE_KEYS.themeSettings);

    let invalidError: string | null = null;
    let greenError: string | null = null;
    let contrastError: string | null = null;

    act(() => {
      invalidError = result.current.setColors({
        ...result.current.themeSettings.colors,
        accent: "nope",
      });

      greenError = result.current.setColors({
        ...result.current.themeSettings.colors,
        accent: "#16A34A",
      });

      contrastError = result.current.setColors({
        ...result.current.themeSettings.colors,
        muted: "#BBBBBB",
      });
    });

    expect(invalidError).toMatch(/valid 6-digit hex/i);
    expect(greenError).toMatch(/green/i);
    expect(contrastError).toMatch(/contrast/i);
    expect(result.current.themeSettings).toEqual(before);
    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(keyBefore);

    let okError: string | null = "unset";

    act(() => {
      okError = result.current.setColors({
        ...result.current.themeSettings.colors,
        accent: "#6d28d9",
      });
    });

    expect(okError).toBeNull();
    expect(result.current.themeSettings.colors.accent).toBe("#6D28D9");

    expect(
      JSON.parse(storage.getItem(STORAGE_KEYS.themeSettings) as string).colors
        .accent,
    ).toBe("#6D28D9");
  });

  it("theme switching resets colors and font but preserves paper size and app appearance", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => {
      result.current.setColors({
        ...result.current.themeSettings.colors,
        accent: "#6D28D9",
      });

      result.current.setFont("tinos");
      result.current.setPageSize("Letter");
      result.current.setAppearance("dark");
    });

    const exportKey = storage.getItem(STORAGE_KEYS.exportSettings);
    const appKey = storage.getItem(STORAGE_KEYS.appSettings);

    act(() => {
      result.current.setTheme("compact");
    });

    const compact = THEMES.find((t) => t.id === "compact")!;

    expect(result.current.themeSettings).toEqual({
      themeId: "compact",
      colors: getDefaultColors(compact),
      fontId: compact.defaultFontId,
    });

    expect(result.current.exportSettings.pageSize).toBe("Letter");
    expect(result.current.appSettings.appAppearance).toBe("dark");
    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(exportKey);
    expect(storage.getItem(STORAGE_KEYS.appSettings)).toBe(appKey);
  });

  it("changing paper size does not reset theme settings, custom colors, or app appearance", async () => {
    const storage = new MemoryStorage();

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveAppSettings({ appAppearance: "dark" }, storage);
    saveContent("# Keep", storage);

    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => {
      result.current.setPageSize("Letter");
    });

    expect(result.current.exportSettings.pageSize).toBe("Letter");

    expect(result.current.themeSettings).toEqual({
      themeId: "classic",
      colors: CUSTOM_COLORS,
      fontId: "tinos",
    });

    expect(result.current.appSettings.appAppearance).toBe("dark");
    expect(result.current.markdown).toBe("# Keep");
  });

  it("toggling appearance changes only the chrome class and app settings, not theme colors or export settings", async () => {
    const storage = new MemoryStorage();

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveExportSettings({ pageSize: "Letter" }, storage);
    saveAppSettings({ appAppearance: "light" }, storage);

    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    const themeKeyBefore = storage.getItem(STORAGE_KEYS.themeSettings);
    const exportKeyBefore = storage.getItem(STORAGE_KEYS.exportSettings);
    const resolvedBefore = result.current.themeSettings;

    act(() => {
      result.current.toggleAppearance();
    });

    expect(result.current.appSettings.appAppearance).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(themeKeyBefore);
    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(exportKeyBefore);
    expect(result.current.themeSettings).toEqual(resolvedBefore);
    expect(result.current.themeSettings.colors).toEqual(CUSTOM_COLORS);
    expect(result.current.exportSettings.pageSize).toBe("Letter");
  });

  it("flushes pending markdown when the tab becomes hidden", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 60_000 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => {
      result.current.setMarkdown("# Hidden tab edit");
    });

    const descriptor = Object.getOwnPropertyDescriptor(
      document,
      "visibilityState",
    );

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });

    try {
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });

      expect(
        JSON.parse(storage.getItem(STORAGE_KEYS.content) as string),
      ).toEqual({
        markdown: "# Hidden tab edit",
      });
    } finally {
      Object.defineProperty(
        document,
        "visibilityState",
        descriptor ?? { configurable: true, value: "visible" },
      );
    }
  });

  it("reports failed saves and clears the flag after a successful save", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 5 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    storage.failWrites = true;

    act(() => {
      result.current.setMarkdown("# Failed save");
    });

    await waitFor(() => expect(result.current.saveFailed).toBe(true));

    storage.failWrites = false;

    act(() => {
      result.current.setMarkdown("# Saved again");
    });

    await waitFor(() => expect(result.current.saveFailed).toBe(false));

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: "# Saved again",
      },
    );
  });

  it("hydrates with defaults when storage is unavailable", async () => {
    const storage: StorageLike = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));
    expect(result.current.markdown).toBe(EXAMPLE_RESUME);
    expect(result.current.themeSettings).toEqual(getDefaultThemeSettings());
  });

  it("flushes pending markdown before pagehide and unmount", async () => {
    const storage = new MemoryStorage();
    const first = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 60_000 }),
    );

    await waitFor(() => expect(first.result.current.hydrated).toBe(true));

    act(() => {
      first.result.current.setMarkdown("# Pagehide edit");
    });

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: "# Pagehide edit",
      },
    );

    act(() => {
      first.result.current.setMarkdown("# Unmount edit");
    });

    first.unmount();

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: "# Unmount edit",
      },
    );
  });

  it("does not let an old pending autosave overwrite a restored example", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 60_000 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => {
      result.current.setMarkdown("# Pending draft");
    });

    act(() => {
      result.current.restoreExample();
      window.dispatchEvent(new Event("pagehide"));
    });

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: EXAMPLE_RESUME,
      },
    );
  });

  it("applies a dark paper/ink palette as one edit", async () => {
    const storage = new MemoryStorage();
    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    let error: string | null = "unset";

    act(() => {
      error = result.current.setColors({
        paper: "#0F172A",
        ink: "#F8FAFC",
        muted: "#CBD5E1",
        accent: "#93C5FD",
        rule: "#334155",
        link: "#60A5FA",
      });
    });

    expect(error).toBeNull();
    expect(result.current.themeSettings.colors.paper).toBe("#0F172A");
    expect(result.current.themeSettings.colors.ink).toBe("#F8FAFC");

    expect(
      JSON.parse(storage.getItem(STORAGE_KEYS.themeSettings) as string).colors
        .paper,
    ).toBe("#0F172A");
  });

  it("restore example replaces only markdown content and preserves customized colors", async () => {
    const storage = new MemoryStorage();

    saveContent("# Custom", storage);

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveExportSettings({ pageSize: "Letter" }, storage);
    saveAppSettings({ appAppearance: "dark" }, storage);
    const themeKey = storage.getItem(STORAGE_KEYS.themeSettings);
    const exportKey = storage.getItem(STORAGE_KEYS.exportSettings);
    const appKey = storage.getItem(STORAGE_KEYS.appSettings);

    const { result } = renderHook(() =>
      useWorkspaceState({ storage, autosaveDelayMs: 10 }),
    );

    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => {
      result.current.restoreExample();
    });

    expect(result.current.markdown).toBe(EXAMPLE_RESUME);

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: EXAMPLE_RESUME,
      },
    );

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(themeKey);
    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(exportKey);
    expect(storage.getItem(STORAGE_KEYS.appSettings)).toBe(appKey);
    expect(result.current.themeSettings.colors).toEqual(CUSTOM_COLORS);
  });
});
