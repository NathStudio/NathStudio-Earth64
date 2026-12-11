import { describe, expect, it } from 'vitest';
import { assembleRings, estimateHeight, parseOverpass, pickRoof } from '../src/adapters/osm-parse';
import { decodeTerrarium, sampleTiles } from '../src/adapters/terrain-aws';
import { icgcOrthoUrl } from '../src/adapters/icgc';

const o = { lat: 41.4, lon: 2.17 };
const g = (dlat: number, dlon: number) => ({ lat: o.lat + dlat, lon: o.lon + dlon });

describe('OSM', () => {
  it('hauteur : height > levels > type', () => {
    expect(estimateHeight({ height: '18 m' }).height).toBe(18);
    expect(estimateHeight({ 'building:levels': '5' }).height).toBeCloseTo(16.3, 1);
    expect(estimateHeight({ building: 'house' }).height).toBe(7);
  });
  it('toit : tag roof:shape prioritaire, sinon maison => deux pentes', () => {
    expect(pickRoof({ 'roof:shape': 'hipped' }, 1000)).toBe('hipped');
    expect(pickRoof({ building: 'house' }, 120)).toBe('gabled');
    expect(pickRoof({ building: 'apartments' }, 120)).toBe('flat');
  });
  it('parse bâtiments, routes, arbres, eau', () => {
    const f = parseOverpass({
      elements: [
        { type: 'way', id: 1, tags: { building: 'yes', 'building:levels': '4', 'roof:shape': 'gabled' }, geometry: [g(0, 0), g(0, 0.0003), g(0.0002, 0.0003), g(0.0002, 0), g(0, 0)] },
        { type: 'way', id: 2, tags: { highway: 'residential' }, geometry: [g(0, 0), g(0.001, 0.001)] },
        { type: 'way', id: 3, tags: { highway: 'residential', tunnel: 'yes' }, geometry: [g(0, 0), g(0.001, 0.001)] },
        { type: 'node', id: 4, lat: o.lat, lon: o.lon, tags: { natural: 'tree' } },
        { type: 'way', id: 5, tags: { natural: 'water' }, geometry: [g(0, 0), g(0, 0.0003), g(0.0002, 0.0003), g(0.0002, 0), g(0, 0)] },
      ],
    } as never, o);
    expect(f.buildings).toHaveLength(1);
    expect(f.buildings[0].roofShape).toBe('gabled');
    expect(f.buildings[0].outline).toHaveLength(4);
    expect(f.roads).toHaveLength(1);
    expect(f.trees).toHaveLength(1);
    expect(f.areas[0].kind).toBe('water');
  });
  it('assemble des segments en anneau fermé', () => {
    const r = assembleRings([[[0, 0], [10, 0], [10, 10]], [[10, 10], [0, 10], [0, 0]]]);
    expect(r).toHaveLength(1);
    expect(r[0]).toHaveLength(4);
  });
});

describe('relief et ortho', () => {
  it('décodage Terrarium', () => {
    const px = new Uint8ClampedArray([128, 10, 128, 255]); // 128*256+10+0.5-32768 = 10.5
    expect(decodeTerrarium(px)[0]).toBeCloseTo(10.5, 3);
  });
  it('interpolation bilinéaire', () => {
    const t = new Float32Array(256 * 256).fill(10); t[1] = 20;
    const v = sampleTiles(new Map([['0/0', t]]), 0.5, 0);
    expect(v).toBeCloseTo(15, 3);
  });
  it('URL WMS ICGC (EPSG:4326, lon/lat)', () => {
    const u = icgcOrthoUrl({ south: 41, west: 2, north: 41.1, east: 2.1 }, 512, 512);
    expect(u).toContain('bbox=2%2C41%2C2.1%2C41.1');
    expect(u).toContain('ortofoto_color_vigent');
  });
});
