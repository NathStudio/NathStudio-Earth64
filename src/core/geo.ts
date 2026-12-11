import type { BBox, XZ } from './types';

export const M_PER_DEG_LAT = 111320;
export const MIN_SIDE_M = 150;
export const MAX_SIDE_M = 600;

export const lonScale = (lat: number) => M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);

export function bboxCenter(b: BBox) {
  return { lat: (b.south + b.north) / 2, lon: (b.west + b.east) / 2 };
}

export function bboxSizeMeters(b: BBox) {
  const c = bboxCenter(b);
  return { w: (b.east - b.west) * lonScale(c.lat), h: (b.north - b.south) * M_PER_DEG_LAT };
}

export function bboxFromCenter(lat: number, lon: number, wM: number, hM: number): BBox {
  const dLat = hM / 2 / M_PER_DEG_LAT;
  const dLon = wM / 2 / lonScale(lat);
  return { south: lat - dLat, north: lat + dLat, west: lon - dLon, east: lon + dLon };
}

/** repère local : x = est (m), z = sud (m), origine = centre de la zone */
export function toLocal(lat: number, lon: number, o: { lat: number; lon: number }): XZ {
  return [(lon - o.lon) * lonScale(o.lat), -(lat - o.lat) * M_PER_DEG_LAT];
}

export function checkAreaSize(b: BBox): { ok: boolean; message?: string; w: number; h: number } {
  const { w, h } = bboxSizeMeters(b);
  const r = (n: number) => Math.round(n);
  if (w < MIN_SIDE_M || h < MIN_SIDE_M) {
    return { ok: false, w, h, message: `Zone trop petite (${r(w)} × ${r(h)} m) : minimum ${MIN_SIDE_M} m de côté.` };
  }
  if (w > MAX_SIDE_M || h > MAX_SIDE_M) {
    return {
      ok: false, w, h,
      message: `Zone trop grande (${r(w)} × ${r(h)} m) : maximum ${MAX_SIDE_M} m de côté. Réduisez le rectangle.`,
    };
  }
  return { ok: true, w, h };
}

export function bboxContains(outer: BBox, inner: BBox): boolean {
  return inner.south >= outer.south && inner.north <= outer.north && inner.west >= outer.west && inner.east <= outer.east;
}

/** indice de tuile XYZ (Web Mercator) */
export function lonLatToTile(lon: number, lat: number, z: number) {
  const n = 2 ** z;
  const x = ((lon + 180) / 360) * n;
  const s = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
  return { x, y };
}

export function polygonArea(p: XZ[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, z1] = p[i];
    const [x2, z2] = p[(i + 1) % p.length];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
}
