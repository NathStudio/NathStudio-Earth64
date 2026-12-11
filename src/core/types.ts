export interface BBox { south: number; west: number; north: number; east: number }
export type XZ = [number, number];
export type RGB = [number, number, number];

export type RoofShape = 'flat' | 'gabled' | 'hipped' | 'pyramidal';

export interface Building {
  id: string;
  outline: XZ[];            // mètres locaux (x = est, z = sud), sans point de fermeture
  holes?: XZ[][];
  height: number;           // hauteur totale (toit compris), m
  levels?: number;
  roofShape: RoofShape;
  roofHeight?: number;      // m, optionnel
  wallColor?: RGB;          // 0..1
  roofColor?: RGB;
  source: string;           // id de l'adaptateur
  /** LoD2 réel : triangles en mètres locaux (x,y,z, y absolu). Prioritaire sur la génération procédurale. */
  lod2?: Float32Array;
}
export interface Road { id: string; points: XZ[]; width: number; kind: string }
export interface Area { id: string; outline: XZ[]; holes?: XZ[][]; kind: 'water' | 'green' | 'wood' | 'other' }
export interface Tree { x: number; z: number; height: number; radius: number }

export interface FeatureSet {
  buildings: Building[];
  roads: Road[];
  areas: Area[];
  trees: Tree[];
}

export interface TerrainGrid {
  gw: number; gh: number;       // cellules en x / z
  sizeX: number; sizeZ: number; // mètres
  heights: Float32Array;        // (gw+1)*(gh+1), rangées du nord vers le sud, m absolus
}

export interface OrthoImage { bitmap: ImageBitmap; width: number; height: number }

export interface SourceInfo {
  id: string;
  name: string;
  license: string;
  attribution: string;
  url?: string;
}

export interface FetchContext {
  bbox: BBox;
  origin: { lat: number; lon: number };
  sizeM: { w: number; h: number };
  http: import('./http').Http;
  signal?: AbortSignal;
}

export type Kind = 'buildings' | 'terrain' | 'ortho';

export interface Capability<T> {
  /** précision indicative en mètres (plus petit = meilleur) */
  precisionM: number;
  /** rang de priorité pour les bâtiments : lod2 < lod1 < osm < estimate (plus petit = meilleur) */
  fetch: (ctx: FetchContext) => Promise<T | null>;
}

export interface Adapter {
  id: string;
  name: string;
  /** 'ready' = implémenté ; 'planned' = déclaré mais pas encore branché */
  status: 'ready' | 'planned';
  /** emprise : boîte(s) englobante(s) ou test précis */
  coverage: BBox[] | 'world';
  info: SourceInfo;
  /** licence lue et confirmée sur la page officielle ? */
  licenseVerified: boolean;
  buildings?: Capability<Building[] & { features?: FeatureSet }>;
  terrain?: Capability<TerrainGrid>;
  ortho?: Capability<OrthoImage>;
  notes?: string;
}
