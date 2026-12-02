import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectCategory, detectBrand, extractSpecs, detectStreaming, streamingPeriod, modelKey } from '../scraper/classify.mjs';

process.env.DATA_FILE ||= '';
const S = await import('../scraper/scrape.mjs');

const tv = (title) => {
  const category = detectCategory(title);
  return { category, brand: category && detectBrand(category, title), specs: category && extractSpecs(category, title) };
};

test('TV: categoria, marca e tags de resolução, Hz, painel e sistema', () => {
  assert.deepEqual(tv('Smart TV Samsung Neo QLED 65" 4K 120Hz Tizen QN65QN90D'), {
    category: 'tv',
    brand: 'Samsung',
    specs: { polegadas: 65, resolucao: '4K UHD', hz: 120, painel: 'Neo QLED (Mini LED)', sistema: 'Tizen' },
  });
  assert.deepEqual(tv('TCL 65C755 QD-Mini LED 144Hz Google TV 65 Polegadas').specs, { polegadas: 65, hz: 144, painel: 'Mini LED', sistema: 'Google TV' });
  assert.deepEqual(tv('Smart TV LG 55" 4K UHD 55UN85CBPSA HDR10 webOS').specs, { polegadas: 55, resolucao: '4K UHD', sistema: 'webOS' });
  assert.equal(tv('Televisor Sony Bravia 7 55 4K Mini LED Google TV').brand, 'Sony');
  assert.equal(tv('Smart TV 43 Full HD TCL S5400 Android TV').specs.resolucao, 'Full HD');
  assert.equal(tv('Smart TV LG OLED evo 77" 8K').specs.resolucao, '8K');
});

test('TV: só LG, Samsung, Sony e TCL; acessório não é TV', () => {
  assert.equal(tv('Smart Tv Semp 50 Led Full Hd Tv 50s42r').brand, null);
  assert.equal(tv('Smart TV Philco 50 4K').brand, null);
  assert.equal(detectCategory('Suporte para TV 32 a 75 polegadas'), null);
  assert.equal(detectCategory('Fire TV Stick Amazon com Alexa'), null);
  assert.notEqual(detectCategory('Controle remoto para Smart TV Samsung'), 'tv');
  assert.equal(detectCategory('Monitor Samsung Smart M7 32 4K'), 'monitor');
});

test('TV: o código do modelo entra no histórico de preços', () => {
  const title = 'Smart TV LG 55" 4K UHD 55UN85CBPSA HDR10 webOS';
  assert.equal(modelKey({ title, ...tv(title) }), 'tv|lg|55un85cbpsa');
});

test('streaming: serviço e período da cobrança', () => {
  const t1 = 'Economize com Disney+ Padrão Anual por R$ 33,99mês com Full HD';
  assert.equal(detectStreaming(t1), 'Disney+');
  assert.equal(streamingPeriod(t1, t1.indexOf('R$')), 'mês'); // anual cobrado por mês
  assert.equal(detectStreaming('Uol Play + HBO Max Anual por R$ 22,90mês'), 'Max');
  assert.equal(detectStreaming('Amazon Prime Video por R$ 19,90mês'), 'Prime Video');
  assert.equal(streamingPeriod('Max Anual R$ 239,90'), 'ano');
  assert.equal(streamingPeriod('Spotify Premium 3 meses grátis'), '3 meses');
});

test('streaming: produto físico e post de produto com "Prime" não contam', () => {
  assert.equal(detectStreaming('Grand Theft Auto VI - Soundtrack - CD'), null);
  assert.equal(detectStreaming('Fire TV Stick com Prime Video 3 meses grátis'), null);
  assert.equal(detectStreaming('Air Fryer Mondial exclusivo membros Amazon Prime R$ 299'), null);
  assert.equal(detectStreaming('Prime Day: Netflix? não, ofertas'), null);
});

test('post de streaming do Telegram vai para a lista de streaming do build', () => {
  S.STREAMING.clear();
  const meta = { channel: 'canal', postId: 77, postedAt: new Date().toISOString(), image: null };
  const d = S.parseTelegramPost('🎬 Netflix Padrão com anúncios\nde R$ 20,90 por R$ 9,90/mês nos 3 primeiros meses\nhttps://www.netflix.com/br/', meta);
  assert.equal(d, undefined); // não é oferta de hardware
  const { payload } = S.build({ deals: [] }, {}, new Date().toISOString());
  assert.equal(payload.streaming.length, 1);
  const x = payload.streaming[0];
  assert.equal(x.service, 'Netflix');
  assert.equal(x.price, 9.9);
  assert.equal(x.oldPrice, 20.9);
  assert.equal(x.discount, 53);
  assert.equal(x.period, 'mês');
  assert.equal(x.url, 'https://www.netflix.com/br/');
  S.STREAMING.clear();
});

test('streaming anterior continua até 7 dias; expirado sai', () => {
  S.STREAMING.clear();
  const now = new Date();
  const old = (h) => new Date(now - h * 3600e3).toISOString();
  const prev = {
    deals: [],
    streaming: [
      { id: 'pb-1', service: 'Max', title: 'Max', price: 19.9, postedAt: old(24) },
      { id: 'pb-2', service: 'Max', title: 'Max', price: 19.9, postedAt: old(200) },
      { id: 'pb-3', service: 'Spotify', title: 'Spotify', price: 0, postedAt: old(1) },
    ],
  };
  S.EXPIRED_IDS.add('pb-3');
  const { payload } = S.build(prev, {}, now.toISOString());
  assert.deepEqual(payload.streaming.map((x) => x.id), ['pb-1']);
  S.EXPIRED_IDS.delete('pb-3');
});

test('post de hardware que cita streaming continua sendo hardware', () => {
  S.STREAMING.clear();
  const meta = { channel: 'canal', postId: 78, postedAt: new Date().toISOString(), image: null };
  const d = S.parseTelegramPost('Smart TV Samsung 55" 4K Crystal UHD Tizen com Netflix\nR$ 1.899\nhttps://www.amazon.com.br/dp/B0ABCDEFGH', meta);
  assert.equal(d?.category, 'tv');
  assert.equal(S.STREAMING.size, 0);
});

test('streaming: preço mensal durante a promoção ("50% OFF por 12 meses")', async () => {
  const { streamingDuration } = await import('../scraper/classify.mjs');
  const txt = 'HBO Max com 50% OFF por 12 meses\n\n Plano Básico: De R$29,90 por R$14,90\n2 telas, Full HD e anúncios';
  assert.equal(streamingPeriod(txt, txt.indexOf('R$14')), 'mês');
  assert.equal(streamingDuration(txt), '12 meses');
  assert.equal(streamingDuration('Spotify Premium 3 meses grátis'), '3 meses');
  assert.equal(streamingDuration('Netflix por R$ 20,90/mês'), null);
});

test('streaming: plano de internet ou celular com streaming incluso não conta', () => {
  assert.equal(detectStreaming('Vivo Fibra 600 Mega por R$ 100mês + Disney Plus grátis por 1 ano!'), null);
  assert.equal(detectStreaming('R$ 99,99mês: Giga+ Fibra 600 Mega com Globoplay Padrão com Anúncios INCLUSO!'), null);
  assert.equal(detectStreaming('Claro Pós 50GB com Netflix incluso por R$ 99/mês'), null);
});

test('streaming: a mesma promoção em dois canais aparece uma vez', () => {
  S.STREAMING.clear();
  const txt = 'HBO Max com 50% OFF por 12 meses\n\n Plano Básico: De R$29,90 por R$14,90\n\n https://www.hbomax.com/br/pt ';
  const t = Date.now();
  S.parseTelegramPost(txt, { channel: 'EconoMister', postId: 1, postedAt: new Date(t - 60000).toISOString() });
  S.parseTelegramPost(txt, { channel: 'LinksBrazil', postId: 2, postedAt: new Date(t).toISOString() });
  const { payload } = S.build({ deals: [] }, {}, new Date(t).toISOString());
  assert.equal(payload.streaming.length, 1);
  const x = payload.streaming[0];
  assert.equal(x.via, '@EconoMister');
  assert.deepEqual([x.price, x.oldPrice, x.period, x.duration], [14.9, 29.9, 'mês', '12 meses']);
  S.STREAMING.clear();
});
