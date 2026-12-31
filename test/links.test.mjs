import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mlPrice, amazonPrice, kabumPrice, sameProduct, isOver, checkLinks } from '../scraper/links.mjs';

const card = (name, now, before) => `<a class="poly-component__title">${name}</a>${before ? `<s aria-label="Antes: ${before} reais"></s>` : ''}<span aria-label="${before ? 'Agora: ' : ''}${now}"></span>`;

test('Mercado Livre: lê o preço do card do mesmo produto, não o do primeiro card', () => {
  const html = card('Console Playstation 5 Pro 2tb Branco Sony Bivolt Branco', '8999 reais') + card('Playstation 5 Edição Digital 825gb 1 Controle Branco Sony', '4369 reais com 5 centavos', 4599);
  assert.deepEqual(mlPrice(html, 'Playstation 5 Edição Digital 825GB 1 Controle Branco Sony'), { price: 4369.05 });
  assert.equal(mlPrice(html, 'Monitor Samsung Odyssey G5 27" 180Hz'), null);
});

test('mesmo produto: tamanho diferente não é o mesmo', () => {
  assert.equal(sameProduct('Smart TV 4K 85" LG QNED AI QNED70', 'Smart TV 4K 75&quot; LG QNED AI QNED70'), 0);
  assert.ok(sameProduct('Smart TV 4K 85" LG QNED AI QNED70', 'Smart TV 4K 85&quot; LG QNED AI QNED70') > 0.9);
});

test('Amazon e KaBuM: preço, esgotado e página que não prova nada', () => {
  assert.deepEqual(amazonPrice('<span id="productTitle">x</span><div id="corePrice_feature_div"><span class="a-offscreen">R$&nbsp;1.588,05</span>'), { price: 1588.05 });
  assert.deepEqual(amazonPrice('<span id="productTitle">x</span><div id="outOfStock">'), { gone: true });
  assert.equal(amazonPrice('<html>robô?</html>'), null);
  assert.deepEqual(kabumPrice({ attributes: { available: true, price_with_discount: 700, offer: { price_with_discount: 250 } } }), { price: 250 });
  assert.deepEqual(kabumPrice({ attributes: { available: false } }), { gone: true });
});

test('acabou só com prova: preço bem maior ou esgotado; cupom tem margem', () => {
  assert.equal(isOver({ price: 296 }, { price: 496 }), true);
  assert.equal(isOver({ price: 5776 }, { price: 6527 }), false);
  assert.equal(isOver({ price: 700, coupon: 'X10' }, { price: 1000 }), false);
  assert.equal(isOver({ price: 700 }, { gone: true }), true);
  assert.equal(isOver({ price: 700 }, null), false);
});

test('checkLinks: tira o que acabou; loja que recusa não derruba nada e é deixada de lado', async () => {
  const over = [];
  let ml = 0;
  const get = async (u) => {
    if (u.includes('meli')) { ml++; throw new Error('HTTP 403'); }
    return { attributes: { available: true, price: u.endsWith('/1') ? 900 : 100 } };
  };
  const kb = (n) => ({ id: `tg-k-${n}`, store: 'kabum', url: `https://www.kabum.com.br/produto/${n}`, price: 100, title: 'x' });
  const items = [kb(1), kb(2), ...[1, 2, 3, 4, 5].map((n) => ({ id: `tg-m-${n}`, store: 'mercadolivre', url: 'https://meli.la/x', price: 1, title: 'x' }))];
  await checkLinks(items, { get, over: (id) => over.push(id), log: () => {}, pause: 0 });
  assert.deepEqual(over, ['tg-k-1']);
  assert.equal(ml, 3);
});
