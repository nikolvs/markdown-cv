import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isGreenColor } from "@/lib/themes/colorschemes";

const manifest = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "public/manifest.webmanifest"),
    "utf8",
  ),
);

function pngSize(file: string): { width: number; height: number } {
  const bytes = fs.readFileSync(file);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);

  return { width, height };
}

describe("web app manifest", () => {
  it("declares app identity and standalone display with relative urls", () => {
    expect(manifest.name).toBe("Markdown CV");
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe(".");
    expect(manifest.scope).toBe(".");
  });

  it("declares light/dark-safe colors without green", () => {
    for (const color of [manifest.background_color, manifest.theme_color]) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(isGreenColor(color)).toBe(false);
    }
  });

  it("lists 192, 512, and maskable icons as relative existing PNGs", () => {
    const icons = manifest.icons as Array<{
      src: string;
      sizes: string;
      type: string;
      purpose?: string;
    }>;

    const byKey = new Map(
      icons.map((icon) => [`${icon.sizes}:${icon.purpose ?? "any"}`, icon]),
    );

    const expected = [
      ["192x192:any", 192],
      ["512x512:any", 512],
      ["512x512:maskable", 512],
    ] as const;

    for (const [key, size] of expected) {
      const icon = byKey.get(key);

      expect(icon, `missing icon ${key}`).toBeDefined();
      expect(icon!.type).toBe("image/png");
      expect(icon!.src).not.toMatch(/^(\/|https?:)/);

      const file = path.join(process.cwd(), "public", icon!.src);

      expect(fs.existsSync(file)).toBe(true);
      expect(pngSize(file)).toEqual({ width: size, height: size });
    }
  });

  it("declares a 180x180 apple-touch-icon", () => {
    const file = path.join(
      process.cwd(),
      "public/icons/apple-touch-icon-180.png",
    );

    expect(fs.existsSync(file)).toBe(true);
    expect(pngSize(file)).toEqual({ width: 180, height: 180 });
  });
});
