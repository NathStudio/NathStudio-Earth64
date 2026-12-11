import { bboxCenter, bboxSizeMeters } from '../core/geo';
import { Http } from '../core/http';
import { registry } from '../core/registry';
import type { Adapter, BBox, Building, FeatureSet, FetchContext, Kind, OrthoImage, SourceInfo, TerrainGrid } from '../core/types';
import { buildBuildings, buildRoads, buildWater, makeHeightFn, toF32, treeArray } from './geometry';
import { paintGround } from './paint';

export interface GenResult {
  bbox: BBox; sizeM: { w: number; h: number };
  terrain: { gw: number; gh: number; sizeX: number; sizeZ: number; heights: Float32Array };
  walls: ReturnType<typeof toF32>; roofs: ReturnType<typeof toF32>; roads: ReturnType<typeof toF32>; water: ReturnType<typeof toF32>;
  trees: Float32Array;
  ground: ImageBitmap;
  used: { kind: Kind | 'ground'; source: SourceInfo }[];
  warnings: string[];
  stats: { buildings: number; lod2: number; roads: number; trees: number; triangles: number; ms: Record<string, number>; requests: number; cacheHits: number };
}

type Progress = (msg: string) => void;

/** Essaie les adaptateurs du plus précis au moins précis jusqu'à obtenir un résultat. */
async function chain<T>(kind: Kind, bbox: BBox, ctx: FetchContext, warnings: string[], progress: Progress): Promise<{ value: T; adapter: Adapter } | null> {
  for (const a of registry.select(kind, bbox)) {
    try {
      progress(`${kind} : ${a.name}…`);
      const v = await (a[kind]!.fetch as (c: FetchContext) => Promise<T | null>)(ctx);
      if (v && !(Array.isArray(v) && v.length === 0 && kind === 'buildings')) return { value: v, adapter: a };
    } catch (e) {
      warnings.push(`${a.name} (${kind}) a échoué : ${(e as Error).message} — repli sur la source suivante.`);
    }
  }
  return null;
}

export async function generate(bbox: BBox, progress: Progress = () => {}, signal?: AbortSignal): Promise<GenResult> {
  const t0 = performance.now(), ms: Record<string, number> = {};
  const lap = (k: string, t: number) => (ms[k] = Math.round(performance.now() - t));
  const warnings: string[] = [], used: GenResult['used'] = [];
  const http = new Http();
  const ctx: FetchContext = { bbox, origin: bboxCenter(bbox), sizeM: bboxSizeMeters(bbox), http, signal };

  let t = performance.now();
  const [bRes, tRes, oRes] = await Promise.all([
    chain<Building[] & { features?: FeatureSet }>('buildings', bbox, ctx, warnings, progress),
    chain<TerrainGrid>('terrain', bbox, ctx, warnings, progress),
    chain<OrthoImage>('ortho', bbox, ctx, warnings, progress),
  ]);
  lap('fetch', t);
  const features: FeatureSet = bRes?.value.features ?? { buildings: bRes?.value ?? [], roads: [], areas: [], trees: [] };
  if (!bRes) warnings.push('Aucune donnée de bâtiments disponible pour cette zone.');
  // routes/eau/arbres viennent d'OSM même si les bâtiments viennent d'une source plus précise
  if (bRes && !bRes.value.features) {
    const osm = registry.all().find((a) => a.id === 'osm' && a.buildings);
    const f = await osm?.buildings!.fetch(ctx).then((v) => v?.features).catch(() => undefined);
    if (f) { features.roads = f.roads; features.areas = f.areas; features.trees = f.trees; used.push({ kind: 'buildings', source: osm!.info }); }
  }
  if (bRes) used.push({ kind: 'buildings', source: bRes.adapter.info });

  const flat: TerrainGrid = { gw: 8, gh: 8, sizeX: ctx.sizeM.w, sizeZ: ctx.sizeM.h, heights: new Float32Array(81) };
  if (!tRes) warnings.push('Relief indisponible : terrain plat.');
  const terrain = tRes?.value ?? flat;
  if (tRes) used.push({ kind: 'terrain', source: tRes.adapter.info });
  const centre = terrain.heights[Math.floor(terrain.heights.length / 2)];
  const groundFn = makeHeightFn(terrain, centre);

  t = performance.now();
  progress('Construction de la géométrie…');
  const { walls, roofs } = buildBuildings(features.buildings, groundFn);
  const roads = buildRoads(features.roads, groundFn);
  const water = buildWater(features.areas, groundFn);
  lap('geometry', t);

  t = performance.now();
  let ground: ImageBitmap;
  if (oRes) { ground = oRes.value.bitmap; used.push({ kind: 'ortho', source: oRes.adapter.info }); }
  else { ground = paintGround(features, ctx.sizeM.w, ctx.sizeM.h); }
  if (!oRes) used.push({ kind: 'ground', source: { id: 'osm-paint', name: 'Couleurs de sol OSM', license: 'ODbL 1.0', attribution: '© contributeurs OpenStreetMap, ODbL' } });
  lap('ground', t);

  const rel = new Float32Array(terrain.heights.length);
  for (let i = 0; i < rel.length; i++) rel[i] = terrain.heights[i] - centre;
  const res: GenResult = {
    bbox, sizeM: ctx.sizeM, terrain: { gw: terrain.gw, gh: terrain.gh, sizeX: terrain.sizeX, sizeZ: terrain.sizeZ, heights: rel },
    walls: toF32(walls), roofs: toF32(roofs), roads: toF32(roads), water: toF32(water), trees: treeArray(features.trees, groundFn), ground,
    used, warnings,
    stats: {
      buildings: features.buildings.length, lod2: features.buildings.filter((b) => b.lod2).length, roads: features.roads.length, trees: features.trees.length,
      triangles: (walls.position.length + roofs.position.length + roads.position.length + water.position.length) / 9,
      ms: { ...ms, total: Math.round(performance.now() - t0) }, requests: http.requests, cacheHits: http.cacheHits,
    },
  };
  return res;
}
