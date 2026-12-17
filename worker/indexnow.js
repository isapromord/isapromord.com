// Aviso diario a Bing (y los demás buscadores de IndexNow) de las páginas que cambiaron.
// Lee el mapa de cada sitio y manda las páginas con fecha de hoy o de ayer (hora de RD).
// Para que una página se avise, su <lastmod> en el mapa debe llevar la fecha del cambio.
// Los 4 sitios tienen publicada la misma clave en /<KEY>.txt.
const KEY = '883bbae592e64215848481a83fe8ca6d';
const SITES = ['isapromord.com', 'howardluna.com', 'wiseservicesrd.com', 'isatranslogic.com'];

const fechaRD = (ms) => new Date(ms - 4 * 3600e3).toISOString().slice(0, 10);

export async function avisarCambios(now = Date.now(), { enviar = true } = {}) {
  const fechas = [fechaRD(now), fechaRD(now - 86400e3)];
  const resumen = [];
  for (const host of SITES) {
    try {
      const res = await fetch(`https://${host}/sitemap.xml`, { headers: { 'User-Agent': 'isapromord-indexnow' } });
      if (!res.ok) throw new Error(`mapa ${res.status}`);
      const xml = await res.text();
      const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
        .map(([, u]) => [u.match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1], u.match(/<lastmod>\s*(\d{4}-\d{2}-\d{2})/)?.[1]])
        .filter(([loc, d]) => loc && fechas.includes(d) && new URL(loc).hostname === host)
        .map(([loc]) => loc);
      if (!urls.length) { resumen.push(`${host}: sin cambios`); continue; }
      if (!enviar) { resumen.push(`${host}: ${urls.length} (prueba) ${urls.join(' ')}`); continue; }
      const r = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host, key: KEY, keyLocation: `https://${host}/${KEY}.txt`, urlList: urls }),
      });
      resumen.push(`${host}: ${urls.length} enviadas, IndexNow ${r.status}`);
    } catch (e) {
      resumen.push(`${host}: error ${e.message}`);
    }
  }
  console.log('IndexNow', fechas.join(' / '), '|', resumen.join(' | '));
  return resumen;
}
