"use client";

import { useMemo, useState } from "react";
import { Check, SlidersHorizontal } from "lucide-react";
import { AppearanceToggle } from "@/components/appearance-toggle";
import { DownloadButton } from "@/components/download-button";
import { MarkdownEditor } from "@/components/markdown-editor";
import { PreviewPane } from "@/components/preview-pane";
import { RestoreExampleButton } from "@/components/restore-example-button";
import {
  ExportSettingsControl,
  ThemeSettingsControls,
} from "@/components/settings-controls";
import { Button } from "@/components/ui/button";
import { SegmentedSwitch } from "@/components/ui/segmented-switch";
import { Sheet } from "@/components/ui/sheet";
import { useFontWarmup } from "@/hooks/use-font-warmup";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { isFontId } from "@/lib/pdf/fonts";
import { usePdfGeneration } from "@/lib/pdf/use-pdf-generation";
import { parseResumeMarkdown } from "@/lib/resume/parse";
import type { StorageLike } from "@/lib/state/persistence";
import type { AppAppearance, PageSize, ThemeSettings } from "@/lib/state/types";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";

export interface WorkspaceProps {
  storage?: StorageLike | null;
  autosaveDelayMs?: number;
  pdfDebounceMs?: number;
}

type MobileView = "edit" | "preview";

interface SettingsProps {
  themeSettings: ThemeSettings;
  onThemeChange: (themeId: string) => void;
  onColorsChange: (colors: ThemeColorscheme) => string | null;
  onFontChange: (fontId: string) => void;
  pageSize: PageSize;
  onPageSizeChange: (pageSize: PageSize) => void;
}

export function Workspace({
  storage,
  autosaveDelayMs,
  pdfDebounceMs,
}: WorkspaceProps = {}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const workspace = useWorkspaceState({ storage, autosaveDelayMs });
  const [mobileView, setMobileView] = useState<MobileView>("edit");
  const [previewReady, setPreviewReady] = useState(false);

  useFontWarmup(
    isFontId(workspace.themeSettings.fontId)
      ? workspace.themeSettings.fontId
      : "arimo",
  );

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [lastIsDesktop, setLastIsDesktop] = useState(isDesktop);

  // Close the mobile customize sheet when the viewport grows to desktop.
  if (lastIsDesktop !== isDesktop) {
    setLastIsDesktop(isDesktop);

    if (isDesktop) {
      setCustomizeOpen(false);
    }
  }

  const model = useMemo(
    () => parseResumeMarkdown(workspace.markdown),
    [workspace.markdown],
  );

  // App appearance is intentionally NOT an input to PDF generation.
  const pdf = usePdfGeneration({
    markdown: workspace.markdown,
    themeId: workspace.themeSettings.themeId,
    colors: workspace.themeSettings.colors,
    fontId: workspace.themeSettings.fontId,
    pageSize: workspace.exportSettings.pageSize,
    enabled: isDesktop || previewReady || mobileView === "preview",
    debounceMs: pdfDebounceMs,
  });

  if (pdf.blobUrl && !previewReady) {
    setPreviewReady(true);
  }

  const settingsProps: SettingsProps = {
    themeSettings: workspace.themeSettings,
    onThemeChange: workspace.setTheme,
    onColorsChange: workspace.setColors,
    onFontChange: workspace.setFont,
    pageSize: workspace.exportSettings.pageSize,
    onPageSizeChange: workspace.setPageSize,
  };

  const editor = (
    <MarkdownEditor
      value={workspace.markdown}
      onChange={workspace.setMarkdown}
      className="flex-1"
    />
  );

  const preview = (
    <PreviewPane
      blobUrl={pdf.blobUrl}
      status={pdf.status}
      isGenerating={pdf.isGenerating}
      error={pdf.error}
      pageCount={pdf.pageCount}
      pageSize={workspace.exportSettings.pageSize}
      paperColor={workspace.themeSettings.colors.paper}
      fitPageHeight={!isDesktop}
    />
  );

  const downloadProps = {
    title: model.title,
    blobUrl: pdf.blobUrl,
    blob: pdf.blob,
    pageCount: pdf.pageCount,
    onPrepare:
      !isDesktop && !previewReady
        ? () => {
            setPreviewReady(true);
            setMobileView("preview");
          }
        : undefined,
  };

  return (
    <div
      className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground"
      data-testid="workspace-root"
    >
      {isDesktop ? (
        <>
          <div className="flex min-h-0 flex-1" data-testid="desktop-layout">
            <section
              aria-label="Markdown editor"
              className="flex min-h-0 w-[44%] min-w-0 flex-col border-r border-border bg-editor"
            >
              {editor}
            </section>
            <section
              aria-label="Resume preview"
              className="flex min-h-0 min-w-0 flex-1 flex-col bg-canvas"
            >
              {preview}
            </section>
          </div>
          <DesktopToolbar
            settings={settingsProps}
            appearance={workspace.appSettings.appAppearance}
            saveFailed={workspace.saveFailed}
            onToggleAppearance={workspace.toggleAppearance}
            onRestore={workspace.restoreExample}
            download={downloadProps}
          />
        </>
      ) : (
        <>
          <MobileTopBar
            appearance={workspace.appSettings.appAppearance}
            saveFailed={workspace.saveFailed}
            onToggleAppearance={workspace.toggleAppearance}
            onRestore={workspace.restoreExample}
          />
          <div
            className="flex min-h-0 flex-1 flex-col"
            style={{
              paddingLeft: "env(safe-area-inset-left)",
              paddingRight: "env(safe-area-inset-right)",
            }}
            data-testid="mobile-layout"
          >
            {mobileView === "edit" ? (
              <div className="flex min-h-0 flex-1 flex-col">{editor}</div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">{preview}</div>
            )}
          </div>
          <MobileBottomBar
            view={mobileView}
            onViewChange={(view) => {
              setMobileView(view);

              if (view === "preview") {
                setPreviewReady(true);
              }
            }}
            onOpenCustomize={() => {
              setMobileView("preview");
              setPreviewReady(true);
              setCustomizeOpen(true);
            }}
            download={downloadProps}
          />
          <CustomizeSheet
            open={customizeOpen}
            onOpenChange={setCustomizeOpen}
            settings={settingsProps}
          />
        </>
      )}
    </div>
  );
}

function DesktopToolbar({
  settings,
  appearance,
  saveFailed,
  onToggleAppearance,
  onRestore,
  download,
}: {
  settings: SettingsProps;
  appearance: AppAppearance;
  saveFailed: boolean;
  onToggleAppearance: () => void;
  onRestore: () => void;
  download: {
    title: string;
    blobUrl: string | null;
    blob: Blob | null;
    pageCount: number;
  };
}) {
  return (
    <footer
      className="flex h-16 shrink-0 items-center overflow-x-auto border-t border-border bg-surface"
      data-testid="desktop-toolbar"
    >
      <div className="flex shrink-0 items-center gap-4 pl-4">
        <div
          role="group"
          aria-label="Theme settings"
          className="flex flex-col gap-1.5"
        >
          <span className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
            Theme settings
          </span>
          <ThemeSettingsControls
            layout="desktop"
            settings={settings.themeSettings}
            onThemeChange={settings.onThemeChange}
            onColorsChange={settings.onColorsChange}
            onFontChange={settings.onFontChange}
          />
        </div>
        <div className="h-10 w-px bg-border" aria-hidden="true" />
        <div
          role="group"
          aria-label="Export settings"
          className="flex flex-col gap-1.5"
        >
          <span className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
            Export settings
          </span>
          <ExportSettingsControl
            layout="desktop"
            pageSize={settings.pageSize}
            onPageSizeChange={settings.onPageSizeChange}
          />
        </div>
      </div>

      <div
        role="group"
        aria-label="Actions"
        className="ml-auto flex h-16 shrink-0 items-center gap-2 pr-3"
      >
        {saveFailed ? (
          <span
            role="status"
            className="text-[11px] font-medium text-destructive"
          >
            Not saved
          </span>
        ) : null}
        <AppearanceToggle
          appearance={appearance}
          onToggle={onToggleAppearance}
          size="lg"
        />
        <RestoreExampleButton onRestore={onRestore} className="h-12 px-4" />
        <DownloadButton {...download} className="h-12 px-4" />
      </div>
    </footer>
  );
}

function MobileTopBar({
  appearance,
  saveFailed,
  onToggleAppearance,
  onRestore,
}: {
  appearance: AppAppearance;
  saveFailed: boolean;
  onToggleAppearance: () => void;
  onRestore: () => void;
}) {
  return (
    <header
      className="mdcv-mobile-top-bar shrink-0 border-b border-border bg-background"
      data-testid="mobile-top-bar"
    >
      <div
        className="flex h-11 items-center"
        style={{
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
        }}
      >
        <span className="text-[13px] font-semibold">Markdown CV</span>
        <div className="ml-auto flex items-center gap-2">
          <span
            className={
              saveFailed
                ? "text-[10.5px] text-destructive"
                : "text-[10.5px] text-muted-foreground"
            }
          >
            {saveFailed ? "Not saved" : "Autosaved"}
          </span>
          <RestoreExampleButton iconOnly onRestore={onRestore} />
          <AppearanceToggle
            appearance={appearance}
            onToggle={onToggleAppearance}
            size="sm"
          />
        </div>
      </div>
    </header>
  );
}

function MobileBottomBar({
  view,
  onViewChange,
  onOpenCustomize,
  download,
}: {
  view: MobileView;
  onViewChange: (view: MobileView) => void;
  onOpenCustomize: () => void;
  download: {
    title: string;
    blobUrl: string | null;
    blob: Blob | null;
    pageCount: number;
    onPrepare?: () => void;
  };
}) {
  return (
    <div
      className="mdcv-mobile-bottom-bar shrink-0 border-t border-border bg-surface"
      data-testid="mobile-bottom-bar"
    >
      <div
        className="flex h-15 items-center gap-1.5"
        style={{
          paddingLeft: "max(9px, env(safe-area-inset-left))",
          paddingRight: "max(9px, env(safe-area-inset-right))",
        }}
      >
        <SegmentedSwitch
          ariaLabel="Editor or preview"
          className="min-w-0 flex-1"
          value={view}
          onChange={onViewChange}
          options={[
            { value: "edit", label: "Edit", testId: "edit-tab" },
            { value: "preview", label: "Preview", testId: "preview-tab" },
          ]}
        />
        <Button
          variant="secondary"
          onClick={onOpenCustomize}
          data-testid="customize-button"
          className="h-8 w-23 shrink-0 gap-1 px-0 text-[11px] [&_svg]:size-3"
        >
          <SlidersHorizontal aria-hidden="true" />
          Customize
        </Button>
        <DownloadButton
          {...download}
          className="h-8 w-22 shrink-0 gap-1 px-0 text-[11px] [&_svg]:size-3"
        />
      </div>
    </div>
  );
}

function CustomizeSheet({
  open,
  onOpenChange,
  settings,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: SettingsProps;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Customize"
      headerAction={
        <Button
          variant="ghost"
          onClick={() => onOpenChange(false)}
          data-testid="customize-done"
          className="h-7 px-1.5 text-xs font-medium text-primary hover:bg-surface hover:text-primary [&_svg]:size-3"
        >
          <Check aria-hidden="true" />
          Done
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <section
          role="group"
          aria-label="Theme settings"
          className="flex flex-col gap-3"
        >
          <h3 className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
            Theme settings
          </h3>
          <ThemeSettingsControls
            layout="sheet"
            settings={settings.themeSettings}
            onThemeChange={settings.onThemeChange}
            onColorsChange={settings.onColorsChange}
            onFontChange={settings.onFontChange}
          />
        </section>
        <div className="h-px bg-border" aria-hidden="true" />
        <section
          role="group"
          aria-label="Export settings"
          className="flex flex-col gap-3"
        >
          <h3 className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
            Export settings
          </h3>
          <ExportSettingsControl
            layout="sheet"
            pageSize={settings.pageSize}
            onPageSizeChange={settings.onPageSizeChange}
          />
        </section>
      </div>
    </Sheet>
  );
}
