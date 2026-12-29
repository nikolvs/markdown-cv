import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { EXAMPLE_RESUME } from "@/lib/resume/example";
import {
  STORAGE_KEYS,
  saveAppSettings,
  saveContent,
  saveExportSettings,
  saveThemeSettings,
  type StorageLike,
} from "@/lib/state/persistence";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import { Workspace } from "./workspace";

vi.mock("@/lib/pdf/generator", () => ({
  buildResumeDocumentElement: vi.fn(),
  countPdfPages: vi.fn(async () => 1),
  generateResumePdfBlob: vi.fn(async () => ({
    blob: new Blob(["%PDF-1.4 mock"], { type: "application/pdf" }),
    pageCount: 1,
  })),
}));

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

const COLOR_LABELS = ["Paper", "Ink", "Muted", "Accent", "Rule", "Link"];

function mockMatchMedia(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function mockResponsiveMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();

  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    onchange: null,
    addEventListener: (event: string, listener: () => void) => {
      if (query === "(min-width: 768px)" && event === "change") {
        listeners.add(listener);
      }
    },
    removeEventListener: (event: string, listener: () => void) => {
      if (query === "(min-width: 768px)" && event === "change") {
        listeners.delete(listener);
      }
    },
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  return {
    setMatches(next: boolean) {
      matches = next;

      for (const listener of listeners) {
        listener();
      }
    },
  };
}

function getEditorView(): EditorView {
  const editor = screen.getByTestId("markdown-editor");
  const dom = editor.querySelector(".cm-editor") as HTMLElement;
  const view = EditorView.findFromDOM(dom);

  if (!view) {
    throw new Error("CodeMirror view not found");
  }

  return view;
}

let urlCounter = 0;

beforeAll(() => {
  (
    URL as unknown as { createObjectURL: (blob: Blob) => string }
  ).createObjectURL = vi.fn(() => `blob:mock-${++urlCounter}`);

  (
    URL as unknown as { revokeObjectURL: (url: string) => void }
  ).revokeObjectURL = vi.fn();
});

beforeEach(() => {
  document.documentElement.classList.remove("dark");
});

afterEach(() => {
  document.documentElement.classList.remove("dark");
  vi.clearAllMocks();
});

function expectColorControls(container: HTMLElement) {
  for (const label of COLOR_LABELS) {
    expect(
      within(container).getByLabelText(`${label} color picker`),
    ).toBeInTheDocument();

    expect(
      within(container).getByLabelText(`${label} hex`),
    ).toBeInTheDocument();
  }
}

describe("Workspace desktop layout", () => {
  it("renders editor left, preview right, and a grouped bottom toolbar with reachable controls", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    expect(screen.getByTestId("desktop-layout")).toBeInTheDocument();
    expect(screen.getByTestId("markdown-editor")).toBeInTheDocument();
    expect(screen.getByTestId("preview-pane")).toBeInTheDocument();
    expect(screen.queryByTestId("mobile-top-bar")).not.toBeInTheDocument();

    const toolbar = screen.getByTestId("desktop-toolbar");
    const themeGroup = within(toolbar).getByRole("group", {
      name: "Theme settings",
    });
    const exportGroup = within(toolbar).getByRole("group", {
      name: "Export settings",
    });
    const actionsGroup = within(toolbar).getByRole("group", {
      name: "Actions",
    });

    const themeSelect = within(themeGroup).getByRole("combobox", {
      name: "Theme",
    });

    expect(themeSelect).toBeInTheDocument();
    expect(themeSelect).toHaveTextContent(/Theme:/);
    expect(themeSelect).toHaveTextContent("Classic");
    const fontSelect = within(themeGroup).getByRole("combobox", {
      name: "Font",
    });

    expect(fontSelect).toBeInTheDocument();
    expect(fontSelect).toHaveTextContent(/Font:/);
    expect(fontSelect).toHaveTextContent("Arimo");

    expect(
      within(themeGroup).getByTestId("theme-colors-trigger"),
    ).toBeInTheDocument();

    expect(
      within(themeGroup).queryByRole("combobox", { name: "Colorscheme" }),
    ).not.toBeInTheDocument();

    const paperGroup = within(exportGroup).getByRole("group", {
      name: "Paper size",
    });
    const a4Button = within(paperGroup).getByRole("button", { name: "A4" });
    const letterButton = within(paperGroup).getByRole("button", {
      name: "Letter",
    });

    expect(a4Button).toHaveAttribute("aria-pressed", "true");
    expect(letterButton).toHaveAttribute("aria-pressed", "false");

    expect(
      within(exportGroup).queryByRole("combobox", { name: "Paper size" }),
    ).not.toBeInTheDocument();

    // Color picker + hex controls are available in the toolbar Theme settings popover.
    fireEvent.click(within(themeGroup).getByTestId("theme-colors-trigger"));
    const popover = await screen.findByTestId("theme-colors-popover");

    expectColorControls(popover);
    expect(within(popover).getByLabelText("Accent hex")).toHaveValue("#1F2937");

    // Appearance icon toggle sits immediately left of Restore example, then Download.
    const appearance = within(actionsGroup).getByTestId("appearance-toggle");
    const restore = within(actionsGroup).getByTestId("restore-button");
    const download = within(actionsGroup).getByTestId("download-button");

    expect(
      appearance.compareDocumentPosition(restore) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(
      restore.compareDocumentPosition(download) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(appearance).toHaveAttribute("aria-label", "Switch to dark mode");
    expect(appearance.querySelector("svg")).toBeInTheDocument();
    expect(appearance.textContent?.trim()).toBe("");
    expect(restore.querySelector("svg")).toBeInTheDocument();
    expect(download.querySelector("svg")).toBeInTheDocument();
    expect(download).toHaveClass("select-none");
    expect(letterButton).toHaveClass("select-none");
    expect(toolbar).toHaveTextContent("Theme settings");
    expect(toolbar).toHaveTextContent("Export settings");
    expect(toolbar).not.toHaveTextContent("App settings");
    expect(toolbar).not.toHaveTextContent("Actions");

    // Controls are keyboard focusable.
    for (const el of [
      themeSelect,
      fontSelect,
      within(themeGroup).getByTestId("theme-colors-trigger"),
      a4Button,
      appearance,
      restore,
    ]) {
      (el as HTMLElement).focus();
      expect(document.activeElement).toBe(el);
    }

    // Paper size segmented switch toggles between A4 and Letter and persists.
    fireEvent.click(letterButton);
    expect(letterButton).toHaveAttribute("aria-pressed", "true");
    expect(a4Button).toHaveAttribute("aria-pressed", "false");

    await waitFor(() => {
      expect(
        JSON.parse(storage.getItem(STORAGE_KEYS.exportSettings) as string),
      ).toEqual({
        pageSize: "Letter",
      });
    });

    fireEvent.click(a4Button);
    expect(a4Button).toHaveAttribute("aria-pressed", "true");
    expect(letterButton).toHaveAttribute("aria-pressed", "false");

    await waitFor(() => {
      expect(
        JSON.parse(storage.getItem(STORAGE_KEYS.exportSettings) as string),
      ).toEqual({
        pageSize: "A4",
      });
    });

    // Download becomes available (and focusable) once the initial PDF is generated.
    await waitFor(() => expect(download).toBeEnabled());
    (download as HTMLElement).focus();
    expect(document.activeElement).toBe(download);
  });

  it("edits theme colors via hex and picker, rejects invalid/green/low-contrast edits, and refreshes the preview", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={40} />,
    );

    await waitFor(() =>
      expect(screen.getByTestId("pdf-iframe")).toBeInTheDocument(),
    );

    const iframe = screen.getByTestId("pdf-iframe");
    const srcBefore = iframe.getAttribute("src");

    fireEvent.click(screen.getByTestId("theme-colors-trigger"));
    const popover = await screen.findByTestId("theme-colors-popover");

    const accentHex = within(popover).getByLabelText("Accent hex");

    fireEvent.change(accentHex, { target: { value: "#6d28d9" } });

    await waitFor(() => {
      const stored = JSON.parse(
        storage.getItem(STORAGE_KEYS.themeSettings) as string,
      );

      expect(stored.colors.accent).toBe("#6D28D9");
    });

    await waitFor(() => expect(iframe.getAttribute("src")).not.toBe(srcBefore));
    const storedAfterValid = storage.getItem(STORAGE_KEYS.themeSettings);

    // Invalid hex rejected with feedback and previous color kept.
    fireEvent.change(within(popover).getByLabelText("Ink hex"), {
      target: { value: "oops" },
    });

    expect(
      within(popover)
        .getAllByRole("alert")
        .some((el) => /valid 6-digit hex/i.test(el.textContent ?? "")),
    ).toBe(true);

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(storedAfterValid);

    // Green rejected.
    fireEvent.change(within(popover).getByLabelText("Link hex"), {
      target: { value: "#16A34A" },
    });

    expect(
      within(popover)
        .getAllByRole("alert")
        .some((el) => /green/i.test(el.textContent ?? "")),
    ).toBe(true);

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(storedAfterValid);

    // Low contrast rejected.
    fireEvent.change(within(popover).getByLabelText("Muted hex"), {
      target: { value: "#BBBBBB" },
    });

    expect(
      within(popover)
        .getAllByRole("alert")
        .some((el) => /contrast/i.test(el.textContent ?? "")),
    ).toBe(true);

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(storedAfterValid);

    // Blur restores the valid value.
    fireEvent.blur(within(popover).getByLabelText("Ink hex"));
    expect(within(popover).getByLabelText("Ink hex")).toHaveValue("#111827");

    // Closing discards the invalid draft palette before the next edit.
    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() =>
      expect(
        screen.queryByTestId("theme-colors-popover"),
      ).not.toBeInTheDocument(),
    );

    fireEvent.click(screen.getByTestId("theme-colors-trigger"));
    const reopenedPopover = await screen.findByTestId("theme-colors-popover");

    // Native color picker also edits a token.
    fireEvent.change(
      within(reopenedPopover).getByLabelText("Rule color picker"),
      {
        target: { value: "#94a3b8" },
      },
    );

    await waitFor(() => {
      const stored = JSON.parse(
        storage.getItem(STORAGE_KEYS.themeSettings) as string,
      );

      expect(stored.colors.rule).toBe("#94A3B8");
      expect(stored.colors.accent).toBe("#6D28D9");
    });
  });

  it("commits a dark paper/ink palette after all tokens are edited", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    fireEvent.click(screen.getByTestId("theme-colors-trigger"));
    const popover = await screen.findByTestId("theme-colors-popover");
    const keyBefore = storage.getItem(STORAGE_KEYS.themeSettings);
    const changeHex = (label: string, value: string) =>
      fireEvent.change(within(popover).getByLabelText(`${label} hex`), {
        target: { value },
      });

    changeHex("Paper", "#0f172a");

    expect(
      within(popover)
        .getAllByRole("alert")
        .some((el) => /contrast/i.test(el.textContent ?? "")),
    ).toBe(true);

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(keyBefore);

    changeHex("Ink", "#f8fafc");
    changeHex("Muted", "#cbd5e1");
    changeHex("Accent", "#93c5fd");
    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(keyBefore);

    changeHex("Link", "#60a5fa");

    await waitFor(() => {
      const stored = JSON.parse(
        storage.getItem(STORAGE_KEYS.themeSettings) as string,
      );

      expect(stored.colors).toEqual({
        paper: "#0F172A",
        ink: "#F8FAFC",
        muted: "#CBD5E1",
        accent: "#93C5FD",
        rule: "#D1D5DB",
        link: "#60A5FA",
      });
    });
  });

  it("restore confirmation does not mention app settings and only replaces content, preserving custom colors", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();

    saveContent("# Custom\n\nContent", storage);

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveExportSettings({ pageSize: "Letter" }, storage);
    saveAppSettings({ appAppearance: "dark" }, storage);
    const themeKey = storage.getItem(STORAGE_KEYS.themeSettings);
    const exportKey = storage.getItem(STORAGE_KEYS.exportSettings);
    const appKey = storage.getItem(STORAGE_KEYS.appSettings);

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    await waitFor(() =>
      expect(getEditorView().state.doc.toString()).toBe("# Custom\n\nContent"),
    );

    fireEvent.click(screen.getByTestId("restore-button"));
    const dialog = await screen.findByRole("alertdialog");

    expect(dialog).not.toHaveTextContent(/app settings/i);
    expect(dialog).toHaveTextContent("theme settings stay unchanged");

    fireEvent.click(screen.getByTestId("restore-cancel"));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );

    expect(getEditorView().state.doc.toString()).toBe("# Custom\n\nContent");

    fireEvent.click(screen.getByTestId("restore-button"));
    await screen.findByRole("alertdialog");
    fireEvent.click(screen.getByTestId("restore-confirm"));

    await waitFor(() =>
      expect(getEditorView().state.doc.toString()).toBe(EXAMPLE_RESUME),
    );

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(themeKey);
    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(exportKey);
    expect(storage.getItem(STORAGE_KEYS.appSettings)).toBe(appKey);
  });

  it("updates the preview iframe after the debounced regeneration", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={500} pdfDebounceMs={60} />,
    );

    await waitFor(
      () => expect(screen.getByTestId("pdf-iframe")).toBeInTheDocument(),
      {
        timeout: 2000,
      },
    );

    const srcBefore = screen.getByTestId("pdf-iframe").getAttribute("src");

    const view = getEditorView();

    act(() => {
      view.dispatch({
        changes: { from: 0, insert: "# Typing " },
        userEvent: "input.type",
      });
    });

    expect(screen.getByTestId("pdf-iframe").getAttribute("src")).toBe(
      srcBefore,
    );

    expect(screen.getByTestId("preview-loader")).toBeInTheDocument();

    await waitFor(
      () =>
        expect(screen.getByTestId("pdf-iframe").getAttribute("src")).not.toBe(
          srcBefore,
        ),
      { timeout: 2000 },
    );

    await waitFor(() =>
      expect(screen.queryByTestId("preview-loader")).not.toBeInTheDocument(),
    );
  });

  it("autosaves editor content and restores it on reload", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();
    const { unmount } = render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    await waitFor(() =>
      expect(screen.getByTestId("markdown-editor")).toBeInTheDocument(),
    );

    const view = getEditorView();

    act(() => {
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: "# Persisted\n\nTyped content",
        },
        userEvent: "input.type",
      });
    });

    await waitFor(() => {
      expect(
        JSON.parse(storage.getItem(STORAGE_KEYS.content) as string),
      ).toEqual({
        markdown: "# Persisted\n\nTyped content",
      });
    });

    unmount();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    await waitFor(() =>
      expect(getEditorView().state.doc.toString()).toBe(
        "# Persisted\n\nTyped content",
      ),
    );
  });

  it("keeps generating PDFs after resizing from desktop to mobile", async () => {
    const media = mockResponsiveMatchMedia(true);

    render(<Workspace storage={new MemoryStorage()} pdfDebounceMs={5} />);

    await waitFor(() =>
      expect(screen.getByTestId("pdf-iframe")).toBeInTheDocument(),
    );

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);

    act(() => media.setMatches(false));

    await waitFor(() =>
      expect(screen.getByTestId("mobile-layout")).toBeInTheDocument(),
    );

    const view = getEditorView();

    act(() => {
      view.dispatch({
        changes: { from: 0, insert: "# Resize " },
        userEvent: "input.type",
      });
    });

    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(2), {
      timeout: 2000,
    });
  });

  it("shows Not saved in the toolbar when an autosave write fails", async () => {
    mockMatchMedia(true);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    const toolbar = screen.getByTestId("desktop-toolbar");

    expect(within(toolbar).queryByText("Not saved")).not.toBeInTheDocument();

    storage.failWrites = true;
    const view = getEditorView();

    act(() => {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: "# Unsaved" },
        userEvent: "input.type",
      });
    });

    await waitFor(() =>
      expect(within(toolbar).getByText("Not saved")).toBeInTheDocument(),
    );
  });
});

describe("Workspace mobile layout", () => {
  it("defaults to editor, switches to preview preserving content, and exposes theme color + export groups", async () => {
    mockMatchMedia(false);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    expect(screen.getByTestId("mobile-layout")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-top-bar")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-bottom-bar")).toBeInTheDocument();
    expect(screen.queryByTestId("desktop-layout")).not.toBeInTheDocument();

    // Editor is shown by default.
    expect(screen.getByTestId("markdown-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("preview-pane")).not.toBeInTheDocument();

    expect(screen.getByTestId("edit-tab")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Appearance toggle and restore-example action live in the top bar.
    const topBar = screen.getByTestId("mobile-top-bar");
    const appearance = within(topBar).getByTestId("appearance-toggle");

    expect(appearance.querySelector("svg")).toBeInTheDocument();
    const mobileRestore = within(topBar).getByTestId("restore-button");

    expect(mobileRestore).toHaveAttribute("aria-label", "Restore example");
    expect(mobileRestore.querySelector("svg")).toBeInTheDocument();
    fireEvent.click(mobileRestore);
    const restoreDialog = await screen.findByRole("alertdialog");

    expect(restoreDialog).toHaveTextContent("Restore example?");
    fireEvent.click(screen.getByTestId("restore-cancel"));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );

    // Edit content, switch to preview, then back to editor.
    const view = getEditorView();

    act(() => {
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: "# Mobile edit",
        },
        userEvent: "input.type",
      });
    });

    fireEvent.click(screen.getByTestId("preview-tab"));
    expect(screen.queryByTestId("markdown-editor")).not.toBeInTheDocument();
    expect(screen.getByTestId("preview-pane")).toBeInTheDocument();

    expect(screen.getByTestId("preview-tab")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByTestId("edit-tab"));
    expect(screen.getByTestId("markdown-editor")).toBeInTheDocument();
    expect(getEditorView().state.doc.toString()).toBe("# Mobile edit");

    // Bottom bar actions with icons.
    expect(
      screen.getByTestId("customize-button").querySelector("svg"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("download-button").querySelector("svg"),
    ).toBeInTheDocument();

    expect(screen.getByTestId("download-button")).toHaveClass("select-none");
    expect(screen.getByTestId("edit-tab")).toHaveClass("select-none");

    // Opening Customize switches the mobile pane to Preview (so changes are visible),
    // and the sheet has no X close button — Done is in the header.
    fireEvent.click(screen.getByTestId("customize-button"));
    const dialog = await screen.findByRole("dialog");

    expect(screen.getByTestId("preview-tab")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    expect(screen.getByTestId("preview-pane")).toBeInTheDocument();
    expect(screen.queryByTestId("markdown-editor")).not.toBeInTheDocument();

    expect(
      within(dialog).queryByRole("button", { name: "Close" }),
    ).not.toBeInTheDocument();

    const doneButton = within(dialog).getByTestId("customize-done");

    expect(doneButton).toHaveTextContent("Done");
    expect(doneButton.querySelector("svg")).toBeInTheDocument();
    expect(dialog).toHaveTextContent("Theme settings");
    expect(dialog).toHaveTextContent("Export settings");
    expect(dialog).toHaveTextContent("Colors");
    expect(dialog).not.toHaveTextContent("App settings");

    expect(
      within(dialog).getByRole("combobox", { name: "Theme" }),
    ).toBeInTheDocument();

    expect(
      within(dialog).getByRole("combobox", { name: "Font" }),
    ).toBeInTheDocument();

    expect(
      within(dialog).queryByRole("combobox", { name: "Colorscheme" }),
    ).not.toBeInTheDocument();

    const mobilePaperSwitch = within(dialog).getByRole("group", {
      name: "Paper size",
    });

    expect(mobilePaperSwitch).toBeInTheDocument();
    expect(mobilePaperSwitch).toHaveClass("w-42");

    expect(
      within(dialog).queryByRole("combobox", { name: "Paper size" }),
    ).not.toBeInTheDocument();

    expectColorControls(dialog);

    // Mobile color edit persists and affects the resume preview/PDF input.
    fireEvent.change(within(dialog).getByLabelText("Accent hex"), {
      target: { value: "#6D28D9" },
    });

    await waitFor(() => {
      const stored = JSON.parse(
        storage.getItem(STORAGE_KEYS.themeSettings) as string,
      );

      expect(stored.colors.accent).toBe("#6D28D9");
    });

    fireEvent.click(screen.getByTestId("customize-done"));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    // Remains on Preview after closing; content is preserved when returning to Edit.
    expect(screen.getByTestId("preview-tab")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByTestId("edit-tab"));

    await waitFor(() =>
      expect(getEditorView().state.doc.toString()).toContain("# Mobile edit"),
    );
  });

  it("prepares the PDF from the mobile download button and switches to preview", async () => {
    mockMatchMedia(false);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    const download = screen.getByTestId("download-button");

    expect(download).toBeEnabled();
    fireEvent.click(download);

    expect(screen.getByTestId("preview-tab")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await waitFor(() =>
      expect(screen.getByTestId("pdf-iframe")).toBeInTheDocument(),
    );

    await waitFor(() => expect(download).toBeEnabled());
  });

  it("shows Not saved when an autosave write fails", async () => {
    mockMatchMedia(false);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    expect(screen.getByText("Autosaved")).toBeInTheDocument();

    storage.failWrites = true;
    const view = getEditorView();

    act(() => {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: "# Unsaved" },
        userEvent: "input.type",
      });
    });

    await waitFor(() =>
      expect(screen.getByText("Not saved")).toBeInTheDocument(),
    );
  });

  it("closes Customize when resized to desktop and does not reopen on return", async () => {
    const media = mockResponsiveMatchMedia(false);
    const storage = new MemoryStorage();

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    await waitFor(() =>
      expect(screen.getByTestId("mobile-layout")).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByTestId("customize-button"));
    await screen.findByRole("dialog");

    act(() => media.setMatches(true));

    await waitFor(() =>
      expect(screen.getByTestId("desktop-layout")).toBeInTheDocument(),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    act(() => media.setMatches(false));

    await waitFor(() =>
      expect(screen.getByTestId("mobile-layout")).toBeInTheDocument(),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("toggles app appearance without changing resume preview or customized theme colors", async () => {
    mockMatchMedia(false);
    const storage = new MemoryStorage();

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveExportSettings({ pageSize: "Letter" }, storage);

    render(
      <Workspace storage={storage} autosaveDelayMs={5} pdfDebounceMs={5} />,
    );

    await waitFor(() =>
      expect(screen.getByTestId("appearance-toggle")).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByTestId("preview-tab"));

    await waitFor(() =>
      expect(screen.getByTestId("pdf-iframe")).toBeInTheDocument(),
    );

    const srcBefore = screen.getByTestId("pdf-iframe").getAttribute("src");
    const themeKey = storage.getItem(STORAGE_KEYS.themeSettings);
    const exportKey = storage.getItem(STORAGE_KEYS.exportSettings);
    const toggle = screen.getByTestId("appearance-toggle");

    expect(toggle).toHaveAttribute("data-appearance", "light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("data-appearance", "dark");
    expect(toggle).toHaveAttribute("aria-label", "Switch to light mode");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(themeKey);
    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(exportKey);

    expect(screen.getByTestId("pdf-iframe").getAttribute("src")).toBe(
      srcBefore,
    );

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("data-appearance", "light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
