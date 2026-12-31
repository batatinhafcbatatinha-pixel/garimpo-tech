// Usados: OLX e Enjoei. Só aparece o que vale a pena contra o preço de NOVO do nosso histórico,
// em bom estado (sem defeito, sem "para peças") e de vendedor bem avaliado.
//
// OLX    — busca aberta no Chrome headless (o Cloudflare recusa o fetch, como na Pichau/Terabyte).
//          A página traz os anúncios em JSON: condição declarada ("Usado - Excelente", "Com defeito ou avarias"),
//          nota do vendedor (0 a 5) e selo de frete grátis.
// Enjoei — busca pela API pública (GraphQL), descrição do anúncio e vendas do vendedor pelos JSON públicos.
//
// Mercado Livre não entra: a busca recusa até o Chrome headless e a API exige token de app.

import { detectCategory, detectBrand, extractSpecs, modelKey, strip } from './classify.mjs';
import { addDays, dayOf, WINDOW } from './history.mjs';
import { SEEN_HOURS } from './fresh.mjs';

// vale a pena: usado custando no máximo isso do preço de novo (0,70 = pelo menos 30% mais barato)
export const USED_MAX_RATIO = +(process.env.USED_MAX_RATIO || 0.7);
// abaixo disso do preço de novo, cheira a golpe ou peça com problema escondido
export const USED_MIN_RATIO = +(process.env.USED_MIN_RATIO || 0.25);
export const OLX_MIN_RATING = +(process.env.OLX_MIN_RATING || 4.5);
export const ENJOEI_MIN_SALES = +(process.env.ENJOEI_MIN_SALES || 5);
// Enjoei: nota mínima (0 a 5) e quantas avaliações, no mínimo, ela precisa ter. Sem avaliação = fora.
export const ENJOEI_MIN_RATING = +(process.env.ENJOEI_MIN_RATING || 4.5);
export const ENJOEI_MIN_REVIEWS = +(process.env.ENJOEI_MIN_REVIEWS || 3);
// anúncio usado fica no site até sumir da busca ou passar disso
// dias de preço de novo exigidos (o preço de novo de hoje já é uma referência honesta para um usado)
export const USED_MIN_DAYS = +(process.env.USED_MIN_DAYS || 1);
export const USED_KEEP_HOURS = +(process.env.USED_KEEP_HOURS || SEEN_HOURS);

// ------------------------------------------------------------------ estado do produto
// Palavras que indicam defeito, peça avulsa ou golpe. As de NEGAVEL só contam sem "sem/nunca/nenhum" antes
// ("nunca usada em mineração", "sem defeito" passam).
const BROKEN =
  /\b(defeit\w*|avaria\w*|queimad[ao]s?|nao liga|nao da video|sem video|sem imagem|nao funciona\w*|parou de funcionar|para (retirada de )?pecas|retirada de pecas|sucata|quebrad[ao]s?|trincad[ao]s?|rachad[ao]s?|tela (manchada|riscada|com mancha)|manchas? na tela|pixel morto|dead pixel|artefatos?|travando|superaquec\w*|esquentando muito|com problema|precisa de (reparo|conserto|manutencao)|no estado|leia (a |toda a )?descricao|leia|bloquead[ao]|icloud|conta vinculada|mineracao|minerad[ao]|minerou|caixa vazia|so a caixa|somente a caixa|apenas a caixa|so o cooler|somente o cooler|sem garantia de funcionamento|nao testad[ao]|reballing|reparad[ao]|recondicionad[ao]|xerox|replica|paralel[ao])\b/;
const NEGAVEL = /^(defeit|avaria|mineracao|minerad|minerou|com problema|problema)/;
const NEGATION = /\b(sem|nunca|nenhum|nenhuma|zero|jamais|nao (tem|possui|apresenta)|livre de)\b[^.,;!?]{0,25}$/;

export function looksBroken(text) {
  const t = strip(text).replace(/[“”"]/g, ' ');
  const re = new RegExp(BROKEN.source, 'g');
  let m;
  while ((m = re.exec(t))) {
    if (NEGAVEL.test(m[1]) && NEGATION.test(t.slice(Math.max(0, m.index - 40), m.index))) continue;
    return m[1];
  }
  return null;
}

// OLX: condição declarada pelo vendedor
const OLX_OK = /^(novo|usado ?- ?(excelente|otimo|muito bom|bom|como novo|seminovo))/;
export const olxConditionOk = (c) => !c || OLX_OK.test(strip(c));

// ------------------------------------------------------------------ referência: preço de novo no histórico
// Anúncio usado raramente traz a linha da placa ("RTX 3060 12GB Galax" sem "EX"/"1-Click").
// Por isso a comparação é mais solta que a do 50%+: placa de vídeo pelo chip e memória (qualquer marca),
// videogame pelo modelo, processador pelo modelo; o resto pelo código do modelo, como no histórico.
export function looseKey(d) {
  const s = d.specs || {};
  if (d.category === 'gpu') return s.chip && s.vram ? `gpu|${s.chip.toLowerCase().replace(/\s+/g, '')}|${s.vram}` : null;
  if (d.category === 'console') return s.modelo ? `console|${strip(s.modelo)}${s.midia ? `|${strip(s.midia)}` : ''}` : null;
  return modelKey(d);
}

function classify(title, hint) {
  const category = detectCategory(title);
  if (!category) return null;
  let brand = detectBrand(category, title, hint);
  if (!brand) return null;
  const specs = extractSpecs(category, title);
  return { category, brand, specs };
}

// índice: chave solta → chaves do histórico (feito uma vez por coleta)
export function indexHistory(hist) {
  const idx = new Map();
  for (const [key, e] of Object.entries(hist || {})) {
    if (!e?.title || !e.category) continue;
    const c = classify(e.title);
    const lk = c && c.category === e.category ? looseKey({ title: e.title, ...c }) : null;
    for (const k of new Set([key, lk].filter(Boolean))) {
      if (!idx.has(k)) idx.set(k, []);
      idx.get(k).push(key);
    }
  }
  return idx;
}

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Mediana, nos 30 dias até hoje, do menor preço de novo do dia (todas as lojas, todos os modelos que casam).
export function newPriceRef(hist, idx, d, today) {
  const keys = new Set([...(idx.get(modelKey(d)) || []), ...(idx.get(looseKey(d)) || [])]);
  if (!keys.size) return null;
  const from = addDays(today, -WINDOW);
  const perDay = new Map();
  for (const k of keys) {
    for (const [day, stores] of Object.entries(hist[k]?.days || {})) {
      if (day < from || day > today) continue;
      for (const s of Object.values(stores || {})) {
        if (s?.shelf > 0 && !(perDay.get(day) <= s.shelf)) perDay.set(day, s.shelf);
      }
    }
  }
  if (perDay.size < USED_MIN_DAYS) return null;
  const v = [...perDay.values()];
  return { median: median(v), min: Math.min(...v), days: perDay.size, models: keys.size };
}

// Mercado de usados da própria coleta: mediana do preço por modelo (chave solta), com pelo menos USED_MARKET_MIN anúncios.
// Entram todos os anúncios em bom estado, de qualquer vendedor e plataforma.
export const USED_MARKET_MIN = +(process.env.USED_MARKET_MIN || 3);
// o "novo" do histórico passa disso × a mediana dos usados: é peça descontinuada vendida só por marketplace caro
export const NEW_INFLATED = 2.5;
// sem preço de novo confiável, vale a pena se custar no máximo isso da mediana dos usados
export const USED_VS_USED = +(process.env.USED_VS_USED || 0.8);

export function usedMarket(pool) {
  const by = new Map();
  for (const it of pool) {
    const k = looseKey(it);
    if (!k || !(it.price > 0)) continue;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(it.price);
  }
  const out = new Map();
  for (const [k, arr] of by) if (arr.length >= USED_MARKET_MIN) out.set(k, { median: median(arr), n: arr.length });
  return out;
}

const r2 = (n) => Math.round(n * 100) / 100;

// Usado que vale a pena. Referência principal: preço de novo no histórico (até USED_MAX_RATIO dele) e não acima
// da mediana dos outros usados. Se o "novo" do histórico estiver inflado ou não existir, compara com os usados.
// Barato demais (menos de 40% da mediana dos usados, ou de USED_MIN_RATIO do novo) é descartado como suspeito.
export function judge(item, hist, idx, today, market = new Map()) {
  let rn = newPriceRef(hist, idx, item, today);
  const ru = market.get(looseKey(item)) || null;
  let inflated = false;
  if (rn && ru && rn.median > NEW_INFLATED * ru.median) {
    rn = null;
    inflated = true;
  }
  if (!rn && !ru) return { ok: false, why: 'sem referência de preço' };
  if (ru && item.price < 0.4 * ru.median) return { ok: false, why: 'barato demais (suspeito)' };
  let ref, discount, label, kind;
  if (rn) {
    const ratio = item.price / rn.median;
    if (ratio > USED_MAX_RATIO) return { ok: false, why: 'caro perto do novo' };
    if (!ru && ratio < USED_MIN_RATIO) return { ok: false, why: 'barato demais (suspeito)' };
    if (ru && item.price > ru.median) return { ok: false, why: 'acima dos outros usados' };
    ref = rn.median;
    discount = Math.round((1 - ratio) * 100);
    kind = 'novo';
    label = 'Mediana do preço de novo nos últimos 30 dias (histórico próprio)';
  } else {
    if (item.price > USED_VS_USED * ru.median) return { ok: false, why: inflated ? 'novo inflado; caro entre usados' : 'caro entre usados' };
    ref = ru.median;
    discount = Math.round((1 - item.price / ru.median) * 100);
    kind = 'usados';
    label = inflated
      ? 'Mediana dos outros usados do mesmo modelo (o preço de novo no histórico é de marketplace, inflado)'
      : 'Mediana dos outros usados do mesmo modelo (sem preço de novo no histórico)';
  }
  return {
    ok: true,
    deal: {
      ...item,
      used: true,
      oldPrice: r2(ref),
      discount,
      ref: label,
      hist: {
        kind,
        ...(rn ? { min30: rn.min, median30: rn.median, days: rn.days, source: 'nosso' } : {}),
        ...(ru ? { usedMedian: r2(ru.median), usedN: ru.n } : {}),
      },
    },
  };
}

export function judgeAll(items, pool, hist, idx, today) {
  const market = usedMarket(pool);
  const kept = [];
  const why = {};
  for (const it of items) {
    const j = judge(it, hist, idx, today, market);
    if (j.ok) {
      const { _class, ...d } = j.deal;
      kept.push(d);
    } else why[j.why] = (why[j.why] || 0) + 1;
  }
  return { kept, why };
}

// ------------------------------------------------------------------ OLX
const OLX_SEARCHES = [
  ['informatica', 'placa de video'],
  ['informatica', 'rtx'],
  ['informatica', 'radeon rx'],
  ['informatica', 'processador ryzen'],
  ['informatica', 'processador intel core'],
  ['informatica', 'ssd nvme'],
  ['informatica', 'memoria ram ddr4'],
  ['informatica', 'memoria ram ddr5'],
  ['informatica', 'placa mae'],
  ['informatica', 'monitor gamer'],
  ['informatica', 'notebook gamer'],
  ['games', 'playstation 5'],
  ['games', 'xbox series'],
  ['games', 'nintendo switch'],
];

// Os anúncios vêm no payload do React (self.__next_f.push) como {"ads":[...]}
export function parseOlxAds(html) {
  let txt = '';
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) {
    try {
      txt += JSON.parse(m[1]);
    } catch {}
  }
  const i = txt.indexOf('{"ads":[');
  if (i < 0) return [];
  let depth = 0, j = i;
  for (; j < txt.length; j++) {
    const c = txt[j];
    if (c === '"') {
      j++;
      while (j < txt.length && txt[j] !== '"') {
        if (txt[j] === '\\') j++;
        j++;
      }
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}' && !--depth) break;
  }
  try {
    return JSON.parse(txt.slice(i, j + 1)).ads || [];
  } catch {
    return [];
  }
}

const brlNum = (s) => +String(s || '').replace(/[^\d,]/g, '').replace(',', '.');

// anúncio da OLX → item (antes da comparação de preço); null se não serve
export function olxItem(a) {
  if (!a?.subject || !a.listId || !a.url) return null;
  const price = brlNum(a.price || a.priceValue);
  if (!(price > 0)) return null;
  const props = Object.fromEntries((a.properties || []).map((p) => [p.name, p.value]));
  const condition = Object.entries(props).find(([k]) => /condition/.test(k))?.[1] || null;
  const rating = a.olxPay?.transactionalSellerRating;
  const badges = (a.olxPay?.transactionalBadges || []).map((b) => b.text);
  const brandHint = Object.entries(props).find(([k]) => /_brand$/.test(k))?.[1];
  const c = classify(a.subject, brandHint);
  return {
    id: `olx-${a.listId}`,
    store: 'olx',
    title: a.subject.replace(/\s+/g, ' ').trim(),
    price,
    url: a.url,
    image: a.images?.[0]?.original || null,
    postedAt: a.date ? new Date(a.date * 1000).toISOString() : null,
    condition,
    seller: { name: a.olxPay?.transactionalSellerName || null, rating: rating == null ? null : +rating, pro: !!a.professionalAd },
    shipping: badges.some((b) => /frete gr[aá]tis/i.test(b)) ? 'free' : a.olxDelivery?.enabled ? 'platform' : 'local',
    location: a.locationDetails ? `${a.locationDetails.municipality}, ${a.locationDetails.uf}` : a.location || null,
    zip: null,
    ...(c || {}),
    _class: !!c,
  };
}

export function olxReject(it) {
  if (!it._class) return 'categoria/marca';
  if (!olxConditionOk(it.condition)) return 'condição';
  if (looksBroken(it.title)) return 'defeito no título';
  if (!(it.seller.rating >= OLX_MIN_RATING)) return 'vendedor sem nota boa';
  return null;
}

// Lê a busca da OLX. pool: anúncios em bom estado de qualquer vendedor (formam a mediana dos usados);
// items: os do pool com vendedor bem avaliado (candidatos a aparecer).
export async function olx({ browserHtml, log }) {
  const pool = new Map();
  const why = {};
  let ok = 0, seen = 0;
  const seenIds = new Set();
  const one = async ([path, q]) => {
    const url = `https://www.olx.com.br/${path}?q=${encodeURIComponent(q)}`;
    try {
      const html = await browserHtml(url, { ok: (h) => h.includes('olx-adcard') || h.includes('{\\"ads\\":[') });
      const ads = parseOlxAds(html);
      if (!ads.length) throw new Error('nenhum anúncio na página');
      ok++;
      for (const a of ads) {
        const it = olxItem(a);
        if (!it || seenIds.has(it.id)) continue;
        seenIds.add(it.id);
        seen++;
        const r = olxReject(it);
        if (r && r !== 'vendedor sem nota boa') {
          why[r] = (why[r] || 0) + 1;
          continue;
        }
        pool.set(it.id, it);
      }
    } catch (e) {
      log('olx', q, e.message);
    }
  };
  // a 1ª sozinha: se a OLX bloquear (IP de servidor, por exemplo), não perde minutos tentando as outras
  await one(OLX_SEARCHES[0]);
  if (ok) await Promise.all(OLX_SEARCHES.slice(1).map(one));
  const items = [...pool.values()].filter((it) => {
    if (it.seller.rating >= OLX_MIN_RATING) return true;
    why['vendedor sem nota boa'] = (why['vendedor sem nota boa'] || 0) + 1;
    return false;
  });
  return { pool: [...pool.values()], items, ok: ok > 0, seen, why };
}

// ------------------------------------------------------------------ Enjoei
const ENJOEI_SEARCH = 'https://enjusearch.enjoei.com.br/graphql-search';
const ENJOEI_QUERY = `query searchProducts($term: String!, $first: Int, $after: String, $used: Boolean, $experienced_seller: Boolean, $search_source: String) {
  search(search_source: $search_source, products: {term: $term, filters: {used: $used, experienced_seller: $experienced_seller}}) {
    products(first: $first, after: $after) { total edges { node { id used path title { name } price { original current } shipping { free type } store { path displayable { name } } photo { image_public_id } } } }
  }
}`;
const ENJOEI_TERMS = [
  'placa de video', 'rtx', 'radeon', 'processador ryzen', 'processador intel', 'ssd', 'memoria ram',
  'placa mae', 'monitor', 'notebook gamer', 'playstation 5', 'xbox series', 'nintendo switch',
];
// a imagem do Enjoei é um id em base64 servido pelo CDN de fotos
const enjoeiImage = (id) => (id ? `https://photos.enjoei.com.br/${id}/828xN/${id}.jpg` : null);

export function enjoeiItem(n) {
  if (!n?.id || !n.used || !n.title?.name) return null;
  const price = +n.price?.current;
  if (!(price > 0)) return null;
  const title = n.title.name.replace(/\s+/g, ' ').trim();
  const c = classify(title);
  return {
    id: `ej-${n.id}`,
    store: 'enjoei',
    title,
    price,
    url: `https://www.enjoei.com.br/p/${n.path}`,
    image: enjoeiImage(n.photo?.image_public_id),
    postedAt: null,
    condition: 'Usado',
    seller: { name: n.store?.displayable?.name || null, path: n.store?.path || null },
    shipping: n.shipping?.free ? 'free' : 'platform',
    location: null,
    ...(c || {}),
    _class: !!c,
  };
}

// Busca do Enjoei (só usados, só vendedores com o selo de experientes do próprio Enjoei).
export async function enjoei({ log, sleep }) {
  const pool = new Map();
  let ok = 0, seen = 0;
  const why = {};
  for (const term of ENJOEI_TERMS) {
    try {
      const r = await fetch(ENJOEI_SEARCH, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0' },
        body: JSON.stringify({
          operationName: 'searchProducts',
          query: ENJOEI_QUERY,
          variables: { term, first: 60, used: true, experienced_seller: true, search_source: 'opensearch' },
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      ok++;
      for (const e of j.data?.search?.products?.edges || []) {
        const it = enjoeiItem(e.node);
        if (!it || pool.has(it.id)) continue;
        seen++;
        const bad = !it._class ? 'categoria/marca' : looksBroken(it.title) ? 'defeito no título' : null;
        if (bad) {
          why[bad] = (why[bad] || 0) + 1;
          continue;
        }
        pool.set(it.id, it);
      }
      await sleep(500);
    } catch (e) {
      log('enjoei', term, e.message);
    }
  }
  return { pool: [...pool.values()], items: [...pool.values()], ok: ok > 0, seen, why };
}

// Resumo das avaliações do vendedor no Enjoei: { score, total }. A API responde 204 (sem corpo)
// quando a loja não tem nenhuma avaliação.
export function enjoeiRating(body) {
  const r = (typeof body === 'string' ? (body.trim() ? JSON.parse(body) : null) : body)?.ratings;
  return { rating: r?.total > 0 ? +r.score : null, reviews: +r?.total || 0 };
}

// Situação do anúncio na página do produto: "sold" (vendido) e afins saem. Sem o campo, decide o resto.
export const enjoeiGone = (pj) => /sold|reserved|inactive|deleted|blocked|unavailable/i.test(pj?.fallback_pricing?.state || '');

// Só para os que passaram no preço: descrição (tem defeito?), vendas e avaliações do vendedor e cidade.
// Guardado entre coletas (prev): não muda a cada 15 min.
export async function enjoeiDetails(deals, { get, sleep, log, prev = new Map(), why = {} }) {
  const out = [];
  const J = { json: true, headers: { accept: 'application/json' } };
  for (const d of deals) {
    const p = prev.get(d.id);
    try {
      let desc = p?.desc ?? null, sales = p?.seller?.sales ?? null, location = p?.location ?? null;
      let rating = p?.seller?.rating ?? null, reviews = p?.seller?.reviews ?? null;
      // sempre lido, mesmo com o resto guardado: a busca do Enjoei ainda devolve anúncio já vendido
      const pj = await get(`https://pages.enjoei.com.br/products/${d.id.slice(3)}/v2.json`, J);
      if (enjoeiGone(pj)) {
        why['já vendido'] = (why['já vendido'] || 0) + 1;
        continue;
      }
      if (desc == null || sales == null || reviews == null) {
        desc = String(pj.description || '').slice(0, 600);
        const sid = pj.seller_id || pj.store_ids?.details;
        sales = 0;
        rating = null;
        reviews = 0;
        if (sid) {
          const st = await get(`https://www.enjoei.com.br/api/v3/stores/${sid}/store_stats`, J);
          sales = +st?.counters?.sold_products || 0;
          // texto, não json: sem avaliação a resposta é 204 sem corpo
          const rv = await get(`https://www.enjoei.com.br/api/seller_rating/stores/${sid}/reviews/summary`, { headers: J.headers });
          ({ rating, reviews } = enjoeiRating(rv));
        }
        if (d.seller.path) {
          const sj = await get(`https://pages.enjoei.com.br/stores/${d.seller.path}/v2.json`, J).catch(() => null);
          // subtitle é "Cidade, UF" ou um texto da loja ("loja em destaque")
          location = /, [A-Z]{2}$/.test(sj?.subtitle || "") ? sj.subtitle : null;
        }
        await sleep(300);
      }
      if (looksBroken(desc || '')) {
        why['defeito na descrição'] = (why['defeito na descrição'] || 0) + 1;
        continue;
      }
      if (!(sales >= ENJOEI_MIN_SALES)) {
        why['vendedor com poucas vendas'] = (why['vendedor com poucas vendas'] || 0) + 1;
        continue;
      }
      if (!(reviews >= ENJOEI_MIN_REVIEWS && rating >= ENJOEI_MIN_RATING)) {
        why['vendedor sem avaliação boa'] = (why['vendedor sem avaliação boa'] || 0) + 1;
        continue;
      }
      out.push({ ...d, desc, location, seller: { ...d.seller, sales, rating, reviews } });
    } catch (e) {
      log('enjoei detalhe', d.id, e.message);
    }
  }
  return out;
}

// Runs the OLX and Enjoei searches. Independent of the price history, so the collector can start it early
// (in parallel with the Zoom/Buscapé lookups) and judge later. Never rejects.
export function fetchUsed({ browserHtml, log, sleep, skipBrowser = false }) {
  const empty = () => ({ pool: [], items: [], ok: false, seen: 0, why: {} });
  return Promise.all([
    skipBrowser ? empty() : olx({ browserHtml, log }).catch((err) => (log('olx falhou', err.message), empty())),
    enjoei({ log, sleep }).catch((err) => (log('enjoei falhou', err.message), empty())),
  ]);
}

// Coleta completa de usados: lê as plataformas, compara cada candidato com o histórico de novo e com
// a mediana dos usados de todas as plataformas juntas, e confere os detalhes do Enjoei.
// `fetched`: a fetchUsed() promise already started by the caller (skips the searches here).
export async function collectUsed({ browserHtml, get, log, sleep, hist, today, prev = [], skipBrowser = false, fetched }) {
  const [o, e] = await (fetched || fetchUsed({ browserHtml, log, sleep, skipBrowser }));
  const idx = indexHistory(hist);
  const prevById = new Map(prev.map((d) => [d.id, d]));
  const pool = [...o.pool, ...e.pool];
  const jo = judgeAll(o.items, pool, hist, idx, today);
  const je = judgeAll(e.items, pool, hist, idx, today);
  const ejWhy = { ...e.why, ...je.why };
  const ej = await enjoeiDetails(je.kept, { get, sleep, log, prev: prevById, why: ejWhy });
  log(`olx: ${o.seen} anúncios lidos, ${jo.kept.length} valem a pena · descartados: ${JSON.stringify({ ...o.why, ...jo.why })}`);
  log(`enjoei: ${e.seen} anúncios lidos, ${ej.length} valem a pena · descartados: ${JSON.stringify(ejWhy)}`);
  return { olx: { deals: jo.kept, ok: o.ok }, enjoei: { deals: ej, ok: e.ok } };
}


// Junta com os da coleta anterior: fonte que funcionou manda (sumiu da busca = vendido/removido);
// fonte fora do ar mantém os anteriores por até USED_KEEP_HOURS.
export function mergeUsed(prevUsed = [], results = {}, now) {
  const nowMs = Date.parse(now);
  const prevById = new Map(prevUsed.map((d) => [d.id, d]));
  const cur = new Map();
  for (const r of Object.values(results))
    for (const d of r.deals) cur.set(d.id, { ...d, firstSeen: prevById.get(d.id)?.firstSeen || now, lastSeen: now });
  const okStores = new Set(Object.entries(results).filter(([, r]) => r.ok).map(([k]) => k));
  for (const d of prevUsed) {
    if (cur.has(d.id) || okStores.has(d.store)) continue;
    if (nowMs - Date.parse(d.lastSeen || d.firstSeen || now) > USED_KEEP_HOURS * 3600e3) continue;
    cur.set(d.id, d);
  }
  return [...cur.values()].sort((a, b) => b.discount - a.discount);
}

export { dayOf };
