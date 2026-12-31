// Offline, time-scaled replay of a full collect (node scraper/scrape.mjs) with no network access.
// - every timer runs K times faster (sleeps, politeness pauses, simulated latencies);
// - fetch() is mocked per host with a fixed latency and canned responses;
// - scrape.mjs's `node:child_process` is swapped for a shim that "loads" a page in Chrome in CHROME_MS.
// Wall time x K ~= collect time with these latencies. Prints a JSON line at exit.
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
process.env.GARIMPO_DUMP = '1'; // o Chrome simulado (child-shim) responde ao método --dump-dom
const K = +(process.env.BENCH_K || 20);
const HTTP_MS = +(process.env.BENCH_HTTP_MS || 300);
const FIX = new URL('../../test/fixtures/', import.meta.url);
const tme = readFileSync(new URL('tme-page.html', FIX), 'utf8');
const zs = readFileSync(new URL('zoom-search.html', FIX), 'utf8');
const zp = readFileSync(new URL('zoom-product.html', FIX), 'utf8');
const t0 = performance.now();
const realST = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms = 0, ...a) => realST(fn, ms / K, ...a);
globalThis.__benchStats = { fetches: 0, chrome: 0, chromeMax: 0 };
const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
const html = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/html' } });
const enjoeiEdges = Array.from({ length: 20 }, (_, i) => ({ node: { id: `e${i}`, used: true, path: `p${i}`, title: { name: `Placa de Video RTX 3060 12GB Galax ${i}` }, price: { current: 900 + i }, shipping: { free: false }, store: { path: `s${i}` }, photo: {} } }));
globalThis.fetch = async (url, opts = {}) => {
  url = String(url);
  __benchStats.fetches++;
  await new Promise((r) => setTimeout(r, HTTP_MS));
  const h = new URL(url).hostname;
  if (h.includes('grupokabum')) return json(url.includes('query=') ? { data: [] } : { attributes: {} });
  if (h.includes('promobit')) return url.includes('/_next/data/') ? json({ pageProps: {} }) : html('<script id="__NEXT_DATA__" type="application/json">{"buildId":"b","props":{"pageProps":{"serverOffers":{"offers":[]}}}}</script>');
  if (h === 't.me') return html(tme);
  if (h.includes('zoom') || h.includes('buscape')) return html(url.includes('/search') ? zs : zp);
  if (h.includes('enjusearch')) return json({ data: { search: { products: { edges: enjoeiEdges } } } });
  if (h.includes('enjoei')) return url.includes('summary') ? new Response('', { status: 200 }) : json({});
  return html('<html></html>');
};
register('./hooks.mjs', import.meta.url);
process.on('exit', () => {
  const wall = performance.now() - t0;
  console.log(`@@bench ${JSON.stringify({ wall_ms: Math.round(wall), simulated_s: Math.round((wall * K) / 1000), ...__benchStats })}`);
});
