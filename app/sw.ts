/// <reference types="@serwist/next/typings" />
import {
  cacheNames,
  CacheFirst,
  ExpirationPlugin,
  Serwist,
  type PrecacheEntry,
} from "serwist";
import { cacheUrls, CACHE_URLS_MESSAGE } from "../lib/pwa/cache-urls";

declare global {
  interface Window {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

const sw = self as unknown as ServiceWorkerGlobalScope;
const basePath = new URL(sw.registration.scope).pathname.replace(/\/$/, "");

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  precacheOptions: {
    cleanupOutdatedCaches: true,
    navigateFallback: `${basePath}/index.html`,
  },
  runtimeCaching: [
    {
      matcher: ({ url }) => url.pathname.startsWith(`${basePath}/fonts/`),
      handler: new CacheFirst(),
    },
    {
      matcher: ({ url }) =>
        url.pathname.startsWith(`${basePath}/_next/static/chunks/`),
      handler: new CacheFirst({
        cacheName: `${cacheNames.runtime}-chunks`,
        plugins: [
          new ExpirationPlugin({ maxEntries: 4, purgeOnQuotaError: true }),
        ],
      }),
    },
  ],
});

serwist.addEventListeners();

sw.addEventListener("message", (event) => {
  const data = event.data as { type?: string; urls?: string[] } | undefined;

  if (data?.type !== CACHE_URLS_MESSAGE || !Array.isArray(data.urls)) {
    return;
  }

  event.waitUntil(
    cacheUrls(
      data.urls,
      () => sw.caches.open(cacheNames.runtime),
      (url) => fetch(url, { cache: "force-cache" }),
    ),
  );
});
