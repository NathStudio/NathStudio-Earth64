import type { FeatureSet, XZ } from '../core/types';

/** Texture de sol de repli : couleurs dérivées d'OSM (jamais d'imagerie sous droits réservés). */
export function paintGround(f: FeatureSet, sizeX: number, sizeZ: number, px = 2048): ImageBitmap {
  const w = sizeX >= sizeZ ? px : Math.round((px * sizeX) / sizeZ), h = sizeX >= sizeZ ? Math.round((px * sizeZ) / sizeX) : px;
  const cv = new OffscreenCanvas(w, h), g = cv.getContext('2d')!;
  const sx = w / sizeX, sz = h / sizeZ;
  const P = (p: XZ): [number, number] => [(p[0] + sizeX / 2) * sx, (p[1] + sizeZ / 2) * sz];
  g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h);
  const poly = (o: XZ[], holes: XZ[][] | undefined, fill: string) => {
    g.beginPath();
    for (const r of [o, ...(holes ?? [])]) r.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }), g.closePath();
    g.fillStyle = fill; g.fill('evenodd');
  };
  for (const a of f.areas) {
    if (a.kind === 'green') poly(a.outline, a.holes, '#a9c08a');
    else if (a.kind === 'wood') poly(a.outline, a.holes, '#7ea36b');
    else if (a.kind === 'other') poly(a.outline, a.holes, '#e2d6a8');
    else if (a.kind === 'water') poly(a.outline, a.holes, '#7ba6c4');
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of f.roads) {
    g.beginPath(); r.points.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.lineWidth = Math.max(1, r.width * sx);
    g.strokeStyle = r.kind === 'water' ? '#7ba6c4' : ['footway', 'path', 'cycleway', 'pedestrian'].includes(r.kind) ? '#d8d0bd' : '#8b8b8e';
    g.stroke();
  }
  for (const b of f.buildings) poly(b.outline, b.holes, '#9a948a');
  return cv.transferToImageBitmap();
}
