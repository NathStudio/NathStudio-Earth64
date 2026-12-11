# Sources de données et licences

Dernière vérification : 2026-12-11. Les licences marquées « à vérifier » n'ont pas été lues sur la page officielle : lis-les avant toute publication.

## 1. Projet de référence : Earth 64

- Dépôt : https://github.com/supermochi64/earth64 (code sous licence MIT, d'après le README)
- Articles : https://nintendowire.com/news/2026/12/09/fanmade-browser-app-turns-any-place-on-earth-into-a-super-mario-64-level/ et https://gbatemp.net/posts/10963082/
- Données qu'il utilise :

| Donnée | Source | Licence |
| --- | --- | --- |
| Bâtiments, routes, eau, arbres | OpenStreetMap via OpenFreeMap (tuiles vectorielles) et API Overpass | ODbL |
| Empreintes de bâtiments complémentaires | Overture Maps | ODbL |
| Type de sol | ESA WorldCover 2021 (via Overture) | CC BY 4.0 |
| Relief | AWS Terrain Tiles (Mapzen, SRTM, USGS 3DEP, EU-DEM…) | Données publiques, attribution |
| Recherche de lieux | Nominatim | ODbL (données OSM) |
| Texture du sol | Imagerie satellite Google (Esri World Imagery en secours) | **Droits réservés : à ne pas reprendre** |

- Dépendances : Leaflet (BSD-2), three.js (MIT), jpeg-js (BSD-3 / Apache-2.0), harfbuzzjs (MIT), polices Noto (SIL OFL 1.1).
- Limites connues : bâtiments penchés sur les photos, pas de côtes en eau, terrain parfois chaotique.

## 2. Sources européennes de haute précision (à utiliser en priorité)

| Pays / région | Source | Contenu | Licence |
| --- | --- | --- | --- |
| Pays-Bas | 3D BAG, https://3dbag.nl | 10 M+ bâtiments LoD1 et LoD2 ; CityJSON, GPKG, OBJ | Ouvert (à vérifier) |
| Allemagne (national) | BKG, LoD2-DE : https://sg.geodatenzentrum.de/web_public/gdz/dokumentation/deu/lod2-de.pdf | Bâtiments LoD2 des 16 Länder, CityGML | Datenlizenz Deutschland (à vérifier par Land) |
| Allemagne (service) | basemap.de 3D | Bâtiments LoD2 en tuiles + relief | À vérifier |
| Bavière | https://geodaten.bayern.de | LoD2, CityGML | Open data, attribution |
| Berlin | https://gdi.berlin.de | LoD2 | Open data |
| Brandebourg | https://data.geobasis-bb.de/geobasis/daten/3d_gebaeude/lod2_gml/ | LoD2 par tuile (zip) | Datenlizenz Deutschland 2.0 |
| Basse-Saxe | https://opengeodata.lgln.niedersachsen.de | LoD1 et LoD2, CityGML | Gratuit |
| Bade-Wurtemberg | https://opengeodata.lgl-bw.de | LoD2, MNS DOM1, MNT DGM1 (1 m) | À vérifier |
| Brême | https://gdi2.geo.bremen.de/inspire/download/LoD/data/ | LoD2 CityGML | Open data |
| Suisse | swisstopo : swissBUILDINGS3D 3.0 beta et swissSURFACE3D (LiDAR), aussi sur opendata.swiss | Bâtiments avec toits, nuage de points | Usage libre, source obligatoire |
| Catalogne | ICGC : https://www.icgc.cat | LiDAR 3e couverture (≥ 8 pts/m², feuilles de 1 km), MNT/MNS, jumeau urbain 3DCarrers | CC BY 4.0 |
| Espagne | PNOA / CNIG (IGN Espagne) | LiDAR 0,5 pt/m², orthophotos | À vérifier (CC BY 4.0 attendu) |
| Pologne | https://www.geoportal.gov.pl | Bâtiments LoD1 (tout le pays) et LoD2 (10 voïvodies) | Gratuit |
| Estonie | https://geoportaal.maaamet.ee | LoD1 et LoD2 automatiques depuis LiDAR | Libre |
| Luxembourg | https://data.public.lu | Bâtiments 3D et 2D, 2023 | Open data |
| France | IGN LiDAR HD | LiDAR classifié, couverture en cours | Licence ouverte (à vérifier) |
| Croatie | Programme LiDAR national | > 15 pts/m² | À vérifier |
| Lettonie | LGIA | LiDAR 4 à 6 pts/m², tout le pays | Libre |
| Belgique | Villes (ex. Namur) | LoD2 | À vérifier |

## 3. Couverture mondiale (moins précis, mais en 3D)

| Source | Contenu | Licence |
| --- | --- | --- |
| Overture Maps buildings | 2,3 à 2,6 milliards de bâtiments, hauteurs partielles | ODbL (le thème bâtiments) |
| GlobalBuildingAtlas | Polygones + hauteurs 3×3 m + modèles LoD1 ; erreur de hauteur 1,5 à 8,9 m | À vérifier |
| GHS-OBAT (JRC) | Hauteur, usage, époque pour les bâtiments Overture | À vérifier |
| OpenStreetMap | Bâtiments, hauteurs (`height`, `building:levels`) ; Geofabrik (.pbf), Overpass | ODbL |
| Sentinel-2 | Imagerie 10 m/pixel (texture si rien d'autre) | Copernicus, libre |
| ESA WorldCover | Type de sol | CC BY 4.0 |

## 4. Annuaires pour trouver d'autres pays

- Portail européen des nuages de points : https://europeanpointclouds.tudelft.nl/map.html
- Villes avec 3D ouverte : https://3d.bk.tudelft.nl/opendata/opencities/
- Liste CityGML : https://github.com/OloOcki/awesome-citygml
- Rapport JRC sur le LiDAR en Europe (18 pays sur 32 entièrement couverts) : https://publications.jrc.ec.europa.eu/repository/handle/JRC126223

## 5. Règles juridiques

- **ODbL (OSM, Overture bâtiments)** : citer la source. Une base de données dérivée que tu redistribues doit rester sous ODbL. Un rendu produit (image, scène) demande seulement la mention de la source.
- **CC BY 4.0 (ICGC, WorldCover)** : citer la source et la licence, indiquer les modifications.
- **Google (imagerie satellite)** : les conditions de Map Tiles API interdisent le cache non autorisé, l'extraction, l'usage hors ligne et la création de contenu dérivé comme les modèles 3D ou de terrain. N'utilise pas ces images. Remplace-les par des orthophotos ouvertes (ICGC, PNOA, IGN, swisstopo) ou, à défaut, par des couleurs de sol issues d'OSM et WorldCover.
- **ROM Super Mario 64 (si ton projet génère une ROM)** : ne la redistribue jamais. L'utilisateur fournit sa ROM USA, tu distribues un patch BPS. Le projet reste un fan-made non officiel ; évite le nom et les logos de Nintendo.
- **Données personnelles** : tout le calcul reste dans le navigateur ; ne transmets rien à un serveur.
