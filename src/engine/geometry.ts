import { ShapeUtils, Vector2 } from 'three';
import { polygonArea } from '../core/geo';
import type { Area, Building, RGB, Road, RoofShape, TerrainGrid, Tree, XZ } from '../core/types';

export interface Buf { position: number[]; normal: number[]; color: number[]; uv?: number[] }
export const newBuf = (uv = false): Buf => ({ position: [], normal: [], color: [], ...(uv ? { uv: [] } : {}) });

export interface HeightFn { (x: number, z: number): number }

export function makeHeightFn(t: TerrainGrid, base = 0): HeightFn {
  const { gw, gh, sizeX, sizeZ, heights } = t;
  return (x, z) => {
    const fx = Math.min(gw - 1e-6, Math.max(0, (x + sizeX / 2) / sizeX * gw));
    const fz = Math.min(gh - 1e-6, Math.max(0, (z + sizeZ / 2) / sizeZ * gh));
    const i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, W = gw + 1;
    const h = (jj: number, ii: number) => heights[jj * W + ii];
    return (h(j, i) * (1 - a) + h(j, i + 1) * a) * (1 - b) + (h(j + 1, i) * (1 - a) + h(j + 1, i + 1) * a) * b - base;
  };
}

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

function tri(buf: Buf, a: V3, b: V3, c: V3, col: RGB, forceUp = false, uvs?: number[]) {
  let n = norm(cross(sub(b, a), sub(c, a)));
  if (forceUp && n[1] < 0) { [b, c] = [c, b]; n = [-n[0], -n[1], -n[2]]; if (uvs) uvs = [uvs[0], uvs[1], uvs[4], uvs[5], uvs[2], uvs[3]]; }
  for (const p of [a, b, c]) { buf.position.push(...p); buf.normal.push(...n); buf.color.push(...col); }
  if (uvs && buf.uv) buf.uv.push(...uvs);
}

export const ccw = (p: XZ[]): XZ[] => (polygonArea(p) < 0 ? p.slice().reverse() : p);
export const cw = (p: XZ[]): XZ[] => (polygonArea(p) > 0 ? p.slice().reverse() : p);

/** triangulation d'un polygone avec trous => liste de triangles 2D */
export function triangulate(outline: XZ[], holes: XZ[][] = []): XZ[][] {
  const all: XZ[] = [...outline, ...holes.flat()];
  const idx = ShapeUtils.triangulateShape(outline.map((p) => new Vector2(p[0], p[1])), holes.map((h) => h.map((p) => new Vector2(p[0], p[1]))));
  return idx.map((t) => t.map((i) => all[i]));
}

/** repère de toit : axe u = plus long côté ; v perpendiculaire ; centre et demi-étendues */
export function roofFrame(outline: XZ[]) {
  let best = 0, ux = 1, uz = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > best) { best = l; ux = (b[0] - a[0]) / l; uz = (b[1] - a[1]) / l; }
  }
  const vx = -uz, vz = ux;
  let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
  for (const [x, z] of outline) {
    const pu = x * ux + z * uz, pv = x * vx + z * vz;
    umin = Math.min(umin, pu); umax = Math.max(umax, pu); vmin = Math.min(vmin, pv); vmax = Math.max(vmax, pv);
  }
  return { ux, uz, vx, vz, cu: (umin + umax) / 2, cv: (vmin + vmax) / 2, hu: (umax - umin) / 2, hv: (vmax - vmin) / 2 };
}
type Frame = ReturnType<typeof roofFrame>;

function clipPoly(poly: XZ[], f: (p: XZ) => number, keepPos: boolean): XZ[] {
  const s = keepPos ? 1 : -1, out: XZ[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a) * s, fb = f(b) * s;
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

export function roofRise(shape: RoofShape, b: Building, f: Frame): number {
  if (shape === 'flat') return 0;
  const hw = shape === 'gabled' ? f.hv : Math.min(f.hu, f.hv);
  const max = Math.min(b.height * 0.5, 7);
  return Math.max(0.5, Math.min(b.roofHeight ?? hw * 0.65, max));
}

export interface BuildingsOut { walls: Buf; roofs: Buf }

export function buildBuildings(list: Building[], ground: HeightFn): BuildingsOut {
  const walls = newBuf(true), roofs = newBuf();
  const WALL_TILE = 3;
  for (const b of list) {
    if (b.lod2) { pushLod2(b, walls, roofs); continue; }
    const outline = ccw(b.outline), holes = (b.holes ?? []).map(cw);
    const base = Math.min(...[...outline, ...holes.flat()].map(([x, z]) => ground(x, z)));
    const minH = (b as Building & { minHeight?: number }).minHeight ?? 0;
    const f = roofFrame(outline);
    let shape = b.roofShape;
    if (shape === 'gabled' && f.hv < 1.5) shape = 'flat';
    const rise = roofRise(shape, b, f);
    const eave = base + minH + Math.max(2.4, b.height - rise);
    const col = b.wallColor ?? [0.85, 0.8, 0.7], rcol = b.roofColor ?? [0.5, 0.5, 0.5];
    const bottom = base + minH - (minH > 0 ? 0 : 0.6);
    const gabH = (x: number, z: number) => (shape === 'gabled' ? rise * Math.max(0, 1 - Math.abs(x * f.vx + z * f.vz - f.cv) / f.hv) : 0);

    for (const ring of [outline, ...holes]) {
      let u = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        const pts: XZ[] = [a];
        if (shape === 'gabled') {
          const va = a[0] * f.vx + a[1] * f.vz - f.cv, vb = c[0] * f.vx + c[1] * f.vz - f.cv;
          if (va * vb < 0) { const t = va / (va - vb); pts.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); }
        }
        pts.push(c);
        for (let k = 0; k + 1 < pts.length; k++) {
          const p = pts[k], q = pts[k + 1];
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const tp = eave + gabH(p[0], p[1]), tq = eave + gabH(q[0], q[1]);
          const u0 = u / WALL_TILE, u1 = (u + len) / WALL_TILE;
          const v0 = (bottom - base) / WALL_TILE, vp = (tp - base) / WALL_TILE, vq = (tq - base) / WALL_TILE;
          const A: V3 = [p[0], bottom, p[1]], B: V3 = [q[0], bottom, q[1]], Bt: V3 = [q[0], tq, q[1]], At: V3 = [p[0], tp, p[1]];
          tri(walls, A, Bt, B, col, false, [u0, v0, u1, vq, u1, v0]);
          tri(walls, A, At, Bt, col, false, [u0, v0, u0, vp, u1, vq]);
          u += len;
        }
      }
    }

    const cap = (x: number, z: number, h = 0): V3 => [x, eave + h, z];
    if (shape === 'flat' || shape === 'gabled') {
      for (const t of triangulate(outline, holes)) {
        const pieces = shape === 'gabled'
          ? [clipPoly(t, (p) => p[0] * f.vx + p[1] * f.vz - f.cv, true), clipPoly(t, (p) => p[0] * f.vx + p[1] * f.vz - f.cv, false)]
          : [t];
        for (const poly of pieces) {
          for (let i = 1; i + 1 < poly.length; i++) {
            const [p0, p1, p2] = [poly[0], poly[i], poly[i + 1]];
            tri(roofs, cap(p0[0], p0[1], gabH(...p0)), cap(p1[0], p1[1], gabH(...p1)), cap(p2[0], p2[1], gabH(...p2)), rcol, true);
          }
        }
      }
    } else {
      // pyramidal / hipped : éventail depuis une arête faîtière (segment, ou point pour pyramidal)
      const ridgeHalf = shape === 'hipped' ? Math.max(0, f.hu - f.hv) : 0;
      const ridgePt = (pu: number): V3 => {
        const cu = Math.max(f.cu - ridgeHalf, Math.min(f.cu + ridgeHalf, pu));
        return [cu * f.ux + f.cv * f.vx, eave + rise, cu * f.uz + f.cv * f.vz];
      };
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], c = outline[(i + 1) % outline.length];
        const ra = ridgePt(a[0] * f.ux + a[1] * f.uz), rc = ridgePt(c[0] * f.ux + c[1] * f.uz);
        tri(roofs, cap(a[0], a[1]), cap(c[0], c[1]), rc, rcol, true);
        if (Math.hypot(ra[0] - rc[0], ra[2] - rc[2]) > 1e-3) tri(roofs, cap(a[0], a[1]), rc, ra, rcol, true);
      }
    }
  }
  return { walls, roofs };
}

function pushLod2(b: Building, walls: Buf, roofs: Buf) {
  const p = b.lod2!;
  for (let i = 0; i + 8 < p.length; i += 9) {
    const A: V3 = [p[i], p[i + 1], p[i + 2]], B: V3 = [p[i + 3], p[i + 4], p[i + 5]], C: V3 = [p[i + 6], p[i + 7], p[i + 8]];
    const n = norm(cross(sub(B, A), sub(C, A)));
    if (Math.abs(n[1]) < 0.35) tri(walls, A, B, C, b.wallColor ?? [0.85, 0.8, 0.7], false, [0, 0, 1, 0, 0, 1]);
    else tri(roofs, A, B, C, b.roofColor ?? [0.6, 0.35, 0.3], false);
  }
}

export function buildRoads(roads: Road[], ground: HeightFn): Buf {
  const buf = newBuf();
  const colorOf = (k: string): RGB => (k === 'water' ? [0.35, 0.5, 0.65] : ['footway', 'path', 'cycleway', 'pedestrian', 'steps'].includes(k) ? [0.72, 0.68, 0.6] : k === 'track' ? [0.6, 0.52, 0.4] : [0.27, 0.27, 0.29]);
  const prio = (k: string) => (k === 'water' ? 0 : ['footway', 'path', 'cycleway', 'pedestrian'].includes(k) ? 1 : 2);
  for (const r of roads) {
    const pts = r.points;
    if (pts.length < 2) continue;
    const hw = r.width / 2, lift = 0.06 + prio(r.kind) * 0.04;
    const left: V3[] = [], right: V3[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const [x, z] = pts[i], nx = -dz * hw, nz = dx * hw;
      left.push([x + nx, ground(x + nx, z + nz) + lift, z + nz]);
      right.push([x - nx, ground(x - nx, z - nz) + lift, z - nz]);
    }
    const c = colorOf(r.kind);
    for (let i = 0; i + 1 < pts.length; i++) {
      tri(buf, left[i], left[i + 1], right[i], c, true);
      tri(buf, right[i], left[i + 1], right[i + 1], c, true);
    }
  }
  return buf;
}

export function buildWater(areas: Area[], ground: HeightFn): Buf {
  const buf = newBuf();
  for (const a of areas.filter((x) => x.kind === 'water')) {
    const o = ccw(a.outline), h = (a.holes ?? []).map(cw);
    const level = Math.min(...o.map(([x, z]) => ground(x, z))) - 0.15;
    for (const t of triangulate(o, h)) tri(buf, [t[0][0], level, t[0][1]], [t[1][0], level, t[1][1]], [t[2][0], level, t[2][1]], [0.25, 0.45, 0.62], true);
  }
  return buf;
}

export function treeArray(trees: Tree[], ground: HeightFn): Float32Array {
  const out = new Float32Array(trees.length * 5);
  trees.forEach((t, i) => out.set([t.x, ground(t.x, t.z), t.z, t.height, t.radius], i * 5));
  return out;
}

export const toF32 = (b: Buf) => ({
  position: new Float32Array(b.position), normal: new Float32Array(b.normal), color: new Float32Array(b.color),
  ...(b.uv ? { uv: new Float32Array(b.uv) } : {}),
});
