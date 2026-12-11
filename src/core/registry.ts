import { bboxContains } from './geo';
import type { Adapter, BBox, Kind } from './types';
import { osmAdapter } from '../adapters/osm';
import { awsTerrainAdapter } from '../adapters/terrain-aws';
import { icgcAdapter } from '../adapters/icgc';
import { plannedAdapters } from '../adapters/planned';

export function covers(a: Adapter, bbox: BBox): boolean {
  if (a.coverage === 'world') return true;
  return a.coverage.some((c) => bboxContains(c, bbox));
}

export class AdapterRegistry {
  private list: Adapter[] = [];
  register(a: Adapter) { this.list.push(a); return this; }
  all() { return [...this.list]; }
  /** Adaptateurs prêts qui couvrent la zone pour ce type de donnée, du plus précis au moins précis. */
  select(kind: Kind, bbox: BBox): Adapter[] {
    return this.list
      .filter((a) => a.status === 'ready' && a[kind] && covers(a, bbox))
      .sort((x, y) => x[kind]!.precisionM - y[kind]!.precisionM);
  }
}

export const registry = new AdapterRegistry();
[icgcAdapter, osmAdapter, awsTerrainAdapter, ...plannedAdapters].forEach((a) => registry.register(a));
