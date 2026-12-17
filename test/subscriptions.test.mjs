import test from 'node:test';
import assert from 'node:assert/strict';
import { detectStreaming, streamingPeriod, streamingDuration } from '../scraper/classify.mjs';
import { STREAMING, parseTelegramPost, fromPromobitOffer, build } from '../scraper/scrape.mjs';

test('assinaturas: diferencia serviços, jogos avulsos e hardware', () => {
  for (const [title, service] of [
    ['Xbox Game Pass Ultimate 3 meses', 'Xbox Game Pass'],
    ['PC GamePass R$ 29,90', 'Xbox Game Pass'],
    ['EA Play Pro por R$ 59,90', 'EA Play'],
    ['Rockstar Games GTA+ 1 mês', 'GTA+'],
    ['Assinatura GTA Plus para PS5', 'GTA+'],
    ['PS Plus Extra 12 meses', 'PlayStation Plus'],
    ['Nintendo Switch Online + Pacote adicional', 'Nintendo Switch Online'],
    ['Ubisoft+ Premium', 'Ubisoft+'],
    ['ChatGPT Plus 30 dias', 'ChatGPT'],
    ['Claude Pro por R$ 39', 'Claude'],
    ['Google AI Pro com Gemini e 2 TB', 'Google AI'],
    ['Perplexity Pro 1 ano grátis', 'Perplexity'],
    ['GitHub Copilot Pro', 'GitHub Copilot'],
    ['Microsoft 365 Family 12 meses', 'Microsoft 365'],
    ['Google One 100 GB por mês', 'Google One'],
    ['Adobe Creative Cloud anual', 'Adobe Creative Cloud'],
    ['Canva Pro 1 mês grátis', 'Canva'],
  ]) assert.equal(detectStreaming(title), service, title);
  for (const title of [
    'Rockstar Games GTA V Premium Edition grátis', 'EA Sports FC 26 grátis',
    'Jogo GTA V + GTA Online grátis', 'Console Xbox Series S + Game Pass 3 meses',
    'Notebook Lenovo com 3 meses de Game Pass', 'Controle Xbox + Game Pass',
    'Curso de ChatGPT Plus grátis', 'Licença vitalícia Office 2024',
    'Vivo Fibra com ChatGPT Plus por R$ 120/mês', 'Conta compartilhada Game Pass Ultimate',
    'Smartphone Samsung Galaxy com Gemini Advanced 6 meses grátis',
  ]) assert.equal(detectStreaming(title), null, title);
});

test('assinaturas: pacote, mensalidade promocional e teste gratuito', () => {
  assert.equal(streamingPeriod('Disney+ Premium Anual por 12x de R$48,99'), 'mês');
  assert.equal(streamingPeriod('Microsoft 365 anual por R$ 179'), 'ano');
  assert.equal(streamingPeriod('EA Play 1 mês por R$ 5'), 'mês');
  assert.equal(streamingPeriod('GTA+ 30 dias por R$ 20'), '30 dias');
  assert.equal(streamingPeriod('Game Pass por 3 meses por R$ 80'), '3 meses');
  assert.equal(streamingPeriod('Game Pass por R$ 10/mês por 3 meses'), 'mês');
  assert.equal(streamingDuration('ChatGPT Plus 1 mês grátis'), '1 mês');
  assert.equal(streamingDuration('EA Play 14 dias grátis'), '14 dias');
  assert.equal(streamingDuration('Perplexity Pro 1 ano grátis'), '12 meses');
});

test('Telegram e Promobit alimentam os grupos sem inventar gratuidade ou duplicar duração', () => {
  STREAMING.clear();
  const now = new Date().toISOString();
  const post = (postId, text) => parseTelegramPost(text + '\nhttps://example.org/oferta', { channel:'test', postedAt:now, postId });
  post(1, 'Nintendo Switch Online 12 meses\nde R$ 120 por R$ 60');
  post(2, 'ChatGPT Plus 30 dias grátis');
  post(3, 'Xbox Game Pass Ultimate por 3 meses por R$ 80');
  post(4, 'Curso de ChatGPT Plus grátis');
  const offer = {offerId:12, offerSlug:'office', offerTitle:'Microsoft 365 Personal anual', offerPrice:79, offerPublished:now, offerStatusName:'APPROVED'};
  fromPromobitOffer(offer);
  fromPromobitOffer({...offer, offerId:13, offerPrice:0.01, offerTitle:'EA Play com 20% OFF'});
  fromPromobitOffer({...offer, offerId:14, offerPrice:0, offerTitle:'1 Mês Grátis de Google Play Pass', offerStatusName:'RECENTS'});
  const {payload} = build({deals:[]}, {}, now);
  const by = Object.fromEntries(payload.streaming.map(x => [x.service,x]));
  assert.equal(payload.streaming.length,5);
  assert.deepEqual([by['Nintendo Switch Online'].group,by['Nintendo Switch Online'].discount],['games',50]);
  assert.deepEqual([by.ChatGPT.group,by.ChatGPT.price,by.ChatGPT.duration],['ai',0,'30 dias']);
  assert.equal(by['Microsoft 365'].group,'software');
  assert.equal(by['Google Play Pass'].group,'games');
  assert.equal(by['Xbox Game Pass'].period,'3 meses');
  assert.equal(by['Xbox Game Pass'].duration,null);
  STREAMING.clear();
});
