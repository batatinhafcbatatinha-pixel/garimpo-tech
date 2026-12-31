// Validade: nenhuma oferta fica no ar sem confirmação recente. Todo item publicado leva `validUntil`;
// a coleta tira o que venceu e a página esconde o que vencer entre uma coleta e outra.
//
//   post (Telegram, Promobit) — conta da data do POST, não da última leitura: canal parado mostra o mesmo post por semanas
//   loja lida direto          — conta da última vez que a coleta viu o preço na loja
//   preço que não muda        — depois de DEAL_DAYS no mesmo preço, é o preço normal da loja, não oferta

const H = 3600e3;
export const DEAL_DAYS = +(process.env.DEAL_DAYS || 15);
export const POST_HOURS = +(process.env.POST_HOURS || 72);
// quanto tempo um preço visto na loja (ou um usado) vale sem ser visto de novo
export const SEEN_HOURS = +(process.env.SEEN_HOURS || 36);

const DIRECT_ID = /^(kb|az|pl|pc|tb)-/;
export const isDirect = (id) => DIRECT_ID.test(id || '');

// aceita "+00:00" e o "-0300" do Promobit; data ausente ou ilegível vira NaN
export const at = (s) => (s ? Date.parse(String(s).replace(/([+-]\d{2})(\d{2})$/, '$1:$2')) : NaN);
const orElse = (n, m) => (Number.isFinite(n) ? n : m);

// Último instante em que o item ainda pode aparecer. Sem data nenhuma: já venceu.
export function validUntil(d, kind, hours) {
  const seen = at(d.lastSeen || d.firstSeen);
  const post = orElse(at(d.postedAt), at(d.firstSeen));
  let t;
  if (kind === 'used') t = seen + SEEN_HOURS * H;
  else if (kind === 'post') t = post + hours * H;
  else if (isDirect(d.id)) t = Math.min(seen + SEEN_HOURS * H, at(d.firstSeen) + DEAL_DAYS * 24 * H);
  else t = post + POST_HOURS * H;
  t = Math.min(orElse(t, 0), orElse(at(d.expiresAt), Infinity));
  return new Date(t).toISOString();
}

// Põe a validade em cada item e tira os vencidos.
export function onlyFresh(list, kind, nowMs, hours) {
  return list.map((d) => ({ ...d, validUntil: validUntil(d, kind, hours) })).filter((d) => at(d.validUntil) > nowMs);
}

// Desde quando cada item de loja está no preço atual: { [id]: { price, since, last } }.
// Fica no deals.json mesmo para o que não aparece; senão, a oferta escondida por ser antiga
// voltaria como nova na coleta seguinte. Só uma queda de preço (mais de 3%) recomeça a contagem.
export function trackPrices(prev, deals, now) {
  const out = {};
  const old = { ...Object.fromEntries((prev.deals || []).filter((d) => isDirect(d.id)).map((d) => [d.id, { price: d.price, since: d.firstSeen, last: d.lastSeen }])), ...(prev.track || {}) };
  const cut = at(now) - 7 * 24 * H;
  for (const [id, t] of Object.entries(old)) if (at(t.last || t.since) >= cut) out[id] = t;
  for (const d of deals) {
    if (!isDirect(d.id)) continue;
    const t = out[d.id];
    const fresh = !t || d.price < t.price * 0.97;
    out[d.id] = { price: fresh ? d.price : Math.max(t.price, d.price), since: fresh ? now : t.since, last: now };
  }
  return out;
}
