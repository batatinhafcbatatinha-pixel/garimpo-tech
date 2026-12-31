import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.fetch = async () => { throw new Error('sem rede nos testes'); };
const { build, parseTelegramPost } = await import('../scraper/scrape.mjs');
const { recordPrice, addDays } = await import('../scraper/history.mjs');
const { enjoeiDetails } = await import('../scraper/used.mjs');
const { detectCategory } = await import('../scraper/classify.mjs');
const { staleItems } = await import('../scraper/check.mjs');

const NOW = '2026-12-31T12:00:00.000Z';
const ago = (days) => new Date(Date.parse(NOW) - days * 864e5).toISOString();
const item = (id, extra = {}) => ({
  id, store: 'kabum', title: `Mouse Gamer Steelseries Rival Branco ${id}`, brand: 'SteelSeries', category: 'mouse', specs: {},
  price: 250, oldPrice: 700, discount: 64, url: 'x', source: 'x', ...extra,
});
const run = (prev, deals, opts) => build(prev, { fonte: { ok: true, deals } }, NOW, opts).payload;
const ids = (l) => l.map((d) => d.id);

test('post de 34 dias relido hoje não volta para a lista', () => {
  const p = run({ deals: [item('tg-a-1', { firstSeen: ago(34), lastSeen: ago(1), postedAt: ago(34) })] },
    [item('tg-a-1', { postedAt: ago(34) }), item('tg-a-2', { postedAt: ago(1) }), item('pb-3', { postedAt: '2026-12-26T10:00:00-0300' })]);
  assert.deepEqual(ids(p.deals), ['tg-a-2']);
});

test('loja no mesmo preço há mais de 15 dias sai, e não volta como nova depois', () => {
  const prev = { deals: [item('kb-1', { firstSeen: ago(34), lastSeen: ago(1) })] };
  const p = run(prev, [item('kb-1'), item('kb-2')]);
  assert.deepEqual(ids(p.deals), ['kb-2']);
  const p2 = build(p, { fonte: { ok: true, deals: [item('kb-1')] } }, ago(-1), {}).payload;
  assert.equal(p2.deals.some((d) => d.id === 'kb-1'), false);
});

test('queda de preço de verdade recomeça a contagem', () => {
  const p = run({ deals: [item('kb-1', { firstSeen: ago(34), lastSeen: ago(1) })] }, [item('kb-1', { price: 200 })]);
  assert.equal(p.deals[0].firstSeen, NOW);
});

test('histórico: preço que já é o normal dos últimos 30 dias não é oferta', () => {
  const d = item('kb-9', { title: 'Processador AMD Ryzen 7 5700X', brand: 'AMD', category: 'cpu', specs: { modelo: '5700X' }, price: 500 });
  const hist = {};
  for (let i = 1; i <= 20; i++) recordPrice(hist, { key: 'cpu|amd|5700x', title: 't', category: 'cpu', store: 'kabum', price: 500 }, addDays('2026-12-31', -i));
  // vista há 10 dias: a contagem de 15 dias ainda não pegaria
  const p = run({ deals: [{ ...d, firstSeen: ago(10), lastSeen: ago(1) }] }, [d], { hist, ext: {} });
  assert.equal(p.deals.length, 0);
});

test('relâmpago: validade nunca passa do fim da promoção', () => {
  const ends = ago(-0.2);
  const p = run({ deals: [] }, [item('kb-1', { expiresAt: ends }), item('kb-2', { expiresAt: ago(0.1) })]);
  assert.deepEqual(p.deals.map((d) => [d.id, d.validUntil]), [['kb-1', ends]]);
});

test('radar e usados: antigos saem mesmo sem nova leitura', () => {
  const prev = {
    deals: [], radar: [item('tg-a-5', { radar: true, postedAt: ago(4), firstSeen: ago(1), lastSeen: ago(0) })],
    used: [{ ...item('olx-1'), store: 'olx', lastSeen: ago(2) }, { ...item('olx-2'), store: 'olx', lastSeen: ago(1) }],
  };
  const p = run(prev, []);
  assert.equal(p.radar.length, 0);
  assert.deepEqual(ids(p.used), ['olx-2']);
  assert.ok(p.used[0].validUntil > NOW);
});

test('Enjoei: anúncio já vendido sai mesmo com os detalhes guardados', async () => {
  const d = (n) => ({ id: `ej-${n}`, seller: { name: 'x', path: null } });
  const full = { desc: 'ok', seller: { sales: 9, rating: 5, reviews: 9 } };
  const get = async (u) => ({ fallback_pricing: { state: /products\/1\//.test(u) ? 'sold' : 'published' } });
  const out = await enjoeiDetails([d(1), d(2)], { get, sleep: async () => {}, log: () => {}, prev: new Map([['ej-1', full], ['ej-2', full]]) });
  assert.deepEqual(ids(out), ['ej-2']);
});

test('título vem da linha do produto, não da chamada em maiúsculas', () => {
  const d = parseTelegramPost('ABSURDO ESSE PREÇO NO MONITOR DA SAMSUNG\nMonitor Gamer Samsung Essential S3 24" 120Hz\nde 899,00 por 296,24\nhttps://meli.la/1KfoEKg', { channel: 'a', postId: 1, postedAt: NOW });
  assert.match(d.title, /^Monitor Gamer Samsung/);
});

test('carregador compatível com MacBook não é notebook', () => {
  assert.equal(detectCategory('UGREEN Carregador 65W USB C - Compatível com MacBook Pro/Air, iPhone'), null);
  assert.equal(detectCategory('Apple MacBook Air M4 16GB 256GB'), 'notebook');
});

test('trava de publicação reprova oferta velha e aprova a saída da coleta', () => {
  const bad = staleItems({ deals: [item('tg-a-1', { postedAt: ago(34) }), item('kb-1', { firstSeen: ago(34), lastSeen: NOW })], used: [{ id: 'olx-1' }] }, Date.parse(NOW));
  assert.equal(bad.length, 3);
  assert.equal(staleItems(run({ deals: [] }, [item('kb-1'), item('tg-a-2', { postedAt: ago(1) })]), Date.parse(NOW)).length, 0);
});
