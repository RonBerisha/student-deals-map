/**
 * Map tile source (Decision D-02): MapTiler with a domain-restricted key; plain OpenStreetMap
 * tiles only in local development. Without a configured provider outside development the map
 * shows a fallback and the list keeps working (NFR Reliability).
 */

export type TileConfig = {
  readonly url: string;
  readonly attribution: string;
  readonly origin: string;
};

const OSM_TILES: TileConfig = {
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  origin: "https://tile.openstreetmap.org",
};

const MAPTILER_ATTRIBUTION =
  '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

type TileEnv = {
  readonly tileUrl: string | undefined;
  readonly apiKey: string | undefined;
  readonly isDevelopment: boolean;
};

/** An XYZ template, not e.g. a TileJSON (`tiles.json`) or style URL, which Leaflet cannot use. */
function isXyzTemplate(url: string): boolean {
  return url.includes("{z}") && url.includes("{x}") && url.includes("{y}");
}

/**
 * `tileUrl` is an https XYZ template (`…/{z}/{x}/{y}.png`) and may contain `{key}`, replaced with
 * the (domain-restricted, public) API key. Anything else yields `null`, so the map shows its clear
 * fallback instead of a silently grey map.
 */
export function resolveTileConfig({ tileUrl, apiKey, isDevelopment }: TileEnv): TileConfig | null {
  if (tileUrl && tileUrl.startsWith("https://")) {
    const url = apiKey ? tileUrl.replace("{key}", encodeURIComponent(apiKey)) : tileUrl;
    if (url.includes("{key}") || !isXyzTemplate(url)) return null;
    return {
      url,
      attribution: MAPTILER_ATTRIBUTION,
      origin: new URL(url.split("{")[0] ?? url).origin,
    };
  }
  return isDevelopment ? OSM_TILES : null;
}

/** Tile config from the public environment (server components pass it to the client map). */
export function getTileConfig(): TileConfig | null {
  return resolveTileConfig({
    tileUrl: process.env.NEXT_PUBLIC_MAP_TILE_URL,
    apiKey: process.env.NEXT_PUBLIC_MAP_API_KEY,
    isDevelopment: process.env.NODE_ENV === "development",
  });
}
