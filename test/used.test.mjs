import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordPrice, addDays } from '../scraper/history.mjs';
import {
  looksBroken, olxConditionOk, looseKey, indexHistory, newPriceRef, judge, judgeAll, usedMarket,
  parseOlxAds, olxItem, olxReject, enjoeiItem, mergeUsed, enjoeiRating, enjoeiDetails, collectUsed,
} from '../scraper/used.mjs';
import { detectCategory, detectBrand, extractSpecs } from '../scraper/classify.mjs';

const TODAY = '2026-12-07';
const item = (title, price, extra = {}) => {
  const category = detectCategory(title);
  const brand = detectBrand(category, title);
  return { id: `x-${title}-${price}`, store: 'olx', title, price, category, brand, specs: extractSpecs(category, title), ...extra };
};
// histórico de novo: `days` dias seguidos até hoje com o mesmo preço
function histWith(title, price, days = 3) {
  const h = {};
  const d = item(title, price);
  const key = `gpu|${d.brand.toLowerCase()}|dual|${d.specs.chip.toLowerCase()}|${d.specs.vram}gb`;
  for (let i = 0; i < days; i++) recordPrice(h, { key, title, category: d.category, store: 'kabum', price }, addDays(TODAY, -i));
  return h;
}

test('looksBroken pega defeito, peça e golpe; aceita negação', () => {
  assert.equal(looksBroken('RTX 3060 12gb (LEIA A DESCRIÇÃO)'), 'leia a descricao');
  assert.equal(looksBroken('Nintendo switch 2 (leia)'), 'leia');
  assert.equal(looksBroken('placa queimada, vendo para retirada de peças'), 'queimada');
  assert.equal(looksBroken('Placa de vídeo com defeito'), 'defeito');
  assert.equal(looksBroken('PS5 com tela trincada'), 'trincada');
  assert.ok(looksBroken('rx 580 usada em mineração'));
  assert.equal(looksBroken('usada em excelente estado, nunca foi utilizada em mineração'), null);
  assert.equal(looksBroken('funcionando perfeitamente, sem nenhum defeito'), null);
  assert.equal(looksBroken('Processador Ryzen 7 7700 na caixa'), null);
});

test('olxConditionOk: só novo e usado em bom estado', () => {
  assert.ok(olxConditionOk('Usado - Excelente'));
  assert.ok(olxConditionOk('Usado - Bom'));
  assert.ok(olxConditionOk('Novo'));
  assert.ok(olxConditionOk(null)); // sem o campo: decide pelo texto
  assert.equal(olxConditionOk('Com defeito ou avarias'), false);
});

test('looseKey junta placas do mesmo chip e memória de marcas diferentes', () => {
  const a = item('RTX 3060 12GB GALAX', 1500);
  const b = item('Placa de Vídeo Asus Dual GeForce RTX 3060 12GB', 1900);
  assert.equal(looseKey(a), looseKey(b));
  assert.notEqual(looseKey(a), looseKey(item('RTX 3060 Ti 8GB Galax', 1500)));
});

test('newPriceRef: mediana do menor preço de novo por dia, casando pela chave solta', () => {
  const h = histWith('Placa de Vídeo Asus Dual GeForce RTX 3060 12GB', 2000);
  const ref = newPriceRef(h, indexHistory(h), item('RTX 3060 12GB GALAX', 1200), TODAY);
  assert.equal(ref.median, 2000);
  assert.equal(ref.days, 3);
});

test('judge: vale a pena até 70% do novo; caro, sem referência ou barato demais sai', () => {
  const h = histWith('Placa de Vídeo Asus Dual GeForce RTX 3060 12GB', 2000);
  const idx = indexHistory(h);
  const ok = judge(item('RTX 3060 12GB GALAX', 1300), h, idx, TODAY);
  assert.ok(ok.ok);
  assert.equal(ok.deal.discount, 35);
  assert.equal(ok.deal.oldPrice, 2000);
  assert.equal(ok.deal.hist.kind, 'novo');
  assert.equal(judge(item('RTX 3060 12GB GALAX', 1500), h, idx, TODAY).why, 'caro perto do novo');
  assert.equal(judge(item('RTX 3060 12GB GALAX', 300), h, idx, TODAY).why, 'barato demais (suspeito)');
  assert.equal(judge(item('RTX 4090 24GB Galax', 5000), h, idx, TODAY).why, 'sem referência de preço');
});

test('judge: novo inflado (marketplace) cai para a mediana dos usados', () => {
  // placa antiga: "novo" a 5000 só em marketplace; usados giram em 1100
  const h = histWith('Placa de Vídeo Asus Dual GeForce RTX 3060 12GB', 5000);
  const idx = indexHistory(h);
  const pool = [1000, 1100, 1200, 1100].map((p) => item('RTX 3060 12GB Palit', p));
  const market = usedMarket(pool);
  const cheap = judge(item('RTX 3060 12GB GALAX', 850), h, idx, TODAY, market);
  assert.ok(cheap.ok);
  assert.equal(cheap.deal.hist.kind, 'usados');
  assert.equal(cheap.deal.oldPrice, 1100);
  assert.match(cheap.deal.ref, /inflado/);
  // na média dos usados não é achado
  assert.equal(judge(item('RTX 3060 12GB GALAX', 1050), h, idx, TODAY, market).ok, false);
  // muito abaixo dos outros usados: suspeito
  assert.equal(judge(item('RTX 3060 12GB GALAX', 300), h, idx, TODAY, market).why, 'barato demais (suspeito)');
});

test('judge: com novo confiável, usado acima da mediana dos usados não passa', () => {
  const h = histWith('Placa de Vídeo Asus Dual GeForce RTX 3060 12GB', 2000);
  const pool = [1000, 1050, 1100].map((p) => item('RTX 3060 12GB Palit', p));
  const r = judgeAll([item('RTX 3060 12GB GALAX', 1300)], pool, h, indexHistory(h), TODAY);
  assert.equal(r.kept.length, 0);
  assert.equal(r.why['acima dos outros usados'], 1);
});

// trecho do payload do React como a OLX manda (texto escapado dentro de self.__next_f.push)
const OLX_AD = {
  subject: 'RTX 3060 12GB GALAX', price: 'R$ 1.300', listId: 123, url: 'https://sp.olx.com.br/x-123', date: 1796575829,
  images: [{ original: 'https://img.olx.com.br/images/1.jpg' }],
  properties: [{ name: 'info_graphic_card_condition', value: 'Usado - Excelente' }, { name: 'info_graphic_card_brand', value: 'Galax' }],
  olxPay: { transactionalSellerRating: 4.9, transactionalSellerName: 'Ana', transactionalBadges: [{ text: 'Frete grátis' }] },
  olxDelivery: { enabled: true }, locationDetails: { municipality: 'Campinas', uf: 'SP' }, professionalAd: false,
};
const olxHtml = (ads) => `<script>self.__next_f.push([1,${JSON.stringify(`5:["$","div",null,{"ads":${JSON.stringify(ads)},"total":1}]`)}])</script>`;

test('parseOlxAds + olxItem leem condição, nota, frete e cidade', () => {
  const ads = parseOlxAds(olxHtml([OLX_AD, { banner: true }]));
  assert.equal(ads.length, 2);
  const it = olxItem(ads[0]);
  assert.equal(it.id, 'olx-123');
  assert.equal(it.price, 1300);
  assert.equal(it.condition, 'Usado - Excelente');
  assert.equal(it.seller.rating, 4.9);
  assert.equal(it.shipping, 'free');
  assert.equal(it.location, 'Campinas, SP');
  assert.equal(it.category, 'gpu');
  assert.equal(olxReject(it), null);
  assert.equal(olxItem(ads[1]), null);
  assert.equal(olxReject(olxItem({ ...OLX_AD, olxPay: { ...OLX_AD.olxPay, transactionalSellerRating: 4.2 } })), 'vendedor sem nota boa');
  assert.equal(olxReject(olxItem({ ...OLX_AD, olxPay: { ...OLX_AD.olxPay, transactionalSellerRating: null } })), 'vendedor sem nota boa');
  assert.equal(olxReject(olxItem({ ...OLX_AD, properties: [{ name: 'info_graphic_card_condition', value: 'Com defeito ou avarias' }] })), 'condição');
});

test('enjoeiItem: só usados, frete grátis vem da busca', () => {
  const n = { id: '9', used: true, path: 'rtx-3060-9', title: { name: 'placa de vídeo galax rtx 3060 12gb' }, price: { current: 1300 }, shipping: { free: true }, store: { path: '@ana', displayable: { name: 'Ana' } }, photo: { image_public_id: 'abc' } };
  const it = enjoeiItem(n);
  assert.equal(it.id, 'ej-9');
  assert.equal(it.url, 'https://www.enjoei.com.br/p/rtx-3060-9');
  assert.equal(it.shipping, 'free');
  assert.equal(it.category, 'gpu');
  assert.equal(enjoeiItem({ ...n, used: false }), null);
});

test('mergeUsed: fonte que funcionou manda; fonte fora do ar mantém os anteriores por 72 h', () => {
  const now = '2026-12-07T12:00:00.000Z';
  const prev = [
    { id: 'olx-1', store: 'olx', discount: 40, firstSeen: '2026-12-06T10:00:00.000Z', lastSeen: '2026-12-07T10:00:00.000Z' },
    { id: 'ej-1', store: 'enjoei', discount: 30, firstSeen: '2026-12-06T10:00:00.000Z', lastSeen: '2026-12-07T10:00:00.000Z' },
    { id: 'ej-2', store: 'enjoei', discount: 30, lastSeen: '2026-12-01T10:00:00.000Z' },
  ];
  const out = mergeUsed(prev, { olx: { ok: true, deals: [{ id: 'olx-2', store: 'olx', discount: 50 }] }, enjoei: { ok: false, deals: [] } }, now);
  assert.deepEqual(out.map((d) => d.id), ['olx-2', 'ej-1']);
  assert.equal(out[0].firstSeen, now);
});

test('enjoeiRating: lê a nota e trata o 204 (sem avaliação)', () => {
  assert.deepEqual(enjoeiRating(''), { rating: null, reviews: 0 });
  assert.deepEqual(enjoeiRating('{"ratings":{"score":4.7,"total":18}}'), { rating: 4.7, reviews: 18 });
  assert.deepEqual(enjoeiRating({ ratings: { score: 0, total: 0 } }), { rating: null, reviews: 0 });
});

test('enjoeiDetails: vendedor sem avaliação ou com nota baixa fica de fora', async () => {
  const summary = { 1: '', 2: '{"ratings":{"score":3.7,"total":3}}', 3: '{"ratings":{"score":5,"total":1}}', 4: '{"ratings":{"score":4.8,"total":12}}' };
  const get = async (url) => {
    const pid = url.match(/products\/(\d+)/)?.[1];
    if (pid) return { description: 'ok', seller_id: pid };
    if (url.includes('store_stats')) return { counters: { sold_products: 9 } };
    return summary[url.match(/stores\/(\d+)\/reviews/)[1]];
  };
  const deals = [1, 2, 3, 4].map((n) => ({ id: `ej-${n}`, seller: { name: 'x', path: null } }));
  const why = {};
  const out = await enjoeiDetails(deals, { get, sleep: async () => {}, log: () => {}, why });
  assert.deepEqual(out.map((d) => d.id), ['ej-4']);
  assert.deepEqual(out[0].seller, { name: 'x', path: null, sales: 9, rating: 4.8, reviews: 12 });
  assert.equal(why['vendedor sem avaliação boa'], 3);
});

test('collectUsed: searches started early (fetched) are judged against the history saved later', async () => {
  const it = olxItem(OLX_AD);
  let done;
  const fetched = new Promise((r) => (done = r));
  const hist = {};
  const browserHtml = () => assert.fail('must not search again');
  const pending = collectUsed({ browserHtml, get: browserHtml, log: () => {}, sleep: async () => {}, hist, today: TODAY, fetched });
  // today's new prices land in the history while the searches are still running (as in scrape.mjs main)
  Object.assign(hist, histWith('Placa de Vídeo Asus Dual GeForce RTX 3060 12GB', 2000));
  done([{ pool: [it], items: [it], ok: true, seen: 1, why: {} }, { pool: [], items: [], ok: true, seen: 0, why: {} }]);
  const r = await pending;
  assert.equal(r.olx.ok, true);
  assert.deepEqual(r.olx.deals.map((d) => [d.id, d.discount]), [['olx-123', 35]]);
  assert.equal(r.enjoei.deals.length, 0);
});
