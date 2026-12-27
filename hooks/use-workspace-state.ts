"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { restoreExampleContent } from "@/lib/actions/restore-example";
import { EXAMPLE_RESUME } from "@/lib/resume/example";
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_EXPORT_SETTINGS,
  loadAppSettings,
  loadContent,
  loadExportSettings,
  saveAppSettings,
  saveContent,
  saveExportSettings,
  saveThemeSettings,
  type StorageLike,
} from "@/lib/state/persistence";
import {
  changeFont,
  changeTheme,
  getDefaultThemeSettings,
  loadThemeSettingsState,
  updateThemeColors,
} from "@/lib/state/theme-settings";
import type {
  AppAppearance,
  AppSettings,
  ExportSettings,
  PageSize,
  ThemeSettings,
} from "@/lib/state/types";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";

export interface UseWorkspaceStateOptions {
  storage?: StorageLike | null;
  autosaveDelayMs?: number;
}

export function useWorkspaceState(options: UseWorkspaceStateOptions = {}) {
  const { storage, autosaveDelayMs = 300 } = options;

  const [markdown, setMarkdownState] = useState(EXAMPLE_RESUME);
  const [themeSettings, setThemeSettingsState] = useState<ThemeSettings>(
    getDefaultThemeSettings,
  );
  const themeSettingsRef = useRef<ThemeSettings>(getDefaultThemeSettings());
  const [exportSettings, setExportSettingsState] = useState<ExportSettings>(
    DEFAULT_EXPORT_SETTINGS,
  );
  const [appSettings, setAppSettingsState] =
    useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  // Storage is client-only: reading it during render would desync the static export's
  // prerendered HTML from the first client render. Hydrating after mount is deliberate.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see comment above
    setMarkdownState(loadContent(storage));
    const loadedTheme = loadThemeSettingsState(storage);

    themeSettingsRef.current = loadedTheme;
    setThemeSettingsState(loadedTheme);
    setExportSettingsState(loadExportSettings(storage));
    setAppSettingsState(loadAppSettings(storage));
    setHydrated(true);
  }, [storage]);

  // Apply appearance only to the app chrome root; resume styles never use these CSS variables.
  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.documentElement.classList.toggle(
      "dark",
      appSettings.appAppearance === "dark",
    );
  }, [appSettings.appAppearance]);

  const pendingContentRef = useRef<string | null>(null);

  // Debounced Markdown autosave.
  useEffect(() => {
    if (!hydrated) {
      return;
    }

    pendingContentRef.current = markdown;
    const timer = setTimeout(() => {
      setSaveFailed(!saveContent(markdown, storage));
      pendingContentRef.current = null;
    }, autosaveDelayMs);

    return () => clearTimeout(timer);
  }, [markdown, hydrated, autosaveDelayMs, storage]);

  // Flush the pending edit before the page hides or the workspace unmounts.
  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const flush = () => {
      const pending = pendingContentRef.current;

      if (pending === null) {
        return;
      }

      pendingContentRef.current = null;
      setSaveFailed(!saveContent(pending, storage));
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };

    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleVisibility);
      flush();
    };
  }, [hydrated, storage]);

  const setMarkdown = useCallback((next: string) => {
    pendingContentRef.current = next;
    setMarkdownState(next);
  }, []);

  const commitThemeSettings = useCallback(
    (next: ThemeSettings) => {
      themeSettingsRef.current = next;
      setThemeSettingsState(next);
      setSaveFailed(!saveThemeSettings(next, storage));
    },
    [storage],
  );

  const setTheme = useCallback(
    (nextThemeId: string) => {
      commitThemeSettings(changeTheme(themeSettingsRef.current, nextThemeId));
    },
    [commitThemeSettings],
  );

  const setColors = useCallback(
    (colors: ThemeColorscheme): string | null => {
      const result = updateThemeColors(themeSettingsRef.current, colors);

      if (result.error) {
        return result.error;
      }

      commitThemeSettings(result.settings);

      return null;
    },
    [commitThemeSettings],
  );

  const setFont = useCallback(
    (nextFontId: string) => {
      commitThemeSettings(changeFont(themeSettingsRef.current, nextFontId));
    },
    [commitThemeSettings],
  );

  const setPageSize = useCallback(
    (pageSize: PageSize) => {
      const next: ExportSettings = { ...exportSettings, pageSize };

      setExportSettingsState(next);
      setSaveFailed(!saveExportSettings(next, storage));
    },
    [exportSettings, storage],
  );

  const setAppearance = useCallback(
    (appAppearance: AppAppearance) => {
      const next: AppSettings = { ...appSettings, appAppearance };

      setAppSettingsState(next);
      setSaveFailed(!saveAppSettings(next, storage));
    },
    [appSettings, storage],
  );

  const toggleAppearance = useCallback(() => {
    const next: AppSettings = {
      appAppearance: appSettings.appAppearance === "light" ? "dark" : "light",
    };

    setAppSettingsState(next);
    setSaveFailed(!saveAppSettings(next, storage));
  }, [appSettings, storage]);

  const restoreExample = useCallback(() => {
    // Content-only restore: writes markdown, never touches theme/export/app settings.
    const markdownExample = restoreExampleContent(storage);

    // The example is already saved; do not let an older pending edit overwrite it.
    pendingContentRef.current = null;
    setMarkdownState(markdownExample);

    return markdownExample;
  }, [storage]);

  return {
    hydrated,
    saveFailed,
    markdown,
    setMarkdown,
    themeSettings,
    setTheme,
    setColors,
    setFont,
    exportSettings,
    setPageSize,
    appSettings,
    setAppearance,
    toggleAppearance,
    restoreExample,
  };
}
