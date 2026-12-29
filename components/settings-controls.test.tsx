import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { updateThemeColors } from "@/lib/state/theme-settings";
import type { ThemeSettings } from "@/lib/state/types";
import { THEMES, getDefaultColors } from "@/lib/themes/registry";
import {
  ColorTokenField,
  PaperSizeSwitch,
  ThemeSettingsControls,
} from "./settings-controls";

describe("ColorTokenField", () => {
  it("opens the native color picker once and ignores repeat clicks while already open", () => {
    const onColorChange = vi.fn(() => null);

    render(
      <ColorTokenField
        token="accent"
        value="#1F2937"
        onColorChange={onColorChange}
      />,
    );

    const picker = screen.getByLabelText("Accent color picker");

    // First click is allowed to open the native picker.
    expect(fireEvent.click(picker)).toBe(true);
    // Repeat clicks while open are prevented (do not reopen).
    expect(fireEvent.click(picker)).toBe(false);
    expect(fireEvent.click(picker)).toBe(false);

    // Blur releases the guard so the picker can be opened again later.
    fireEvent.blur(picker);
    expect(fireEvent.click(picker)).toBe(true);
  });

  it("passes valid hex edits through and shows errors for rejected values", () => {
    const onColorChange = vi
      .fn()
      .mockReturnValueOnce("Enter a valid 6-digit hex color like #2563EB.");

    render(
      <ColorTokenField
        token="accent"
        value="#1F2937"
        onColorChange={onColorChange}
      />,
    );

    const hex = screen.getByLabelText("Accent hex");

    fireEvent.change(hex, { target: { value: "oops" } });
    expect(screen.getByRole("alert")).toHaveTextContent(/valid 6-digit hex/i);
    expect(onColorChange).toHaveBeenCalledWith("accent", "oops");
  });

  it("resets the draft and error when the color changes from outside", () => {
    const onColorChange = vi.fn().mockReturnValueOnce("Contrast too low.");
    const { rerender } = render(
      <ColorTokenField
        token="accent"
        value="#1F2937"
        onColorChange={onColorChange}
      />,
    );

    const hex = screen.getByLabelText("Accent hex");

    fireEvent.change(hex, { target: { value: "#0F172A" } });
    expect(hex).toHaveValue("#0F172A");
    expect(screen.getByRole("alert")).toHaveTextContent("Contrast too low.");

    rerender(
      <ColorTokenField
        token="accent"
        value="#2563EB"
        onColorChange={onColorChange}
      />,
    );

    expect(hex).toHaveValue("#2563EB");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("ThemeSettingsControls", () => {
  it("keeps an invalid palette draft when color values stay unchanged", () => {
    const classic = THEMES.find((theme) => theme.id === "classic")!;
    const base: ThemeSettings = {
      themeId: classic.id,
      colors: getDefaultColors(classic),
      fontId: "arimo",
    };
    const renderControls = (settings: ThemeSettings) => (
      <ThemeSettingsControls
        settings={settings}
        onThemeChange={() => {}}
        onColorsChange={(colors) => updateThemeColors(settings, colors).error}
        onFontChange={() => {}}
        layout="sheet"
      />
    );

    const { rerender } = render(renderControls(base));

    fireEvent.change(screen.getByLabelText("Paper hex"), {
      target: { value: "#0F172A" },
    });

    expect(screen.getByLabelText("Paper hex")).toHaveValue("#0F172A");
    expect(screen.getByRole("alert")).toHaveTextContent(/contrast/i);

    fireEvent.blur(screen.getByLabelText("Paper hex"), {
      relatedTarget: screen.getByRole("combobox", { name: "Font" }),
    });

    expect(screen.getByLabelText("Paper hex")).toHaveValue("#0F172A");
    expect(screen.getByRole("alert")).toHaveTextContent(/contrast/i);

    rerender(renderControls({ ...base, colors: { ...base.colors } }));
    expect(screen.getByLabelText("Paper hex")).toHaveValue("#0F172A");
    expect(screen.getByRole("alert")).toHaveTextContent(/contrast/i);
  });
});

describe("PaperSizeSwitch", () => {
  it("uses the segmented switch pattern to toggle between A4 and Letter", () => {
    const onPageSizeChange = vi.fn();
    const { rerender } = render(
      <PaperSizeSwitch pageSize="A4" onPageSizeChange={onPageSizeChange} />,
    );
    const group = screen.getByRole("group", { name: "Paper size" });
    const a4 = screen.getByRole("button", { name: "A4" });
    const letter = screen.getByRole("button", { name: "Letter" });

    expect(a4).toHaveAttribute("aria-pressed", "true");
    expect(letter).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(letter);
    expect(onPageSizeChange).toHaveBeenCalledWith("Letter");

    rerender(
      <PaperSizeSwitch pageSize="Letter" onPageSizeChange={onPageSizeChange} />,
    );

    expect(screen.getByRole("button", { name: "Letter" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    expect(screen.getByRole("button", { name: "A4" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "A4" }));
    expect(onPageSizeChange).toHaveBeenLastCalledWith("A4");
    expect(group).toBeInTheDocument();
  });
});

describe("ThemeSettingsControls offline font availability", () => {
  const originalOnLine = Object.getOwnPropertyDescriptor(
    window.navigator,
    "onLine",
  );
  const originalCaches = Object.getOwnPropertyDescriptor(globalThis, "caches");

  afterEach(() => {
    vi.unstubAllGlobals();

    if (originalOnLine) {
      Object.defineProperty(navigator, "onLine", originalOnLine);
    }

    if (originalCaches) {
      Object.defineProperty(globalThis, "caches", originalCaches);
    }
  });

  function stubOfflineCaches(cachedUrls: string[]) {
    const cached = new Set(cachedUrls);

    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });

    vi.stubGlobal("caches", {
      match: vi.fn(async (url: string) =>
        cached.has(url) ? new Response("cached") : undefined,
      ),
    });
  }

  function renderControls(layout: "desktop" | "sheet") {
    const classic = THEMES.find((theme) => theme.id === "classic")!;
    const settings: ThemeSettings = {
      themeId: classic.id,
      colors: getDefaultColors(classic),
      fontId: "arimo",
    };
    const onFontChange = vi.fn();

    render(
      <ThemeSettingsControls
        settings={settings}
        onThemeChange={() => {}}
        onColorsChange={() => null}
        onFontChange={onFontChange}
        layout={layout}
      />,
    );

    return { onFontChange };
  }

  async function openFontSelect() {
    const trigger = screen.getByRole("combobox", { name: "Font" });

    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);

    return screen.findByRole("listbox");
  }

  for (const layout of ["desktop", "sheet"] as const) {
    it(`disables uncached fonts offline and blocks selection (${layout})`, async () => {
      stubOfflineCaches([
        "/fonts/Arimo-Regular.ttf",
        "/fonts/Arimo-Bold.ttf",
        "/fonts/Arimo-Italic.ttf",
        "/fonts/Carlito-Regular.ttf",
        "/fonts/Carlito-Bold.ttf",
        "/fonts/Carlito-Italic.ttf",
      ]);

      const { onFontChange } = renderControls(layout);

      await act(async () => {});
      await openFontSelect();

      const tinos = await screen.findByRole("option", { name: /Tinos/ });
      const carlito = screen.getByRole("option", { name: /Carlito/ });

      expect(tinos).toHaveAttribute("data-disabled");
      expect(tinos).toHaveTextContent("Available online");
      expect(carlito).not.toHaveAttribute("data-disabled");
      expect(document.body.innerHTML).not.toMatch(/green/i);

      fireEvent.click(tinos);
      expect(onFontChange).not.toHaveBeenCalled();

      fireEvent.click(carlito);
      expect(onFontChange).toHaveBeenCalledWith("carlito");
    });
  }

  it("re-enables fonts when back online and selects them", async () => {
    stubOfflineCaches([]);
    const { onFontChange } = renderControls("desktop");

    await act(async () => {});
    await openFontSelect();

    const carlito = await screen.findByRole("option", { name: /Carlito/ });

    expect(carlito).toHaveAttribute("data-disabled");

    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });

    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() =>
      expect(
        screen.getByRole("option", { name: /Carlito/ }),
      ).not.toHaveAttribute("data-disabled"),
    );

    fireEvent.click(screen.getByRole("option", { name: /Carlito/ }));
    expect(onFontChange).toHaveBeenCalledWith("carlito");
  });
});
