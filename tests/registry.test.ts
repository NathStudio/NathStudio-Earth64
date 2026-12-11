import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { bboxFromCenter } from '../src/core/geo';

const barcelona = bboxFromCenter(41.4036, 2.1744, 300, 300);
const munich = bboxFromCenter(48.137, 11.575, 300, 300);

describe('registre d\'adaptateurs', () => {
  it('Barcelone : ICGC en premier pour l\'orthophoto, repli OSM pour les bâtiments', () => {
    expect(registry.select('ortho', barcelona).map((a) => a.id)).toEqual(['icgc-cat']);
    expect(registry.select('buildings', barcelona).map((a) => a.id)).toEqual(['osm']);
    expect(registry.select('terrain', barcelona).map((a) => a.id)).toEqual(['aws-terrain']);
  });
  it('Munich : pas d\'orthophoto ouverte branchée (sol dérivé d\'OSM)', () => {
    expect(registry.select('ortho', munich)).toEqual([]);
  });
  it('les adaptateurs « planned » ne sont jamais sélectionnés', () => {
    const ids = registry.select('buildings', munich).map((a) => a.id);
    expect(ids).not.toContain('de-lod2');
  });
  it('chaque adaptateur déclare licence et attribution', () => {
    for (const a of registry.all()) {
      expect(a.info.license.length).toBeGreaterThan(0);
      expect(a.info.attribution.length).toBeGreaterThan(0);
    }
  });
  it('aucune source Google / imagerie à droits réservés', () => {
    expect(JSON.stringify(registry.all().map((a) => a.info)).toLowerCase()).not.toMatch(/google/);
  });
});
