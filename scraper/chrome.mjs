// Chrome headless por DevTools (CDP), sem dependências: um só Chrome por coleta, uma aba por página.
// A página volta assim que o conteúdo procurado está completo, em vez de esperar um tempo fixo
// (o "--dump-dom" com virtual time levava de 40 s ao limite de 120 s em sites com anúncios e vídeos).
// Precisa do WebSocket global (Node 22+). Sem ele, quem chama usa o método antigo.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const canCdp = () => typeof WebSocket === 'function' && !process.env.GARIMPO_DUMP;

// nada disso interessa ao coletor: só texto e links (a imagem do card sai do HTML)
const SKIP = ['*.css*', '*.jpg*', '*.jpeg*', '*.png*', '*.webp*', '*.avif*', '*.gif*', '*.woff*', '*.ttf*', '*.mp4*', '*doubleclick*', '*googlesyndication*', '*googletagmanager*', '*google-analytics*', '*facebook*', '*hotjar*', '*clarity.ms*'];
// sem isto o Chrome desacelera (ou nem desenha) a aba que não está na frente
const AWAKE = ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IDLE_MS = 20000;

let chromeP = null;
let open = 0;
let idle = null;

function launch(exe, args) {
  const profile = mkdtempSync(join(tmpdir(), 'garimpo-'));
  const child = spawn(exe, [...args, ...AWAKE, `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const kill = () => child.kill();
  process.once('exit', kill);
  child.once('exit', () => {
    process.off('exit', kill);
    chromeP = null;
    setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 1000).unref();
  });
  return new Promise((resolve, reject) => {
    const fail = (why) => { child.kill(); reject(new Error(`navegador falhou: ${why}`)); };
    const t = setTimeout(() => fail('não abriu em 30 s'), 30000);
    child.once('error', (e) => { clearTimeout(t); reject(e); });
    child.once('exit', () => { clearTimeout(t); reject(new Error('navegador falhou: fechou ao abrir')); });
    let err = '';
    child.stderr.on('data', (b) => {
      if (err === null) return;
      err += b;
      const m = /DevTools listening on (ws:\/\/([^/\s]+)\/\S+)/.exec(err);
      if (!m) return;
      err = null;
      clearTimeout(t);
      resolve({ child, ws: m[1], http: `http://${m[2]}` });
    });
  });
}

export async function closeChrome() {
  clearTimeout(idle);
  const p = chromeP;
  chromeP = null;
  const c = await p?.catch(() => null);
  if (!c) return;
  // Os processos filhos do Chrome herdam a saída de erros: sem soltá-la, o Node ficaria esperando por eles.
  const gone = new Promise((r) => c.child.once('exit', r));
  c.child.stderr.destroy();
  c.child.unref();
  // pede para fechar (encerra os filhos junto); se não fechar em 3 s, mata
  try {
    const ws = new WebSocket(c.ws);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    ws.onerror = () => {};
  } catch {}
  let t;
  await Promise.race([gone, new Promise((r) => (t = setTimeout(r, 3000)))]);
  clearTimeout(t);
  if (c.child.exitCode === null) c.child.kill();
}

// js: false = sem scripts da página, para loja que já manda tudo no HTML (muito mais leve).
// Abre a URL numa aba e devolve o HTML quando `ok(html)` passa, a página terminou de ser lida
// (não espera imagens, anúncios e vídeos). Estourou `timeout`: erro.
export async function cdpHtml(exe, args, url, { ok = () => true, timeout = 30000, js = true } = {}) {
  clearTimeout(idle);
  open++;
  let ws, tab, chrome;
  try {
    chromeP ||= launch(exe, args);
    chromeP.catch(() => (chromeP = null));
    chrome = await chromeP;
    tab = await (await fetch(`${chrome.http}/json/new?about:blank`, { method: 'PUT', signal: AbortSignal.timeout(10000) })).json();
    ws = new WebSocket(tab.webSocketDebuggerUrl);
    const waiting = new Map();
    let n = 0;
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      waiting.get(m.id)?.(m.result);
      waiting.delete(m.id);
    };
    ws.onclose = () => { for (const f of waiting.values()) f(null); waiting.clear(); };
    // uma página presa não pode prender a coleta: cada comando tem limite próprio
    const send = (method, params = {}, limit = 8000) => {
      const id = ++n;
      return new Promise((r) => {
        const t = setTimeout(() => { waiting.delete(id); r(null); }, limit);
        waiting.set(id, (v) => { clearTimeout(t); r(v); });
        ws.send(JSON.stringify({ id, method, params }));
      });
    };
    const evaluate = async (expression, limit) => (await send('Runtime.evaluate', { expression, returnByValue: true }, limit))?.result?.value;
    await Promise.race([
      new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('navegador falhou: sem conexão com a aba')); }),
      sleep(8000).then(() => { throw new Error('navegador falhou: aba não respondeu'); }),
    ]);
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: SKIP });
    if (!js) await send('Emulation.setScriptExecutionDisabled', { value: true });
    const end = Date.now() + timeout;
    send('Page.navigate', { url });
    const left = () => Math.max(1000, end - Date.now());
    let ready = false;
    while (Date.now() < end) {
      await sleep(400);
      // Pergunta barata primeiro, e uma de cada vez: pedir o HTML inteiro (1 a 2 MB) de uma página
      // ainda ocupada, várias vezes, é o que mais atrasa a própria página.
      const [state, href] = (await evaluate('[document.readyState, location.href]', left())) || [];
      if (!state || state === 'loading' || href === 'about:blank') continue;
      const html = await evaluate('document.documentElement?.outerHTML || ""', left() + 5000);
      if (!html || !ok(html)) continue;
      // HTML lido até o fim: mais uma leitura de folga para o que o script da página ainda acrescenta
      if (ready || state === 'complete' || Date.now() >= end) return { html, url: href };
      ready = true;
    }
    throw new Error('tempo esgotado ou página bloqueada');
  } finally {
    try { ws?.close(); } catch {}
    if (tab && chrome) await fetch(`${chrome.http}/json/close/${tab.id}`, { signal: AbortSignal.timeout(3000) }).catch(() => {});
    if (!--open) {
      idle = setTimeout(closeChrome, IDLE_MS);
      idle.unref();
    }
  }
}
