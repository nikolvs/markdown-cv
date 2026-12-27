import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
