# Performances

Mesuré le 2026-12-11, Chromium headless (Playwright, rendu logiciel SwiftShader), zone 300 × 300 m autour de la Sagrada Família (Barcelone, centre dense), connexion domestique. Reproduire : `npx playwright test e2e/perf.spec.ts`.

| Mesure | À froid (réseau) | Avec cache IndexedDB |
|---|---|---|
| Temps total de génération | 28–40 s | **2,0 s** |
| dont réseau (Overpass + relief + ortho) | 28–40 s | 1,8 s |
| dont géométrie (563 bâtiments, 19 948 triangles) | 50–75 ms | 250 ms |
| Requêtes réseau | 8 | 0 |
| Tas JS après génération | ~26 Mo | ~26 Mo |

**Objectif « < 10 s en centre-ville » : atteint avec cache, pas à froid.** À froid, le temps est dominé par Overpass (serveur public, charge variable). Pistes : PMTiles OSM/Overture auto-hébergés, requête Overpass plus ciblée, second miroir en course (`Promise.any`).
