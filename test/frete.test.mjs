import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseKabum, parseOlx, parseAmazon, quote, normCep, validCep } from '../scraper/frete.mjs';

test('CEP: aceita com ou sem hífen, exige 8 números', () => {
  assert.equal(normCep('01310-100'), '01310100');
  assert.ok(validCep('01310-100'));
  assert.equal(validCep('0131010'), false);
});

test('parseKabum lê todas as entregas da cotação', () => {
  const j = { quotes: [{ deliveries: [
    { name: 'Entrega Econômica', price: 11.73, expected_arrival_date: 'até quinta-feira (10/12/2026)' },
    { name: 'Entrega Agendada', price: 11.73, max_days: 35 },
  ] }] };
  assert.deepEqual(parseKabum(j), [
    { name: 'Entrega Econômica', price: 11.73, eta: 'até quinta-feira (10/12/2026)' },
    { name: 'Entrega Agendada', price: 11.73, eta: 'até 35 dias' },
  ]);
});

test('parseOlx: retirada em mãos marcada, preço do rótulo, prazo em dias úteis', () => {
  const j = { deliveryOptions: [
    { type: 'IN_HANDS', dueDate: 0, company: { name: 'Retirar' }, price: { label: 'R$ 0,00', raw: 0 } },
    { type: 'FLASH', dueDate: 1, company: { name: 'Flash' }, price: { label: 'R$ 72,57', raw: 7257 } },
    { type: 'STANDARD', dueDate: 9, company: { name: 'Padrão' }, price: { raw: 529 } },
  ] };
  assert.deepEqual(parseOlx(j), [
    { name: 'Retirar em mãos (combinar)', price: 0, eta: null, pickup: true },
    { name: 'Flash', price: 72.57, eta: 'até 1 dia útil', pickup: false },
    { name: 'Padrão', price: 5.29, eta: 'até 9 dias úteis', pickup: false },
  ]);
});

test('parseAmazon: valor e prazo do bloco de entrega', () => {
  assert.deepEqual(parseAmazon('Entrega R$ 8,17 10 - 11 de Dezembro. Se pedir dentro de 13 hrs 50 mins.'), [
    { name: 'Entrega', price: 8.17, eta: '10 - 11 de Dezembro' },
  ]);
  assert.equal(parseAmazon('Entrega GRÁTIS: terça-feira, 15 de Dezembro.')[0].price, 0);
  assert.deepEqual(parseAmazon('Indisponível'), []);
});

test('quote: loja sem cálculo responde "ver na loja" sem abrir navegador; frete grátis conhecido passa', async () => {
  const r = await quote({ id: 'pc-1', store: 'pichau', price: 100, url: 'https://www.pichau.com.br/x' }, '01310100');
  assert.equal(r.ok, false);
  assert.ok(r.unsupported);
  const e = await quote({ id: 'ej-1', store: 'enjoei', price: 100, url: 'https://www.enjoei.com.br/p/x', shipping: 'free' }, '01310100');
  assert.equal(e.ok, true);
  assert.equal(e.cheapest.price, 0);
  assert.equal((await quote({ id: 'kb-1', store: 'kabum', url: 'https://www.kabum.com.br/produto/1' }, '123')).ok, false);
});
