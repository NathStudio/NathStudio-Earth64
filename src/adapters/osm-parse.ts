import { toLocal, polygonArea } from '../core/geo';
import type { Area, Building, FeatureSet, Road, RGB, RoofShape, Tree, XZ } from '../core/types';

interface Geom { lat: number; lon: number }
interface OsmEl {
  type: 'way' | 'node' | 'relation';
  id: number;
  tags?: Record<string, string>;
  geometry?: Geom[];
  lat?: number; lon?: number;
  members?: { type: string; role: string; geometry?: Geom[] }[];
}

const NAMED: Record<string, RGB> = {
  white: [0.93, 0.92, 0.9], grey: [0.62, 0.62, 0.62], gray: [0.62, 0.62, 0.62], red: [0.7, 0.25, 0.2],
  brown: [0.5, 0.35, 0.25], beige: [0.85, 0.78, 0.62], yellow: [0.9, 0.8, 0.45], orange: [0.85, 0.55, 0.3],
  black: [0.2, 0.2, 0.22], green: [0.4, 0.55, 0.4], blue: [0.4, 0.5, 0.7], cream: [0.93, 0.88, 0.74],
};

export function parseColor(v?: string): RGB | undefined {
  if (!v) return undefined;
  const s = v.trim().toLowerCase();
  if (NAMED[s]) return NAMED[s];
  const m = /^#([0-9a-f]{6})$/.exec(s);
  if (m) {
    const n = parseInt(m[1], 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  return undefined;
}

const WALL_PALETTE: RGB[] = [
  [0.86, 0.8, 0.68], [0.9, 0.86, 0.78], [0.8, 0.7, 0.58], [0.82, 0.78, 0.74], [0.88, 0.82, 0.62], [0.78, 0.66, 0.55],
];
export const paletteColor = (id: number): RGB => WALL_PALETTE[Math.abs(id) % WALL_PALETTE.length];

const num = (v?: string) => {
  if (!v) return undefined;
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

const ROOF_MAP: Record<string, RoofShape> = {
  flat: 'flat', gabled: 'gabled', hipped: 'hipped', pyramidal: 'pyramidal', half_hipped: 'hipped',
  gambrel: 'gabled', mansard: 'hipped', skillion: 'gabled', dome: 'pyramidal', round: 'flat',
};

/** Estime la hauteur totale : height > building:levels > défaut par type. */
export function estimateHeight(t: Record<string, string>): { height: number; levels?: number } {
  const h = num(t.height?.replace(/[^\d.,-]/g, ''));
  const levels = num(t['building:levels']);
  if (h && h > 0.5) return { height: h, levels };
  if (levels && levels > 0) return { height: levels * 3.1 + (num(t['roof:levels']) ?? 0) * 2.5 + 0.8, levels };
  const type = t.building;
  const byType: Record<string, number> = {
    house: 7, detached: 7, semidetached_house: 7, terrace: 8, residential: 12, apartments: 15, garage: 3, garages: 3,
    shed: 3, hut: 3, roof: 4, church: 16, cathedral: 30, commercial: 12, retail: 6, industrial: 8, warehouse: 8,
    office: 18, hotel: 16, school: 10, hospital: 16, civic: 12, public: 12, university: 14, train_station: 10,
  };
  return { height: byType[type] ?? 11 };
}

/** Toit : tag roof:shape sinon heuristique (petite maison => deux pentes, sinon plat). */
export function pickRoof(t: Record<string, string>, areaM2: number): RoofShape {
  const s = t['roof:shape'];
  if (s && ROOF_MAP[s]) return ROOF_MAP[s];
  const type = t.building;
  if (['house', 'detached', 'semidetached_house', 'terrace', 'farm', 'cabin', 'bungalow'].includes(type) && areaM2 < 400) return 'gabled';
  if (['church', 'chapel'].includes(type) && areaM2 < 600) return 'gabled';
  return 'flat';
}

function ring(g: Geom[] | undefined, o: { lat: number; lon: number }): XZ[] {
  if (!g || g.length < 3) return [];
  const pts = g.map((p) => toLocal(p.lat, p.lon, o));
  const a = pts[0], b = pts[pts.length - 1];
  if (a[0] === b[0] && a[1] === b[1]) pts.pop();
  return pts.length >= 3 ? pts : [];
}

/** Assemble les segments d'une relation multipolygone en anneaux fermés. */
export function assembleRings(segs: XZ[][]): XZ[][] {
  const rings: XZ[][] = [];
  const pool = segs.map((s) => s.slice()).filter((s) => s.length >= 2);
  const eq = (a: XZ, b: XZ) => Math.abs(a[0] - b[0]) < 0.02 && Math.abs(a[1] - b[1]) < 0.02;
  while (pool.length) {
    let cur = pool.pop()!;
    let grew = true;
    while (grew && !eq(cur[0], cur[cur.length - 1])) {
      grew = false;
      for (let i = 0; i < pool.length; i++) {
        const s = pool[i];
        if (eq(cur[cur.length - 1], s[0])) cur = cur.concat(s.slice(1));
        else if (eq(cur[cur.length - 1], s[s.length - 1])) cur = cur.concat(s.slice(0, -1).reverse());
        else if (eq(cur[0], s[s.length - 1])) cur = s.concat(cur.slice(1));
        else if (eq(cur[0], s[0])) cur = s.slice(1).reverse().concat(cur);
        else continue;
        pool.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (cur.length >= 4 && eq(cur[0], cur[cur.length - 1])) { cur.pop(); rings.push(cur); }
  }
  return rings;
}

const ROAD_W: Record<string, number> = {
  motorway: 14, trunk: 12, primary: 10, secondary: 8, tertiary: 7, unclassified: 6, residential: 6, living_street: 5,
  service: 4, pedestrian: 5, footway: 2, path: 1.6, cycleway: 2.5, track: 3.5, motorway_link: 7, trunk_link: 6,
  primary_link: 6, secondary_link: 5, tertiary_link: 5,
};

export function parseOverpass(json: { elements?: OsmEl[] }, origin: { lat: number; lon: number }): FeatureSet {
  const out: FeatureSet = { buildings: [], roads: [], areas: [], trees: [] };
  for (const el of json.elements ?? []) {
    const t = el.tags ?? {};
    if (el.type === 'node') {
      if (t.natural === 'tree' && el.lat != null && el.lon != null) {
        const [x, z] = toLocal(el.lat, el.lon, origin);
        out.trees.push({ x, z, height: num(t.height) ?? 8, radius: (num(t.diameter_crown) ?? 5) / 2 } satisfies Tree);
      }
      continue;
    }
    let outers: XZ[][] = [];
    let inners: XZ[][] = [];
    if (el.type === 'way') {
      const r = ring(el.geometry, origin);
      const isRoad = !!t.highway && !t.area;
      if (isRoad) {
        if (t.tunnel === 'yes' || t.highway === 'steps' || t.highway === 'proposed' || t.highway === 'construction') continue;
        const pts = (el.geometry ?? []).map((p) => toLocal(p.lat, p.lon, origin));
        if (pts.length >= 2) {
          const w = num(t.width) ?? (num(t.lanes) ? num(t.lanes)! * 3.1 : ROAD_W[t.highway] ?? 4);
          out.roads.push({ id: 'w' + el.id, points: pts, width: w, kind: t.highway } satisfies Road);
        }
        continue;
      }
      if (t.waterway && !t.natural) {
        const pts = (el.geometry ?? []).map((p) => toLocal(p.lat, p.lon, origin));
        const w = t.waterway === 'river' ? 20 : t.waterway === 'canal' ? 10 : 3;
        if (pts.length >= 2) out.roads.push({ id: 'ww' + el.id, points: pts, width: num(t.width) ?? w, kind: 'water' });
        continue;
      }
      if (r.length) outers = [r];
    } else {
      const ms = el.members ?? [];
      outers = assembleRings(ms.filter((m) => m.type === 'way' && m.role !== 'inner').map((m) => (m.geometry ?? []).map((p) => toLocal(p.lat, p.lon, origin))));
      inners = assembleRings(ms.filter((m) => m.type === 'way' && m.role === 'inner').map((m) => (m.geometry ?? []).map((p) => toLocal(p.lat, p.lon, origin))));
    }
    if (!outers.length) continue;

    if (t.building || t['building:part']) {
      if (t.building === 'no') continue;
      outers.forEach((o, i) => {
        const holes = inners.filter((h) => pointInPoly(h[0], o));
        const { height, levels } = estimateHeight(t);
        const area = Math.abs(polygonArea(o));
        const roofShape = pickRoof(t, area);
        const minH = num(t.min_height) ?? 0;
        const wall = parseColor(t['building:colour']) ?? paletteColor(el.id);
        const roof = parseColor(t['roof:colour']) ?? (roofShape === 'flat' ? ([0.5, 0.5, 0.52] as RGB) : ([0.65, 0.33, 0.25] as RGB));
        const b: Building = {
          id: `${el.type[0]}${el.id}${i ? '_' + i : ''}`, outline: o, holes: holes.length ? holes : undefined,
          height: Math.max(2.5, height - minH), levels, roofShape, roofHeight: num(t['roof:height']),
          wallColor: wall, roofColor: roof, source: 'osm',
        };
        if (minH > 0) (b as any).minHeight = minH;
        out.buildings.push(b);
      });
      continue;
    }
    const kind = classifyArea(t);
    if (kind) outers.forEach((o, i) => out.areas.push({ id: `${el.type[0]}${el.id}_${i}`, outline: o, holes: inners.filter((h) => pointInPoly(h[0], o)), kind } satisfies Area));
  }
  return out;
}

function classifyArea(t: Record<string, string>): Area['kind'] | null {
  if (t.natural === 'water' || t.landuse === 'reservoir' || t.water || t.waterway === 'riverbank') return 'water';
  if (t.natural === 'wood' || t.landuse === 'forest') return 'wood';
  if (['park', 'garden', 'pitch', 'playground', 'common'].includes(t.leisure) || ['grass', 'meadow', 'recreation_ground', 'village_green', 'cemetery', 'orchard', 'vineyard', 'farmland'].includes(t.landuse) || ['grassland', 'scrub', 'heath'].includes(t.natural)) return 'green';
  if (t.natural === 'beach' || t.natural === 'sand') return 'other';
  return null;
}

export function pointInPoly(p: XZ, poly: XZ[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > p[1] !== zj > p[1] && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
