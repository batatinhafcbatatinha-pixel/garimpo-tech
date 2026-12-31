// Trava antes de publicar: relê o deals.json pronto e falha se houver oferta velha.
// Regras escritas à parte das de fresh.mjs, de propósito: se alguém quebrar lá, isto aqui pega.
//   node scraper/check.mjs [arquivo]

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// idade máxima em dias, por lista
const MAX_POST = { deals: 3, radar: 2, coupons: 2, streaming: 7 };
const MAX_ON_SALE = 15;
const MAX_UNSEEN = 1.5;

export function staleItems(j, nowMs = Date.now()) {
  const days = (s) => (nowMs - Date.parse(String(s).replace(/([+-]\d{2})(\d{2})$/, '$1:$2'))) / 864e5;
  const over = (s, max) => !(days(s) <= max + 0.05); // data ilegível também reprova
  const bad = [];
  for (const list of ['deals', 'radar', 'coupons', 'streaming', 'used'])
    for (const d of j[list] || []) {
      let why = null;
      if (d.expiresAt && days(d.expiresAt) > 0) why = 'promoção já acabou';
      else if (list === 'used') why = over(d.lastSeen, MAX_UNSEEN) ? 'anúncio não foi visto de novo' : null;
      else if (/^(kb|az|pl|pc|tb)-/.test(d.id)) {
        if (over(d.lastSeen, MAX_UNSEEN)) why = 'preço não foi visto de novo';
        else if (over(d.firstSeen, MAX_ON_SALE)) why = 'mesmo preço há tempo demais';
      } else if (over(d.postedAt || d.firstSeen, MAX_POST[list])) why = 'post antigo';
      if (why) bad.push({ list, id: d.id, title: d.title, why });
    }
  return bad;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const j = JSON.parse(await readFile(process.argv[2] || fileURLToPath(new URL('../data/deals.json', import.meta.url)), 'utf8'));
  const bad = staleItems(j);
  for (const b of bad) console.log(`VELHA [${b.list}] ${b.id}: ${b.why} — ${b.title}`);
  console.log(bad.length ? `${bad.length} itens velhos: não publicar` : 'nenhuma oferta velha');
  process.exitCode = bad.length ? 1 : 0;
}
