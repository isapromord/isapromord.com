import { responderIA } from './ia.js';
import { avisarCambios } from './indexnow.js';

// Cloudflare static assets ignore Range requests, which iPhone Safari needs to
// play video. Only .mp4/.webm and /api/ia-trendyrd reach this code (see run_worker_first in wrangler.jsonc).
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/ia-trendyrd') return responderIA(request, env);

    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);

    // A missing video gets the 404 page: pass that through untouched.
    if (!headers.get('Content-Type')?.startsWith('video/')) return asset;
    headers.set('Accept-Ranges', 'bytes');

    if (request.method !== 'GET' || asset.status !== 200 || !range || (!range[1] && !range[2])) {
      return new Response(asset.body, { status: asset.status, headers });
    }

    const file = await asset.arrayBuffer();
    const size = file.byteLength;
    const start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;

    headers.delete('Content-Length');
    if (start > end) {
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    return new Response(file.slice(start, end + 1), { status: 206, headers });
  },
  // Visita diaria (ver "triggers" en wrangler.jsonc): Supabase gratis pausa los
  // proyectos sin uso. Es una lectura de una propuesta que no existe; no guarda nada.
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(avisarCambios());
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/public_get_proposal`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: 'visita-diaria' }),
    });
    if (!res.ok) throw new Error(`Supabase respondió ${res.status}`);
    console.log('Supabase activo');
  },
};
