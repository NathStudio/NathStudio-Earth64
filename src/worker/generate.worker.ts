import { generate } from '../engine/pipeline';
import type { BBox } from '../core/types';

const ctx = self as unknown as { postMessage: (m: unknown, t?: Transferable[]) => void; onmessage: ((e: MessageEvent) => void) | null };

ctx.onmessage = async (e: MessageEvent<{ bbox: BBox }>) => {
  try {
    const r = await generate(e.data.bbox, (m) => ctx.postMessage({ type: 'progress', m }));
    const tr: Transferable[] = [r.ground, r.trees.buffer, r.terrain.heights.buffer];
    for (const k of ['walls', 'roofs', 'roads', 'water'] as const) for (const a of Object.values(r[k])) tr.push((a as Float32Array).buffer);
    ctx.postMessage({ type: 'done', r }, tr);
  } catch (err) {
    ctx.postMessage({ type: 'error', m: (err as Error).message });
  }
};
