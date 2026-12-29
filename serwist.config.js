import fs from "node:fs";
import path from "node:path";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function normalizeUrl(value, basePath) {
  let url = value.split("?")[0];

  if (basePath && url.startsWith(`${basePath}/`)) {
    url = url.slice(basePath.length);
  }

  return url.replace(/^\/+/, "");
}

// Precache only the entry shell: the entry page, assets it references, and
// app metadata/icons. Lazy chunks (PDF generator) and fonts stay out.
export function filterEntryShell(manifest, html, basePath = "") {
  const referenced = new Set();

  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    referenced.add(normalizeUrl(match[1], basePath));
  }

  return manifest.filter((entry) => {
    const url = normalizeUrl(entry.url, basePath);

    return (
      url === "index.html" ||
      referenced.has(url) ||
      /^(manifest\.webmanifest|icons\/.+\.png)$/.test(url)
    );
  });
}

function entryShellTransform(manifest) {
  const html = fs.readFileSync(path.resolve("out/index.html"), "utf8");

  return { manifest: filterEntryShell(manifest, html, basePath) };
}

/** @type {import("@serwist/cli").BuildOptions} */
const config = {
  swSrc: "app/sw.ts",
  swDest: "out/sw.js",
  globDirectory: "out",
  globPatterns: ["**/*.{html,js,css,webmanifest,png,svg}"],
  globIgnores: ["**/sw.js"],
  dontCacheBustURLsMatching:
    /(?:^|\/)_next\/static\/chunks\/[^/]+\.(?:js|css)$/,
  modifyURLPrefix: basePath ? { "": `${basePath}/` } : undefined,
  manifestTransforms: [entryShellTransform],
};

export default config;
