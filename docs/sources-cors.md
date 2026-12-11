# Sources et CORS

Test du 2026-12-11 avec `curl -H "Origin: http://localhost:5173"` (en-tête `Access-Control-Allow-Origin` lu) **et** chargement réel depuis Chromium (Playwright) pour les 4 premières lignes.

| Source | URL testée | CORS | Résultat navigateur |
|---|---|---|---|
| Overpass | `https://overpass-api.de/api/interpreter` (POST form) | `*` | OK (8 requêtes de la démo) |
| Nominatim | `https://nominatim.openstreetmap.org/search` | `*` | OK (curl) |
| AWS Terrain Tiles | `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` | `*` | OK |
| ICGC orthophoto WMS | `https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms` (couche `ortofoto_color_vigent`) | `*` | OK |
| Tuiles OSM raster | `https://tile.openstreetmap.org/` | `*` | OK |
| 3D BAG API | `https://api.3dbag.nl/collections/pand/items` | `*` | non testé en navigateur ; la requête `bbox` en WGS84 renvoie 0 objet : attend du RD New (EPSG:28992) |
| ICGC MNT/LiDAR, swisstopo, BKG, IGN LiDAR HD, geoportal.gov.pl, Maa-amet | — | **non testé** | à tester avant d'écrire chaque adaptateur |

Conclusion : aucun proxy nécessaire pour les sources branchées. Si un portail sans CORS apparaît (probable pour les ZIP CityGML des Länder), le plan est un Cloudflare Worker sans état (pas de stockage, pas de journal d'URL, liste blanche d'hôtes) ; non écrit à ce stade.

## Politique d'usage
- Overpass : une requête par génération, cache 24 h, intervalle ≥ 1,5 s, deuxième serveur en repli. Pas de User-Agent personnalisable depuis un navigateur : identification par Referer.
- Nominatim : une requête par clic sur « Chercher » (pas d'autocomplétion), pas de boucle.
- Tuiles OSM : usage léger d'une carte de sélection ; à remplacer par un fournisseur dédié avant une mise en production à fort trafic.

## Licences lues (ou non)
- ICGC : la réponse WMS indique `AccessConstraints: copyright` avec renvoi à `http://www.icgc.cat/condicions` ; cette page renvoie aux licences Creative Commons selon les contenus. **CC BY 4.0 attendu mais le texte exact par produit n'est pas confirmé** → à relire avant publication large. Attribution affichée dans l'interface.
- AWS Terrain Tiles : le registre AWS renvoie à `tilezen/joerd/docs/attribution.md` (attributions par source) ; attribution affichée.
- OSM : ODbL, attribution affichée.
