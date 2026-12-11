import type { Adapter, FetchContext, OrthoImage } from '../core/types';

const WMS = 'https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms';

export function icgcOrthoUrl(b: { south: number; west: number; north: number; east: number }, w: number, h: number): string {
  const p = new URLSearchParams({
    service: 'WMS', version: '1.1.1', request: 'GetMap', layers: 'ortofoto_color_vigent', styles: '',
    srs: 'EPSG:4326', bbox: `${b.west},${b.south},${b.east},${b.north}`, width: String(w), height: String(h), format: 'image/jpeg',
  });
  return `${WMS}?${p}`;
}

export async function fetchIcgcOrtho(ctx: FetchContext): Promise<OrthoImage | null> {
  const long = 2048;
  const k = ctx.sizeM.w / ctx.sizeM.h;
  const width = k >= 1 ? long : Math.round(long * k), height = k >= 1 ? Math.round(long / k) : long;
  const { data, type } = await ctx.http.bytes(icgcOrthoUrl(ctx.bbox, width, height), { ttlMs: 30 * 24 * 3600 * 1000, signal: ctx.signal });
  if (!type.includes('image')) return null; // ex. ServiceException XML
  const bitmap = await createImageBitmap(new Blob([data], { type: 'image/jpeg' }));
  return { bitmap, width, height };
}

export const icgcAdapter: Adapter = {
  id: 'icgc-cat',
  name: 'ICGC Catalogne (orthophoto)',
  status: 'ready',
  coverage: [{ south: 40.52, west: 0.16, north: 42.86, east: 3.33 }],
  licenseVerified: false,
  info: {
    id: 'icgc-cat', name: 'ICGC', license: 'CC BY 4.0',
    attribution: 'Orthophoto © Institut Cartogràfic i Geològic de Catalunya (ICGC), CC BY 4.0', url: 'https://www.icgc.cat',
  },
  ortho: { precisionM: 0.25, fetch: fetchIcgcOrtho },
  notes: 'Orthophoto via WMS (CORS ouvert). LiDAR / MNT / MNS / 3DCarrers : à brancher (voir docs/PLAN.md).',
};
