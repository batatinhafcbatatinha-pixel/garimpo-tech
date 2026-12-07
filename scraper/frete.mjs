// Frete por CEP, sob demanda (só versão local): abre a página da oferta num Chrome automatizado (Playwright),
// digita o CEP como uma pessoa faria e lê o frete que a própria página recebe.
//
//   KaBuM    — botão "Inserir CEP" → resposta de shipping/v4/quotation (todas as entregas, preço e prazo)
//   OLX      — campo "Campo de cep" do anúncio → resposta de delivery/quote
//   Amazon   — "Atualizar CEP" no topo → bloco de entrega do produto ("Entrega R$ 8,17 10 - 11 de Dezembro")
//   Terabyte — a página não calcula frete: mostra se a loja anuncia frete grátis
//   Enjoei   — só calcula com login; Pichau — o Cloudflare recusa o navegador automatizado;
//   Mercado Livre, Shopee, Magalu, AliExpress — bloqueiam ou pedem login. Esses respondem "ver na loja".

import { existsSync } from 'node:fs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
const CACHE_MS = 6 * 3600e3;
const IDLE_MS = 3 * 60e3; // fecha o Chrome depois de 3 min sem cotação
const MAX_PARALLEL = 2;

export const normCep = (s) => String(s || '').replace(/\D/g, '');
export const validCep = (s) => /^\d{8}$/.test(normCep(s));
const brlNum = (s) => {
  const m = /R\$\s*([\d.]+,\d{2}|[\d.]+)/.exec(String(s || ''));
  return m ? +m[1].replace(/\./g, '').replace(',', '.') : null;
};

const UNSUPPORTED = {
  enjoei: 'O Enjoei só calcula o frete com login. Veja no anúncio.',
  pichau: 'A Pichau bloqueia o navegador automatizado. Veja na loja.',
  mercadolivre: 'O Mercado Livre bloqueia o navegador automatizado. Veja na loja.',
  shopee: 'A Shopee pede login para calcular o frete. Veja na loja.',
  magalu: 'Veja o frete na página da loja.',
  aliexpress: 'Veja o frete na página da loja.',
  patoloco: 'Veja o frete na página da loja.',
  gk: 'Veja o frete na página da loja.',
};

// ------------------------------------------------------------------ navegador (um só, reaproveitado)
function findBrowser() {
  return (
    [
      process.env.BROWSER_PATH,
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
    ].find((p) => p && existsSync(p)) || null
  );
}

let browserP = null;
let idle = null;
let busy = 0;
const waiting = [];
async function withPage(fn) {
  if (busy >= MAX_PARALLEL) await new Promise((r) => waiting.push(r));
  busy++;
  clearTimeout(idle);
  let ctx;
  try {
    if (!browserP) {
      const exe = findBrowser();
      if (!exe) throw new Error('nenhum Chrome/Edge encontrado');
      // a promessa é guardada antes de qualquer await: duas cotações ao mesmo tempo usam o mesmo Chrome
      browserP = import('playwright-core').then(({ chromium }) =>
        chromium.launch({ executablePath: exe, headless: true, args: ['--disable-blink-features=AutomationControlled'] })
      );
      browserP.catch(() => (browserP = null));
    }
    const browser = await browserP;
    ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
    const page = await ctx.newPage();
    // imagens, fontes e mídia não fazem falta para ler o frete
    await page.route(/\.(png|jpe?g|webp|gif|svg|woff2?|mp4)(\?|$)/i, (r) => r.abort());
    return await fn(page);
  } finally {
    await ctx?.close().catch(() => {});
    busy--;
    waiting.shift()?.();
    if (!busy)
      idle = setTimeout(async () => {
        const b = browserP;
        browserP = null;
        (await b?.catch(() => null))?.close().catch(() => {});
      }, IDLE_MS);
  }
}

export async function closeBrowser() {
  clearTimeout(idle);
  const b = browserP;
  browserP = null;
  (await b?.catch(() => null))?.close().catch(() => {});
}

// ------------------------------------------------------------------ lojas
const typeCep = async (loc, cep) => {
  await loc.click({ timeout: 15000 });
  await loc.fill('');
  await loc.pressSequentially(cep, { delay: 35 });
};

export function parseKabum(j) {
  const out = [];
  for (const q of j?.quotes || [])
    for (const d of q.deliveries || []) {
      if (!(d.price >= 0)) continue;
      out.push({ name: d.name, price: +d.price, eta: d.expected_arrival_date || (d.max_days ? `até ${d.max_days} dias` : null) });
    }
  return out;
}

async function kabum(page, url, cep) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.getByRole('button', { name: /^Inserir CEP$/ }).first().click({ timeout: 20000 });
  const input = page.locator('input[aria-label="CEP"]').first();
  await typeCep(input, cep);
  await input.press('Enter');
  const resp = page.waitForResponse((r) => /shipping\/v\d+\/quotation/.test(r.url()) && r.request().method() === 'POST', { timeout: 30000 });
  await page.getByRole('button', { name: /^Usar endere/ }).first().click({ timeout: 15000 });
  return parseKabum(await (await resp).json());
}

export function parseOlx(j) {
  return (j?.deliveryOptions || []).map((o) => {
    const inHands = o.type === 'IN_HANDS';
    const d = +o.dueDate;
    return {
      name: inHands ? 'Retirar em mãos (combinar)' : o.company?.name || o.type,
      // o rótulo ("R$ 5,29") é o que a página mostra; raw vem em centavos
      price: brlNum(o.price?.label) ?? (o.price?.raw != null ? +o.price.raw / 100 : null),
      eta: inHands || !d ? null : `até ${d} ${d === 1 ? 'dia útil' : 'dias úteis'}`,
      pickup: inHands,
    };
  });
}

async function olx(page, url, cep) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  const input = page.locator('input[aria-label="Campo de cep"]').first();
  await input.waitFor({ timeout: 25000 });
  const resp = page.waitForResponse((r) => /delivery\/quote/.test(r.url()) && r.request().method() === 'POST', { timeout: 30000 });
  await typeCep(input, cep);
  await input.press('Enter');
  return parseOlx(await (await resp).json());
}

// "Entrega GRÁTIS 10 - 11 de Dezembro..." / "Entrega R$ 8,17 10 - 11 de Dezembro. Se pedir dentro de..."
export function parseAmazon(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  const out = [];
  const re = /(Entrega(?: mais rápida)?|Ou entrega mais rápida)\s+(GRÁTIS|grátis|R\$\s*[\d.,]+)?\s*(?:no|na|em|:)?\s*([^.]*?\d{1,2}(?:\s*-\s*\d{1,2})?\s+de\s+[A-Za-zçÇ]+)/g;
  let m;
  while ((m = re.exec(t))) {
    const free = /gr[aá]tis/i.test(m[2] || '');
    out.push({ name: /r[aá]pida/i.test(m[1]) ? 'Entrega mais rápida' : 'Entrega', price: free ? 0 : brlNum(m[2]), eta: m[3].replace(/^(no dia|em)\s+/i, '').trim() });
  }
  return out.filter((o) => o.price != null);
}

async function amazon(page, url, cep) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.click('#nav-global-location-popover-link, #glow-ingress-block', { timeout: 20000 });
  const a = page.locator('#GLUXZipUpdateInput_0');
  await a.or(page.locator('#GLUXZipUpdateInput')).first().waitFor({ timeout: 15000 });
  let last;
  if (await a.count()) {
    await typeCep(a, cep.slice(0, 5));
    last = page.locator('#GLUXZipUpdateInput_1');
    await typeCep(last, cep.slice(5));
  } else {
    last = page.locator('#GLUXZipUpdateInput');
    await typeCep(last, cep);
  }
  // Enter no campo confirma; o botão "Confirmar" fica de reserva
  const saved = page.waitForResponse((r) => /address-change|glow/i.test(r.url()) && r.request().method() === 'POST', { timeout: 10000 }).catch(() => null);
  await last.press('Enter');
  if (!(await saved)) await page.locator('#GLUXZipUpdate input, #GLUXZipUpdate').first().click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.reload({ waitUntil: 'domcontentloaded' });
  const block = await page
    .locator('#mir-layout-DELIVERY_BLOCK, #deliveryBlockMessage')
    .first()
    .textContent({ timeout: 20000 });
  const opts = parseAmazon(block);
  if (!opts.length && /indispon|não (é possível|pode ser) entreg/i.test(block || '')) throw new Error('não entrega nesse CEP');
  return opts;
}

// Terabyte não tem calculadora na página do produto: só o selo de frete grátis
async function terabyte(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(3000);
  const txt = await page.evaluate(() => document.body.innerText.slice(0, 20000));
  if (/frete gr[aá]tis/i.test(txt)) return { announced: true, options: [{ name: 'Frete grátis anunciado pela loja', price: 0, eta: null }] };
  return null;
}

const ADAPTERS = { kabum, olx, amazon, terabyte };

const hostStore = (u) => {
  const h = (() => {
    try {
      return new URL(u).hostname;
    } catch {
      return '';
    }
  })();
  if (/kabum\.com\.br$/.test(h)) return 'kabum';
  if (/olx\.com\.br$/.test(h)) return 'olx';
  if (/amazon\.com\.br$|amzn\.to$|link\.amazon$|a\.co$/.test(h)) return 'amazon';
  if (/terabyteshop\.com\.br$/.test(h)) return 'terabyte';
  return null;
};

// ------------------------------------------------------------------ cotação
const cache = new Map();

// deal: { id, store, url, price, shipping? }. Resposta:
// { ok, store, cep, options:[{name, price, eta}], cheapest, total, announced?, at } ou { ok:false, reason, unsupported? }
export async function quote(deal, cepRaw, { log = () => {} } = {}) {
  const cep = normCep(cepRaw);
  if (!validCep(cep)) return { ok: false, reason: 'CEP inválido: use 8 números.' };
  // a loja da oferta é a de onde ela é vendida; o link pode passar por encurtador ou agregador (Promobit)
  const store = hostStore(deal.url) || deal.store;
  if (!ADAPTERS[store]) {
    if (deal.shipping === 'free') return { ok: true, store, cep, announced: true, options: [{ name: 'Frete grátis', price: 0, eta: null }], cheapest: { name: 'Frete grátis', price: 0, eta: null }, total: deal.price };
    return { ok: false, unsupported: true, reason: UNSUPPORTED[store] || 'Essa loja não deixa calcular o frete daqui. Veja na página da oferta.' };
  }
  const key = `${deal.id}|${cep}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.result;
  const t0 = Date.now();
  let result;
  try {
    const got = await withPage((page) => ADAPTERS[store](page, deal.url, cep));
    const announced = !!got?.announced;
    const options = (Array.isArray(got) ? got : got?.options || []).filter((o) => o && o.price >= 0);
    if (!options.length) {
      result = { ok: false, reason: 'A loja não mostrou o frete para esse CEP. Veja na página da oferta.' };
    } else {
      // retirada em mãos não conta como frete mais barato
      const real = options.filter((o) => !o.pickup);
      const cheapest = [...(real.length ? real : options)].sort((a, b) => a.price - b.price)[0];
      result = { ok: true, store, cep, options, cheapest, total: Math.round((deal.price + cheapest.price) * 100) / 100, ...(announced ? { announced } : {}), at: new Date().toISOString() };
    }
    log(`frete ${store} ${deal.id} ${cep}: ${result.ok ? `R$ ${result.cheapest.price}` : result.reason} (${Date.now() - t0} ms)`);
  } catch (e) {
    log(`frete ${store} ${deal.id}: ${e.message.split('\n')[0]}`);
    result = { ok: false, reason: /entreg/.test(e.message) ? 'A loja não entrega nesse CEP.' : 'Não deu para calcular agora. Veja na página da oferta.' };
  }
  // erro não fica no cache: a próxima tentativa abre a página de novo
  if (result.ok) cache.set(key, { at: Date.now(), result });
  return result;
}
