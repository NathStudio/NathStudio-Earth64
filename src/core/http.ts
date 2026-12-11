import { cacheGet, cacheSet } from './cache';

export interface HttpOptions {
  method?: 'GET' | 'POST';
  body?: string;
  headers?: Record<string, string>;
  ttlMs?: number;
  /** intervalle minimal entre deux requêtes vers le même hôte */
  minIntervalMs?: number;
  signal?: AbortSignal;
}

const DAY = 24 * 3600 * 1000;

/**
 * Client HTTP avec cache IndexedDB et limitation de débit par hôte.
 * Note : un navigateur interdit de fixer l'en-tête User-Agent ; l'application s'identifie
 * par son en-tête Referer/Origin (le site qui l'héberge) — voir docs/sources-cors.md.
 */
export class Http {
  private last = new Map<string, number>();
  private chain = new Map<string, Promise<unknown>>();
  public requests = 0;
  public cacheHits = 0;

  async bytes(url: string, o: HttpOptions = {}): Promise<{ data: ArrayBuffer; type: string; cached: boolean }> {
    const key = (o.method ?? 'GET') + ' ' + url + (o.body ? '#' + o.body : '');
    const ttl = o.ttlMs ?? 7 * DAY;
    const hit = await cacheGet(key, ttl);
    if (hit) { this.cacheHits++; return { data: hit.data, type: hit.type, cached: true }; }
    const host = new URL(url).host;
    const interval = o.minIntervalMs ?? 250;
    // sérialise les requêtes par hôte pour respecter l'intervalle
    const prev = (this.chain.get(host) ?? Promise.resolve()) as Promise<unknown>;
    const run = prev.catch(() => undefined).then(async () => {
      const wait = (this.last.get(host) ?? 0) + interval - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      this.last.set(host, Date.now());
      this.requests++;
      const r = await fetch(url, { method: o.method ?? 'GET', body: o.body, headers: o.headers, signal: o.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${host}`);
      const data = await r.arrayBuffer();
      const type = r.headers.get('content-type') ?? '';
      return { data, type };
    });
    this.chain.set(host, run);
    const out = await run;
    await cacheSet(key, out.type, out.data);
    return { ...out, cached: false };
  }

  async json<T = unknown>(url: string, o: HttpOptions = {}): Promise<T> {
    const { data } = await this.bytes(url, o);
    return JSON.parse(new TextDecoder().decode(data)) as T;
  }
}
