import L from 'leaflet';
import { bboxFromCenter, checkAreaSize } from './core/geo';
import type { BBox } from './core/types';
import type { GenResult } from './engine/pipeline';
import { Viewer } from './engine/viewer';
import GenWorker from './worker/generate.worker?worker';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const map = L.map('map').setView([41.4036, 2.1744], 16);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© contributeurs OpenStreetMap, ODbL' }).addTo(map);

let rect: L.Rectangle | null = null;
let bbox: BBox | null = null;
const viewer = new Viewer($('view'));
(window as any).__viewer = viewer;

function setMsg(t: string, err = false) { const m = $('msg'); m.textContent = t; m.className = err ? 'err' : ''; }

function setBBox(b: BBox) {
  bbox = b;
  rect?.remove();
  const c = checkAreaSize(b);
  rect = L.rectangle([[b.south, b.west], [b.north, b.east]], { color: c.ok ? '#2457d6' : '#b3261e', weight: 2 }).addTo(map);
  $<HTMLButtonElement>('gen').disabled = !c.ok;
  setMsg(c.ok ? `Zone ${Math.round(c.w)} × ${Math.round(c.h)} m prête.` : c.message!, !c.ok);
}

// dessin du rectangle par glisser-déposer
let drawing = false, start: L.LatLng | null = null;
$('draw').onclick = () => { drawing = true; map.dragging.disable(); map.getContainer().style.cursor = 'crosshair'; setMsg('Glissez sur la carte pour dessiner le rectangle.'); };
map.on('mousedown', (e: L.LeafletMouseEvent) => { if (drawing) start = e.latlng; });
map.on('mousemove', (e: L.LeafletMouseEvent) => {
  if (drawing && start) setBBox({ south: Math.min(start.lat, e.latlng.lat), north: Math.max(start.lat, e.latlng.lat), west: Math.min(start.lng, e.latlng.lng), east: Math.max(start.lng, e.latlng.lng) });
});
map.on('mouseup', () => { if (drawing) { drawing = false; start = null; map.dragging.enable(); map.getContainer().style.cursor = ''; } });

// recherche Nominatim (un appel par clic, pas d'autocomplétion : usage conforme à la politique)
async function search() {
  const q = $<HTMLInputElement>('q').value.trim();
  if (!q) return;
  setMsg('Recherche…');
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q));
    const j = await r.json();
    if (!j.length) return setMsg('Lieu introuvable.', true);
    const lat = +j[0].lat, lon = +j[0].lon;
    map.setView([lat, lon], 17);
    setBBox(bboxFromCenter(lat, lon, 300, 300));
  } catch { setMsg('Recherche impossible (réseau).', true); }
}
$('go').onclick = search;
$('q').addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') search(); });

$('demo').onclick = () => {
  map.setView([41.4036, 2.1744], 17);
  setBBox(bboxFromCenter(41.4036, 2.1744, 300, 300));
  run();
};

let worker: Worker | null = null;
function run() {
  if (!bbox || !checkAreaSize(bbox).ok) return;
  worker?.terminate();
  worker = new GenWorker();
  const t0 = performance.now();
  $<HTMLButtonElement>('gen').disabled = true;
  $('log').textContent = '';
  worker.onmessage = (e: MessageEvent) => {
    const d = e.data;
    if (d.type === 'progress') $('log').textContent += d.m + '\n';
    else if (d.type === 'error') { setMsg('Erreur : ' + d.m, true); $<HTMLButtonElement>('gen').disabled = false; }
    else if (d.type === 'done') {
      const r = d.r as GenResult;
      viewer.show(r);
      $<HTMLButtonElement>('gen').disabled = false;
      const s = r.stats;
      setMsg(`Terminé en ${((performance.now() - t0) / 1000).toFixed(1)} s`);
      $('stats').textContent = `${s.buildings} bâtiments (${s.lod2} LoD2) · ${s.roads} routes · ${s.trees} arbres · ${Math.round(s.triangles)} triangles`;
      $('log').textContent = Object.entries(s.ms).map(([k, v]) => `${k}: ${v} ms`).join(' · ') + ` · requêtes ${s.requests}, cache ${s.cacheHits}` + (r.warnings.length ? '\n⚠ ' + r.warnings.join('\n⚠ ') : '');
      const seen = new Map<string, string>();
      r.used.forEach((u) => seen.set(u.source.id, `${u.source.attribution}`));
      $('attr').innerHTML = '<b>Sources utilisées :</b> ' + [...seen.values()].join(' · ');
      (window as any).__lastResult = { stats: s, used: r.used.map((u) => u.source.id), warnings: r.warnings };
      document.body.dataset.done = '1';
    }
  };
  worker.postMessage({ bbox });
  setMsg('Génération…');
}
$('gen').onclick = run;
import 'leaflet/dist/leaflet.css';
