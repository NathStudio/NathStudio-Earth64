import type { Adapter, FeatureSet, FetchContext, Building } from '../core/types';
import { parseOverpass } from './osm-parse';

const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

export function overpassQuery(b: { south: number; west: number; north: number; east: number }): string {
  const bb = `${b.south.toFixed(6)},${b.west.toFixed(6)},${b.north.toFixed(6)},${b.east.toFixed(6)}`;
  return `[out:json][timeout:25];(
way["building"](${bb});relation["building"](${bb});way["building:part"](${bb});
way["highway"](${bb});
way["waterway"~"^(river|canal|stream)$"](${bb});
way["natural"~"^(water|wood|grassland|scrub|beach)$"](${bb});relation["natural"="water"](${bb});
way["landuse"~"^(forest|grass|meadow|recreation_ground|reservoir|cemetery)$"](${bb});
way["leisure"~"^(park|garden|pitch|playground)$"](${bb});relation["leisure"="park"](${bb});
node["natural"="tree"](${bb});
);out geom;`;
}

export async function fetchOsm(ctx: FetchContext): Promise<FeatureSet> {
  const body = 'data=' + encodeURIComponent(overpassQuery(ctx.bbox));
  let lastErr: unknown;
  for (const ep of ENDPOINTS) {
    try {
      const json = await ctx.http.json<{ elements?: never[] }>(ep, {
        method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        ttlMs: 24 * 3600 * 1000, minIntervalMs: 1500, signal: ctx.signal,
      });
      return parseOverpass(json, ctx.origin);
    } catch (e) { lastErr = e; }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Overpass indisponible');
}

export const osmAdapter: Adapter = {
  id: 'osm',
  name: 'OpenStreetMap (Overpass)',
  status: 'ready',
  coverage: 'world',
  licenseVerified: true,
  info: {
    id: 'osm', name: 'OpenStreetMap', license: 'ODbL 1.0',
    attribution: '© contributeurs OpenStreetMap, ODbL', url: 'https://www.openstreetmap.org/copyright',
  },
  buildings: {
    precisionM: 3,
    fetch: async (ctx) => {
      const f = await fetchOsm(ctx);
      const arr = f.buildings as Building[] & { features?: FeatureSet };
      arr.features = f;
      return arr;
    },
  },
  notes: 'Hauteurs : height > building:levels > défaut par type. Toits : roof:shape sinon heuristique.',
};
