import type { Adapter, BBox } from '../core/types';

/**
 * Adaptateurs déclarés mais pas encore branchés (status 'planned'). Ils ne sont jamais sélectionnés.
 * Les licences « à vérifier » doivent être lues sur la page officielle AVANT d'écrire le fetch (voir SOURCES_ET_LICENCES.md).
 */
const p = (
  id: string, name: string, coverage: BBox[], license: string, attribution: string, url: string, verified: boolean, notes: string,
): Adapter => ({
  id, name, status: 'planned', coverage, licenseVerified: verified, notes,
  info: { id, name, license, attribution, url },
});

export const plannedAdapters: Adapter[] = [
  p('nl-3dbag', 'Pays-Bas 3D BAG (LoD2)', [{ south: 50.7, west: 3.3, north: 53.6, east: 7.3 }], 'à vérifier', '© 3D BAG (TU Delft / Kadaster)', 'https://3dbag.nl', false,
    'API OGC https://api.3dbag.nl/collections/pand/items (CORS ouvert) ; bbox attendue en RD New (EPSG:28992) — reprojection à écrire.'),
  p('de-lod2', 'Allemagne LoD2 (par Land)', [{ south: 47.2, west: 5.8, north: 55.1, east: 15.1 }], 'Datenlizenz Deutschland (à vérifier par Land)', '© GeoBasis-DE / Länder', 'https://sg.geodatenzentrum.de', false,
    'CityGML par tuile et par Land ; téléchargement ZIP, probablement via proxy.'),
  p('ch-swissbuildings3d', 'Suisse swissBUILDINGS3D', [{ south: 45.8, west: 5.9, north: 47.9, east: 10.5 }], 'Usage libre, source obligatoire (à relire)', '© swisstopo', 'https://www.swisstopo.admin.ch', false,
    'swissBUILDINGS3D 3.0 beta ; swissSURFACE3D pour le LiDAR.'),
  p('pl-geoportal', 'Pologne LoD1/LoD2', [{ south: 49, west: 14.1, north: 54.9, east: 24.2 }], 'Gratuit (à relire)', '© GUGiK', 'https://www.geoportal.gov.pl', false, ''),
  p('ee-maaamet', 'Estonie LoD1/LoD2', [{ south: 57.5, west: 21.7, north: 59.7, east: 28.2 }], 'Libre (à relire)', '© Maa- ja Ruumiamet', 'https://geoportaal.maaamet.ee', false, ''),
  p('lu-data-public', 'Luxembourg 3D', [{ south: 49.4, west: 5.7, north: 50.2, east: 6.55 }], 'Open data (à relire)', '© data.public.lu', 'https://data.public.lu', false, ''),
  p('fr-ign-lidarhd', 'France IGN LiDAR HD', [{ south: 41.3, west: -5.2, north: 51.2, east: 9.7 }], 'Licence ouverte (à vérifier)', '© IGN', 'https://geoservices.ign.fr/lidarhd', false, 'LAZ via laz-perf WASM.'),
  p('overture', 'Overture Maps (bâtiments)', [], 'ODbL', '© Overture Maps Foundation', 'https://overturemaps.org', false,
    'PMTiles/Parquet ; hauteurs partielles. Couverture mondiale : à brancher après les adaptateurs nationaux.'),
];
