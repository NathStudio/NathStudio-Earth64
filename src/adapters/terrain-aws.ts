import { lonLatToTile } from '../core/geo';
import type { Adapter, FetchContext, TerrainGrid } from '../core/types';

const Z = 15;
const url = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

/** Terrarium : h = (R*256 + G + B/256) - 32768 */
export function decodeTerrarium(rgba: Uint8ClampedArray | Uint8Array): Float32Array {
  const n = rgba.length / 4;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rgba[i * 4] * 256 + rgba[i * 4 + 1] + rgba[i * 4 + 2] / 256 - 32768;
  return out;
}

/** Échantillonnage bilinéaire sur un ensemble de tuiles 256×256 décodées (clé "x/y"). */
export function sampleTiles(tiles: Map<string, Float32Array>, px: number, py: number): number {
  const get = (ix: number, iy: number) => {
    const t = tiles.get(`${Math.floor(ix / 256)}/${Math.floor(iy / 256)}`);
    return t ? t[(iy % 256) * 256 + (ix % 256)] : NaN;
  };
  const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
  const a = get(x0, y0), b = get(x0 + 1, y0), c = get(x0, y0 + 1), d = get(x0 + 1, y0 + 1);
  const v = [a, b, c, d].filter(Number.isFinite);
  if (!v.length) return 0;
  const f = (n: number, alt: number) => (Number.isFinite(n) ? n : alt);
  const m = v[0];
  return (f(a, m) * (1 - fx) + f(b, m) * fx) * (1 - fy) + (f(c, m) * (1 - fx) + f(d, m) * fx) * fy;
}

export async function fetchAwsTerrain(ctx: FetchContext): Promise<TerrainGrid> {
  const { bbox, sizeM } = ctx;
  const nw = lonLatToTile(bbox.west, bbox.north, Z), se = lonLatToTile(bbox.east, bbox.south, Z);
  const tiles = new Map<string, Float32Array>();
  const jobs: Promise<void>[] = [];
  for (let x = Math.floor(nw.x) - 0; x <= Math.floor(se.x) + 1; x++) {
    for (let y = Math.floor(nw.y); y <= Math.floor(se.y) + 1; y++) {
      jobs.push((async () => {
        const { data } = await ctx.http.bytes(url(Z, x, y), { ttlMs: 30 * 24 * 3600 * 1000, minIntervalMs: 50, signal: ctx.signal });
        const bmp = await createImageBitmap(new Blob([data], { type: 'image/png' }));
        const cv = new OffscreenCanvas(256, 256);
        const g = cv.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(bmp, 0, 0);
        tiles.set(`${x}/${y}`, decodeTerrarium(g.getImageData(0, 0, 256, 256).data));
      })());
    }
  }
  await Promise.all(jobs);
  const cell = 4; // m
  const gw = Math.max(8, Math.round(sizeM.w / cell)), gh = Math.max(8, Math.round(sizeM.h / cell));
  const heights = new Float32Array((gw + 1) * (gh + 1));
  for (let j = 0; j <= gh; j++) {
    const lat = bbox.north - ((bbox.north - bbox.south) * j) / gh;
    for (let i = 0; i <= gw; i++) {
      const lon = bbox.west + ((bbox.east - bbox.west) * i) / gw;
      const t = lonLatToTile(lon, lat, Z);
      heights[j * (gw + 1) + i] = sampleTiles(tiles, t.x * 256, t.y * 256);
    }
  }
  return { gw, gh, sizeX: sizeM.w, sizeZ: sizeM.h, heights };
}

export const awsTerrainAdapter: Adapter = {
  id: 'aws-terrain',
  name: 'AWS Terrain Tiles',
  status: 'ready',
  coverage: 'world',
  licenseVerified: false,
  info: {
    id: 'aws-terrain', name: 'AWS Terrain Tiles', license: 'Données ouvertes agrégées (Mapzen, SRTM, USGS 3DEP, EU-DEM…), attribution',
    attribution: 'Relief : AWS Terrain Tiles (Mapzen, SRTM, USGS, EU-DEM)', url: 'https://registry.opendata.aws/terrain-tiles/',
  },
  terrain: { precisionM: 10, fetch: fetchAwsTerrain },
};
