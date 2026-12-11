# Prompt à coller dans Claude Code

Copie tout ce qui suit la ligne `---` dans Claude Code, lancé depuis le dossier `Earth64 NathStudio`.

---

Tu es mon ingénieur principal. Construis un moteur web qui génère des bâtiments et des maisons 3D réalistes à partir d'une zone dessinée sur une carte, avec tous les calculs dans le navigateur, comme le projet open source Earth 64 (https://github.com/supermochi64/earth64, code sous licence MIT). Le but est d'être beaucoup plus précis que lui en Europe, puis de s'étendre au monde avec des données moins précises.

## Contexte
- Je m'appelle Nathael. Le projet s'appelle NathStudio Earth64 (nom de travail). Il s'intégrera plus tard à mon propre système de carte.
- Earth 64 utilise OpenStreetMap (OpenFreeMap + Overpass), Overture Maps, ESA WorldCover, AWS Terrain Tiles, Nominatim et une imagerie satellite Google/Esri. L'imagerie Google est sous droits réservés : **ne l'utilise jamais**.
- Lis d'abord le dépôt Earth 64 (clone-le dans un dossier `reference/`, hors de notre code) pour comprendre son pipeline : sélection de zone, chargement des données, génération de la géométrie, export. Reprends ses idées, pas son code sans mention de la licence MIT.
- Le fichier `SOURCES_ET_LICENCES.md` de ce dossier liste toutes les sources et les licences. Il fait foi.

## Objectif de la première version (MVP)
1. Une page web avec une carte (MapLibre GL JS ou Leaflet) où l'utilisateur cherche un lieu (Nominatim) et dessine un rectangle (limite 150 à 600 m de côté, avec message clair au-delà).
2. Un module de génération qui, pour ce rectangle, récupère les meilleures données ouvertes disponibles, construit une scène three.js (terrain, bâtiments avec toits, routes, eau, arbres) et l'affiche.
3. Tout se calcule dans le navigateur (Web Workers). Aucune donnée de l'utilisateur ne part vers un serveur.
4. Une zone de test : Barcelone (Catalogne), puis Amsterdam, Munich et Zurich pour valider les autres adaptateurs.

## Architecture exigée
- TypeScript, Vite, three.js, Web Workers, tests avec Vitest et Playwright.
- Un **registre d'adaptateurs de données** : chaque pays ou région est un module qui déclare sa zone (boîte englobante ou polygone), sa précision, sa licence, son texte d'attribution et ses fonctions `fetchBuildings`, `fetchTerrain`, `fetchOrtho`. Le moteur choisit l'adaptateur le plus précis qui couvre la zone, puis retombe sur le suivant.
- Ordre de priorité des bâtiments : LoD2 officiel (toits réels) > LoD1 officiel ou hauteurs LiDAR > Overture / OSM avec hauteurs (`height`, `building:levels`) > GlobalBuildingAtlas / estimation.
- Ordre de priorité du relief : MNT/MNS LiDAR national ou régional > AWS Terrain Tiles.
- Ordre de priorité des textures : orthophoto ouverte nationale ou régionale > Sentinel-2 > couleurs de sol dérivées d'OSM et WorldCover. **Jamais Google ni aucune imagerie sous droits réservés.**
- Adaptateurs à écrire dans cet ordre : (1) OSM via Overpass + Overture, (2) relief AWS Terrain Tiles, (3) Catalogne ICGC (LiDAR, MNT/MNS, orthophoto), (4) Pays-Bas 3D BAG, (5) Allemagne LoD2 (CityGML par Land), (6) Suisse swissBUILDINGS3D, (7) Pologne, Estonie, Luxembourg, France IGN LiDAR HD.
- Pour les formats : CityJSON / CityGML (parseur léger maison ou bibliothèque compatible navigateur), GeoTIFF (geotiff.js), LAZ (laz-perf WASM), GeoJSON, tuiles vectorielles.
- Génération de toits : utilise le LoD2 quand il existe. Sinon, génère des toits procéduraux à partir de l'empreinte et de la hauteur (toit plat, deux pentes, quatre pentes) selon les tags OSM `roof:shape` quand ils existent.
- Textures de façades : procédurales (couleur, fenêtres, étages selon `building:levels`), sans image sous droits.

## Problème technique à traiter d'emblée : CORS
Beaucoup de portails publics ne renvoient pas d'en-têtes CORS. Pour chaque source, teste depuis un navigateur et note le résultat dans `docs/sources-cors.md`. Pour celles qui échouent, propose un petit proxy de cache sans état (Cloudflare Worker ou équivalent) qui ne stocke aucune donnée utilisateur. En parallèle, évalue un prétraitement hors ligne en PMTiles hébergés par nous (uniquement pour les sources dont la licence autorise la redistribution).

## Contraintes juridiques (obligatoires)
- Chaque adaptateur déclare sa licence et son attribution. L'interface affiche en permanence les attributions des sources réellement utilisées (OSM : « © contributeurs OpenStreetMap, ODbL » ; ICGC : CC BY 4.0 ; etc.).
- ODbL : si on redistribue une base dérivée, elle reste sous ODbL. Un simple rendu demande la mention de la source.
- Un fichier `LICENSES-THIRD-PARTY.md` généré liste les dépendances et leur licence. Pas de dépendance sous licence incompatible avec une publication open source (MIT).
- Si on ajoute plus tard un export ROM Super Mario 64 : l'utilisateur fournit sa ROM USA, on ne la redistribue jamais, on livre un patch BPS, et on n'utilise ni le nom ni les logos de Nintendo.
- Avant d'utiliser une source marquée « à vérifier » dans `SOURCES_ET_LICENCES.md`, ouvre sa page officielle, lis la licence et mets le fichier à jour.

## Qualité et méthode
- Travaille par petites étapes. Après chaque étape : lance les tests, lance l'application, vérifie le rendu avec une capture d'écran Playwright, puis fais un commit git avec un message clair.
- Commence par un plan écrit dans `docs/PLAN.md` (étapes, risques, décisions), puis exécute-le sans me demander de validation à chaque étape. Demande-moi seulement pour un choix irréversible ou coûteux.
- Écris un `README.md` : installation, lancement, ajout d'un adaptateur pays, liste des sources et licences.
- Mesure les performances (temps de génération pour 300 m × 300 m, mémoire) et garde un tableau dans `docs/PERF.md`. Objectif : moins de 10 secondes pour une zone de 300 m en centre-ville sur un PC moyen.
- Ne fais aucune requête massive ou répétée vers les serveurs publics : mets en cache dans IndexedDB, limite le débit, identifie l'application avec un User-Agent ou un Referer clair, respecte les conditions d'usage d'Overpass, Nominatim et OpenFreeMap.

## Livrables
1. Code source dans ce dossier, avec les tests.
2. `docs/PLAN.md`, `docs/sources-cors.md`, `docs/PERF.md`, `LICENSES-THIRD-PARTY.md`.
3. Une démo locale (`npm run dev`) sur Barcelone avec au moins l'adaptateur ICGC et le repli OSM/Overture.
4. Un résumé final : ce qui marche, ce qui reste, les sources non vérifiées.

Commence maintenant : clone Earth 64 dans `reference/`, lis son code, puis écris `docs/PLAN.md`.
