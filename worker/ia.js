// IA gratis (Cloudflare Workers AI) para Sofía, el chat de trendyrd.com.
// No usa claves: solo acepta peticiones firmadas por Vercel para trendyrd-store en producción.
const EMISOR = 'https://oidc.vercel.com/is-apromo-rd';
const PUBLICO = 'https://vercel.com/is-apromo-rd';
const SUJETO = 'owner:is-apromo-rd:project:trendyrd-store:environment:production';

const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const parte = (b64) => JSON.parse(new TextDecoder().decode(bytes(b64)));

export async function esLaTienda(token) {
  try {
    const [h, p, f] = token.split('.');
    const { alg, kid } = parte(h);
    const d = parte(p);
    const ahora = Date.now() / 1000;
    if (alg !== 'RS256' || d.iss !== EMISOR || ![d.aud].flat().includes(PUBLICO) || d.sub !== SUJETO) return false;
    if (!(d.exp > ahora) || d.nbf > ahora + 60) return false;
    const { keys } = await (await fetch(EMISOR + '/.well-known/jwks', { cf: { cacheTtl: 3600, cacheEverything: true } })).json();
    const jwk = keys.find((k) => k.kid === kid);
    if (!jwk) return false;
    const tipo = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const clave = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, tipo, false, ['verify']);
    return await crypto.subtle.verify(tipo.name, clave, bytes(f), new TextEncoder().encode(h + '.' + p));
  } catch {
    return false;
  }
}

export async function responderIA(req, env) {
  if (req.method !== 'POST') return new Response('No encontrado', { status: 404 });
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!(await esLaTienda(token))) return Response.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const { model, max_completion_tokens, ...resto } = await req.json();
    const r = await env.AI.run(model, { ...resto, max_tokens: max_completion_tokens || 3000 });
    const contenido = r.choices?.[0]?.message?.content ?? r.response ?? '';
    const content = typeof contenido === 'string' ? contenido : JSON.stringify(contenido);
    return Response.json({ choices: [{ message: { content: content.replace(/<think>[\s\S]*?<\/think>/g, '').trim() } }] });
  } catch (err) {
    return Response.json({ error: String(err?.message || err) }, { status: 502 });
  }
}
