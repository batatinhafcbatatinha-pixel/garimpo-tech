import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { existsSync } from 'node:fs';
import { cdpHtml, canCdp, closeChrome } from '../scraper/chrome.mjs';

const EXE = [process.env.BROWSER_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
const ARGS = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', ...(process.platform === 'linux' ? ['--no-sandbox'] : [])];

test('CDP: devolve a página lida sem esperar imagem presa, e página sem o conteúdo dá erro', { skip: !EXE || !canCdp(), timeout: 60000 }, async (t) => {
  const srv = http.createServer((q, r) => {
    if (q.url === '/presa') return; // nunca responde, como anúncio lento
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(`<title>t</title>${'<p class="item">é</p>'.repeat(50)}<script>document.body.insertAdjacentHTML('beforeend','<b id="js">ok</b>')</script><img src="/presa">`);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  t.after(async () => { srv.closeAllConnections(); srv.close(); await closeChrome(); });
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const [a, b] = await Promise.all([
    cdpHtml(EXE, ARGS, url, { ok: (h) => h.includes('class="item"'), timeout: 40000 }),
    cdpHtml(EXE, ARGS, url, { ok: (h) => h.includes('não existe'), timeout: 4000 }).catch((e) => e),
  ]);
  assert.equal(a.html.split('class="item"').length - 1, 50);
  assert.match(a.html, /id="js">ok/);
  assert.match(a.html, /é/);
  assert.match(b.message, /tempo esgotado/);
});
