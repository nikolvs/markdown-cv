import { describe, expect, it, vi } from "vitest";
import { cacheUrls, type CacheLike } from "./cache-urls";

function createCache(cached: string[] = []): CacheLike & {
  store: Map<string, Response>;
} {
  const store = new Map<string, Response>();

  return {
    store,
    match: vi.fn(async (url: string) => {
      if (cached.includes(url)) {
        return new Response("cached");
      }

      return store.get(url);
    }),
    put: vi.fn(async (url: string, response: Response) => {
      store.set(url, response);
    }),
  };
}

describe("cacheUrls", () => {
  it("fetches and stores urls that are not cached yet", async () => {
    const cache = createCache(["/fonts/Arimo-Bold.ttf"]);
    const fetchImpl = vi.fn(async () => new Response("font"));

    await cacheUrls(
      ["/fonts/Arimo-Bold.ttf", "/fonts/Arimo-Regular.ttf"],
      async () => cache,
      fetchImpl,
    );

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith("/fonts/Arimo-Regular.ttf");
    expect(cache.put).toHaveBeenCalledTimes(1);
    expect(cache.store.has("/fonts/Arimo-Regular.ttf")).toBe(true);
  });

  it("skips storing failed responses", async () => {
    const cache = createCache();
    const fetchImpl = vi.fn(
      async () => new Response("missing", { status: 404 }),
    );

    await cacheUrls(["/fonts/Missing.ttf"], async () => cache, fetchImpl);

    expect(cache.put).not.toHaveBeenCalled();
  });
});
