# NathStudio Earth64

Moteur web qui génère des bâtiments et maisons 3D à partir d'un rectangle dessiné sur une carte. **Tout est calculé dans le navigateur** (Web Worker) : aucune donnée utilisateur n'est envoyée à un serveur NathStudio. Inspiré des idées d'[Earth 64](https://github.com/supermochi64/earth64) (MIT), sans reprise de son code ni de son imagerie.

**Version en ligne : https://nathstudio.github.io/NathStudio-Earth64/**

![Barcelone](docs/screenshot-barcelona.png)

## Lancer
```powershell
npm install
npm run dev        # http://localhost:5173 — bouton « Démo Barcelone »
npm test           # Vitest
npx playwright install chromium && npm run e2e   # capture dans docs/
npm run build
npm run licenses   # régénère LICENSES-THIRD-PARTY.md
```

## Utilisation
Cherchez un lieu (Nominatim), cliquez « Dessiner la zone » et glissez un rectangle de **150 à 600 m** de côté (message clair au-delà), puis « Générer ». Les attributions des sources réellement utilisées s'affichent en bas.

## État (MVP)
| Donnée | Source branchée | Repli |
|---|---|---|
| Bâtiments | OSM via Overpass (hauteurs `height`/`building:levels`, toits `roof:shape`, sinon heuristique) | — |
| Relief | AWS Terrain Tiles | terrain plat |
| Texture du sol | Catalogne : orthophoto ICGC (WMS) | couleurs de sol dérivées d'OSM |
| Façades | procédurales (aucune image) | |

Déclarés mais **pas encore branchés** (`status: 'planned'`, jamais sélectionnés) : 3D BAG (NL), LoD2 Allemagne, swissBUILDINGS3D, Pologne, Estonie, Luxembourg, IGN LiDAR HD, Overture. Voir `docs/PLAN.md`. Le support LoD2 est prêt côté géométrie (`Building.lod2`) mais aucun adaptateur n'en fournit encore.

## Ajouter un adaptateur pays
1. Créer `src/adapters/mon-pays.ts` exportant un `Adapter` (`src/core/types.ts`) : `id`, `coverage` (liste de `BBox` ou `'world'`), `info` (licence + attribution), et une ou plusieurs capacités `buildings` / `terrain` / `ortho` avec `precisionM` et `fetch(ctx)`.
2. Utiliser `ctx.http` (cache IndexedDB + débit limité) et non `fetch` directement.
3. Convertir en repère local avec `toLocal` ; pour du LoD2, remplir `Building.lod2` (triangles x,y,z en mètres).
4. L'enregistrer dans `src/core/registry.ts` ; le moteur choisit le plus précis qui couvre la zone, puis retombe sur le suivant.
5. Lire la licence sur la page officielle, mettre à jour `SOURCES_ET_LICENCES.md`, ajouter un test dans `tests/`.

## Sources et licences
- © contributeurs OpenStreetMap, ODbL ; ICGC (CC BY 4.0 attendu, à confirmer, voir `docs/sources-cors.md`) ; AWS Terrain Tiles (Mapzen, SRTM, USGS 3DEP, EU-DEM). Détail : `SOURCES_ET_LICENCES.md`.
- **Jamais** d'imagerie Google ni sous droits réservés.
- Un éventuel export ROM Super Mario 64 : ROM fournie par l'utilisateur, patch BPS uniquement, pas de nom ni logo Nintendo.
- Dépendances : `LICENSES-THIRD-PARTY.md`. Code : MIT.

## Docs
`docs/PLAN.md` · `docs/sources-cors.md` · `docs/PERF.md`
