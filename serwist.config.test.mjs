import { describe, expect, it } from "vitest";
import config, { filterEntryShell } from "./serwist.config.js";

describe("filterEntryShell", () => {
  const html = [
    '<link rel="manifest" href="/markdown-cv/manifest.webmanifest">',
    '<link rel="icon" href="/markdown-cv/icon.svg?icon.abc.svg" type="image/svg+xml">',
    '<script src="/markdown-cv/_next/static/chunks/entry.js"></script>',
    '<link rel="stylesheet" href="/markdown-cv/_next/static/chunks/site.css">',
  ].join("");
  const manifest = [
    "index.html",
    "manifest.webmanifest",
    "icon.svg",
    "icons/icon-192.png",
    "_next/static/chunks/entry.js",
    "_next/static/chunks/site.css",
    "_next/static/chunks/pdf-generator.js",
    "fonts/Arimo-Regular.ttf",
    "404.html",
  ].map((url) => ({ url: `/markdown-cv/${url}`, revision: "r" }));

  it("keeps the entry shell and drops lazy chunks, fonts, and other pages", () => {
    expect(
      filterEntryShell(manifest, html, "/markdown-cv").map((e) => e.url),
    ).toEqual([
      "/markdown-cv/index.html",
      "/markdown-cv/manifest.webmanifest",
      "/markdown-cv/icon.svg",
      "/markdown-cv/icons/icon-192.png",
      "/markdown-cv/_next/static/chunks/entry.js",
      "/markdown-cv/_next/static/chunks/site.css",
    ]);
  });

  it("marks hashed chunks as immutable so precache reuses the HTTP cache", () => {
    expect(
      config.dontCacheBustURLsMatching.test(
        "/markdown-cv/_next/static/chunks/abc-123.js",
      ),
    ).toBe(true);

    expect(
      config.dontCacheBustURLsMatching.test("/_next/static/chunks/site.css"),
    ).toBe(true);

    expect(
      config.dontCacheBustURLsMatching.test("_next/static/chunks/root.js"),
    ).toBe(true);

    expect(config.dontCacheBustURLsMatching.test("/index.html")).toBe(false);

    expect(
      config.dontCacheBustURLsMatching.test("/_next/static/chunks/abc.js.map"),
    ).toBe(false);
  });

  it("works without a base path", () => {
    const rootHtml = html.replaceAll("/markdown-cv/", "/");
    const rootManifest = manifest.map((e) => ({
      ...e,
      url: e.url.replace("/markdown-cv/", ""),
    }));

    expect(filterEntryShell(rootManifest, rootHtml).map((e) => e.url)).toEqual([
      "index.html",
      "manifest.webmanifest",
      "icon.svg",
      "icons/icon-192.png",
      "_next/static/chunks/entry.js",
      "_next/static/chunks/site.css",
    ]);
  });
});
