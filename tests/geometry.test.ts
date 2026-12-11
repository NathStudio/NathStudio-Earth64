import { describe, expect, it } from 'vitest';
import { buildBuildings } from '../src/engine/geometry';
import type { Building } from '../src/core/types';

const sq = (w: number, d: number): [number, number][] => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
const mk = (roofShape: Building['roofShape'], outline = sq(20, 10), height = 12): Building => ({ id: 't', outline, height, roofShape, source: 'test' });
const ground = () => 0;

function normals(b: { position: number[]; normal: number[] }) {
  const out: number[][] = [];
  for (let i = 0; i < b.normal.length; i += 9) out.push([b.normal[i], b.normal[i + 1], b.normal[i + 2]]);
  return out;
}

describe('géométrie des bâtiments', () => {
  it('les murs regardent vers l\'extérieur (même pour un contour horaire)', () => {
    for (const outline of [sq(20, 10), sq(20, 10).reverse()]) {
      const { walls } = buildBuildings([mk('flat', outline)], ground);
      for (let i = 0; i < walls.position.length; i += 9) {
        const cx = (walls.position[i] + walls.position[i + 3] + walls.position[i + 6]) / 3;
        const cz = (walls.position[i + 2] + walls.position[i + 5] + walls.position[i + 8]) / 3;
        const nx = walls.normal[i], nz = walls.normal[i + 2];
        expect(nx * cx + nz * cz).toBeGreaterThan(0);
      }
    }
  });
  it('toit plat : 2 triangles vers le haut à la hauteur du bâtiment', () => {
    const { roofs } = buildBuildings([mk('flat')], ground);
    expect(roofs.position.length / 9).toBe(2);
    expect(normals(roofs).every((n) => n[1] > 0.99)).toBe(true);
    expect(roofs.position[1]).toBeCloseTo(12, 5);
  });
  it('toit deux pentes : faîtage plus haut que l\'égout, normales vers le haut', () => {
    const { roofs, walls } = buildBuildings([mk('gabled')], ground);
    const ys = roofs.position.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(12, 5);
    expect(Math.min(...ys)).toBeLessThan(12 - 1);
    expect(normals(roofs).every((n) => n[1] > 0.2)).toBe(true);
    expect(walls.position.length).toBeGreaterThan(0);
  });
  it('toit quatre pentes et pyramidal : triangulation valide', () => {
    for (const s of ['hipped', 'pyramidal'] as const) {
      const { roofs } = buildBuildings([mk(s)], ground);
      expect(roofs.position.length / 9).toBeGreaterThanOrEqual(4);
      expect(normals(roofs).every((n) => n[1] > 0.1)).toBe(true);
    }
  });
  it('LoD2 prioritaire sur le toit procédural', () => {
    const lod2 = new Float32Array([0, 0, 0, 10, 0, 0, 10, 5, 0, 0, 0, 0, 10, 5, 0, 0, 5, 0]);
    const { walls, roofs } = buildBuildings([{ ...mk('gabled'), lod2 }], ground);
    expect(walls.position.length / 9).toBe(2);
    expect(roofs.position.length).toBe(0);
  });
});
