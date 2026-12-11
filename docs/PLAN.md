# Plan — NathStudio Earth64

Dernière mise à jour : 2026-12-11.

## Lecture d'Earth 64 (référence, `reference/earth64`, MIT)
Pipeline : Leaflet + rectangle → `web/js/geo` (zone → SCENE : imagerie, relief, bâtiments/routes/eau/arbres OSM) →
`web/js/n64` (SCENE → niveau N64) → patch BPS + ROM fournie par l'utilisateur. Repère local métrique (x est, z sud, y haut),
scène sérialisable, tout en modules ES sans DOM côté géo, imagerie/décodage injectés.
Nous reprenons **les idées** (repère local, scène = données pures, séparation fetch/géométrie, tout dans le navigateur),
pas le code. Nous ne reprenons ni l'imagerie Google ni la partie N64/ROM.

## Architecture retenue
```
UI (Leaflet, Nominatim) ─► Worker ─► pipeline.generate(bbox)
                                      ├─ registre d'adaptateurs : select(kind, bbox) → du plus précis au moins précis, repli en chaîne
                                      ├─ buildings / terrain / ortho (adaptateurs)
                                      ├─ geometry.ts : murs, toits (LoD2 | plat | 2 pentes | 4 pentes | pyramidal), routes, eau, arbres
                                      └─ paint.ts : sol dérivé d'OSM si aucune orthophoto ouverte
Thread principal : three.js (terrain + orthophoto, façades procédurales, attributions réellement utilisées)
```
Cache IndexedDB + limitation de débit par hôte (`core/http.ts`).

## Étapes
| # | Étape | État |
|---|---|---|
| 1 | Clone + lecture d'Earth 64, plan | fait |
| 2 | Scaffold Vite/TS/three/Vitest/Playwright | fait |
| 3 | Adaptateur OSM (Overpass) : bâtiments, routes, eau, sols, arbres | fait |
| 4 | Relief AWS Terrain Tiles (Terrarium z15) | fait |
| 5 | ICGC Catalogne : orthophoto WMS | fait ; **LiDAR / MNT / MNS / 3DCarrers : à faire** |
| 6 | Scène three.js, toits procéduraux, façades procédurales, attributions | fait |
| 7 | Tests unitaires + e2e + capture | fait |
| 8 | Overture (PMTiles) | à faire |
| 9 | 3D BAG (CityJSON, reprojection RD New) | à faire — API CORS ouvert, bbox en EPSG:28992 |
| 10 | Allemagne LoD2 (CityGML/Land, ZIP → proxy ?), swissBUILDINGS3D | à faire |
| 11 | PL / EE / LU / FR LiDAR HD (laz-perf WASM) | à faire |
| 12 | Proxy CORS sans état + évaluation PMTiles | à faire (aucun besoin pour les sources actuelles, cf. `sources-cors.md`) |

## Décisions
- **Leaflet** (BSD-2) plutôt que MapLibre : plus léger pour dessiner un rectangle ; fond OSM raster avec attribution.
- **Triangulation** : `ShapeUtils` de three.js (trous gérés). Toit deux pentes : triangles coupés au faîtage ; quatre pentes : éventail vers un faîtage.
- **Hauteurs OSM** : `height` > `building:levels` > défaut par type. Toit : `roof:shape` sinon maison < 400 m² → deux pentes, sinon plat.
- **Aucune imagerie à droits réservés** : l'ortho vient d'ICGC ; hors zone couverte, le sol est peint depuis OSM.
- Adaptateurs `planned` déclarés mais jamais sélectionnés tant que leur licence n'est pas lue sur la page officielle.

## Risques
- Overpass lent à froid (25–40 s mesurés) : cache IndexedDB, et à terme PMTiles OSM/Overture auto-hébergés (ODbL).
- Licences « à vérifier » : voir `SOURCES_ET_LICENCES.md` et `docs/sources-cors.md`.
- LAZ volumineux (LiDAR) : traitement par fenêtre en Worker, à mesurer.
- Pas d'en-tête User-Agent possible dans un navigateur : identification par Referer/Origin ; prévoir un contact dans le site hébergé.
