// Confere na própria loja o preço dos posts (Telegram e Promobit não avisam quando a oferta acaba).
// Só tira quando há prova: produto esgotado, ou o mesmo produto bem mais caro agora. Link que não abre,
// página que não mostra o produto ou preço com cupom não provam nada, e o item fica até vencer.
//
//   Mercado Livre — página do link do post (os cards trazem título e preço)
//   Amazon        — página do produto, no Chrome headless (o fetch é recusado)
//   KaBuM         — API pública do catálogo
//   Shopee, Magalu e outras não mostram o preço sem login ou recusam o acesso.

import { strip, detectCategory } from './classify.mjs';

export const RAISED = 1.15; // 15% mais caro que o anunciado: acabou (margem para cupom que o post não citou)
export const RAISED_COUPON = 1.6; // post com cupom: o preço da página é sem ele

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');
const words = (s) => new Set(strip(unescape(s)).split(/[^a-z0-9]+/).filter((w) => w.length > 1));
const num = (s) => +String(s || '').replace(/[^\d,]/g, '').replace(',', '.');

// mesmo produto: a maior parte das palavras do post está no card e nenhum tamanho/capacidade contradiz
export function sameProduct(post, card) {
  const a = words(post), b = words(card);
  if (!a.size || detectCategory(post) !== detectCategory(unescape(card))) return 0;
  // só diferença de número com unidade reprova ("75" x 85", 1tb x 2tb); número que falta num dos lados, não
  const units = (s) => Object.fromEntries([...strip(unescape(s)).matchAll(/(\d+(?:[.,]\d+)?) ?(gb|tb|hz|"|''|pol|w)(?![a-z])/g)].map((m) => [m[2].replace(/''|pol/, '"'), m[1]]));
  const ua = units(post), ub = units(card);
  if (Object.keys(ua).length === Object.keys(ub).length && Object.keys(ua).some((k) => ub[k] && ub[k] !== ua[k])) return 0;
  const score = [...a].filter((w) => b.has(w)).length / a.size;
  return score >= 0.6 ? score : 0;
}

export function mlPrice(html, title) {
  let best = null;
  for (const c of html.split('poly-component__title').slice(1, 9)) {
    const name = /^[^>]*>([^<]+)</.exec(c)?.[1];
    if (!name) continue;
    const labels = [...c.slice(0, 7000).matchAll(/aria-label="((?:Agora: )?)([\d.]+) reais(?: com (\d+) centavos)?"/g)];
    const now = labels.find((m) => m[1]) || labels[0];
    const score = sameProduct(title, name);
    if (now && score > (best?.score || 0)) best = { score, price: +now[2].replace(/\./g, '') + (+now[3] || 0) / 100 };
  }
  return best ? { price: best.price } : null;
}

export function amazonPrice(html) {
  if (!html.includes('id="productTitle"')) return null;
  const at = html.search(/id="(corePriceDisplay_desktop_feature_div|corePrice_feature_div|apex_desktop)"/);
  const price = at < 0 ? 0 : num(/class="a-offscreen">\s*R\$(?:&nbsp;|\s)*([\d.]+,\d{2})/.exec(html.slice(at, at + 6000))?.[1]);
  if (price > 0) return { price };
  return /id="outOfStock"/.test(html) ? { gone: true } : null;
}

export function kabumPrice(j) {
  const a = j?.attributes;
  if (!a) return null;
  if (a.available === false) return { gone: true };
  const price = +(a.offer?.price_with_discount || a.price_with_discount || a.price);
  return price > 0 ? { price } : null;
}

// true: a oferta acabou
export function isOver(d, now) {
  if (!now) return false;
  return !!now.gone || now.price > d.price * (d.coupon ? RAISED_COUPON : RAISED);
}

// Confere os itens e chama over(id) para os que acabaram. Um de cada vez por loja, com pausa;
// loja que falhar 3 vezes seguidas é deixada de lado nesta coleta.
export async function checkLinks(items, { get, browserHtml, over, log = console.log, limit = 15, maxMs = 90000, pause = 1500 }) {
  const readers = {
    mercadolivre: async (d) => mlPrice(await get(d.url, { tries: 1 }), d.title),
    amazon: async (d) => browserHtml && amazonPrice(await browserHtml(d.url, { ok: (h) => h.includes('id="productTitle"'), tries: 1, js: false })),
    kabum: async (d) => {
      const id = /kabum\.com\.br\/produto\/(\d+)/.exec(d.url)?.[1];
      return id && kabumPrice(await get(`https://servicespub.prod.api.aws.grupokabum.com.br/catalog/v2/products/${id}`, { json: true, tries: 1, headers: { accept: 'application/json' } }));
    },
  };
  const end = Date.now() + maxMs;
  let read = 0, ended = 0;
  await Promise.all(
    Object.entries(readers).map(async ([store, reader]) => {
      let fails = 0;
      // link do Promobit leva à página do Promobit, não à da loja
      for (const d of items.filter((d) => d.store === store && !/promobit\.com\.br/.test(d.url)).slice(0, limit)) {
        if (Date.now() > end || fails >= 3) break;
        try {
          const now = await reader(d);
          fails = 0;
          if (now) read++;
          if (isOver(d, now)) {
            ended++;
            over(d.id);
            log(`acabou: ${d.title.slice(0, 60)} (${now.gone ? 'esgotado' : `R$ ${d.price} → R$ ${now.price}`})`);
          }
        } catch (e) {
          fails++;
          log(`conferir ${store}`, e.message);
        }
        await new Promise((r) => setTimeout(r, pause));
      }
    })
  );
  log(`links: ${read} preços conferidos na loja, ${ended} ofertas acabaram`);
  return { read, ended };
}
