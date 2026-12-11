import { describe, expect, it } from 'vitest';
import { bboxFromCenter, bboxSizeMeters, checkAreaSize, toLocal, lonLatToTile } from '../src/core/geo';

describe('geo', () => {
  it('bboxFromCenter round-trip', () => {
    const b = bboxFromCenter(41.4, 2.17, 300, 400);
    const s = bboxSizeMeters(b);
    expect(s.w).toBeCloseTo(300, 0);
    expect(s.h).toBeCloseTo(400, 0);
  });
  it('limites 150–600 m avec message clair', () => {
    expect(checkAreaSize(bboxFromCenter(41.4, 2.17, 300, 300)).ok).toBe(true);
    const big = checkAreaSize(bboxFromCenter(41.4, 2.17, 700, 300));
    expect(big.ok).toBe(false);
    expect(big.message).toMatch(/trop grande/);
    expect(checkAreaSize(bboxFromCenter(41.4, 2.17, 100, 300)).message).toMatch(/trop petite/);
  });
  it('toLocal : est positif en x, sud positif en z', () => {
    const o = { lat: 41.4, lon: 2.17 };
    const [x, z] = toLocal(41.399, 2.171, o);
    expect(x).toBeGreaterThan(0);
    expect(z).toBeGreaterThan(0);
  });
  it('tuile Web Mercator connue', () => {
    const t = lonLatToTile(0, 0, 1);
    expect(t.x).toBeCloseTo(1); expect(t.y).toBeCloseTo(1);
  });
});
