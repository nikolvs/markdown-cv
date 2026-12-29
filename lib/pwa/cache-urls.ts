export const CACHE_URLS_MESSAGE = "CACHE_FONT_URLS";

export interface CacheLike {
  match(request: string): Promise<unknown>;
  put(request: string, response: Response): Promise<void>;
}

/**
 * Fetches each URL that is not already cached and stores a successful
 * response in the worker's runtime cache.
 */
export async function cacheUrls(
  urls: string[],
  openCache: () => Promise<CacheLike>,
  fetchImpl: (url: string) => Promise<Response>,
): Promise<void> {
  const cache = await openCache();

  await Promise.all(
    urls.map(async (url) => {
      if (await cache.match(url)) {
        return;
      }

      const response = await fetchImpl(url);

      if (response.ok) {
        await cache.put(url, response);
      }
    }),
  );
}
