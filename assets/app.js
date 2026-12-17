// Garimpo — front-end (vanilla JS, sem build)

const DATA_URL = 'data/deals.json';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const brl = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brl0 = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ------------------------------------------------------------------ catálogo
const STORES = {
  amazon: { name: 'Amazon', c: '#ff9900' },
  kabum: { name: 'KaBuM!', c: '#ff6500' },
  pichau: { name: 'Pichau', c: '#e3262f' },
  terabyte: { name: 'Terabyte', c: '#25a8e0' },
  patoloco: { name: 'Pato Loco', c: '#ffc61a' },
  gk: { name: 'GK Informática', c: '#22c55e' },
  magalu: { name: 'Magalu', c: '#0086ff' },
  mercadolivre: { name: 'Mercado Livre', c: '#ffe600' },
  shopee: { name: 'Shopee', c: '#ee4d2d' },
  aliexpress: { name: 'AliExpress', c: '#ff4747' },
  olx: { name: 'OLX', c: '#8a2be2', used: true },
  enjoei: { name: 'Enjoei', c: '#f05b78', used: true },
};

const ICON = {
  all: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  gpu: '<rect x="2" y="6" width="20" height="11" rx="2"/><circle cx="9" cy="11.5" r="3"/><circle cx="16" cy="11.5" r="2"/><path d="M5 17v3M9 17v3"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  notebook: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9H4z"/><path d="M2 19h20l-2-4H4z"/>',
  ssd: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11h6M7 13.5h4M17 10v4"/>',
  ram: '<path d="M3 7h18v8H3z"/><path d="M6 15v3M10 15v3M14 15v3M18 15v3M7 10h2M11 10h2M15 10h2"/>',
  mobo: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="6" height="6" rx="1"/><path d="M16 7v4M16 14h2M7 17h10"/>',
  periferico: '<path d="M7 7h10a5 5 0 0 1 5 5v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a5 5 0 0 1 5-5z"/><path d="M7 10v3M5.5 11.5h3M16 11h.01M18 13h.01"/>',
  console: '<rect x="3" y="4" width="8" height="16" rx="2"/><path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5z"/><path d="M7 8v3M5.5 9.5h3M17.5 14h.01"/>',
  teclado: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
  fone: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="2" y="14" width="5" height="7" rx="1.5"/><rect x="17" y="14" width="5" height="7" rx="1.5"/>',
  cooler: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.5"/><path d="M12 10.5C12 7 13.5 5 16 5M13.5 12c3.5 0 5.5 1.5 5.5 4M12 13.5c0 3.5-1.5 5.5-4 5.5M10.5 12C7 12 5 10.5 5 8"/>',
  gabinete: '<rect x="6" y="2" width="12" height="20" rx="2"/><circle cx="12" cy="14" r="3"/><path d="M9 6h6"/>',
  fonte: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="8" cy="12" r="3"/><path d="M13 13l2-4v3h2l-2 4v-3z"/>',
  tv: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M7 21h10M9 18v3M15 18v3"/>',
};

const SUB_GROUPS = { all: 'Todas', games: 'Jogos', ai: 'IA', software: 'Software e empresas', streaming: 'Streaming' };
const SERVICE_ALIASES = { 'GTA+': 'Rockstar Games GTA Plus', 'Xbox Game Pass': 'Microsoft GamePass', 'PlayStation Plus': 'PS Plus PS+', 'ChatGPT': 'OpenAI', 'Google AI': 'Gemini', Claude: 'Anthropic', 'EA Play': 'Electronic Arts' };

const SERVICES = {
  'Xbox Game Pass': '#20a440', 'EA Play': '#ff4747', 'GTA+': '#ffb300', 'PlayStation Plus': '#ffcf32',
  'Nintendo Switch Online': '#e60012', 'Ubisoft+': '#268aff', 'GeForce NOW': '#76b900',
  ChatGPT: '#10a37f', Claude: '#d97757', 'Google AI': '#4285f4', Perplexity: '#20b8cd',
  'Microsoft 365': '#ff6939', Canva: '#00c4cc', 'Adobe Creative Cloud': '#ff3030',
  Netflix: '#e50914', 'Disney+': '#113ccf', Max: '#002be7', 'Prime Video': '#00a8e1', Globoplay: '#fb0234',
  'Paramount+': '#0064ff', 'Apple TV+': '#a1a1aa', 'Apple Music': '#fa243c', Crunchyroll: '#f47521', Spotify: '#1db954',
  'YouTube Premium': '#ff0033', Deezer: '#a238ff', 'Amazon Music': '#25d1da', Tidal: '#d4d4d8', Mubi: '#71717a',
  Telecine: '#d4af37', Premiere: '#16a34a', DAZN: '#f8f8f8', 'Discovery+': '#2175d9', 'UOL Play': '#f5a400',
};

const CATS = [
  { id: 'all', label: 'Tudo' },
  { id: 'gpu', label: 'Placas de vídeo', short: 'GPU' },
  { id: 'cpu', label: 'Processadores', short: 'CPU' },
  { id: 'monitor', label: 'Monitores', short: 'Monitor' },
  { id: 'tv', label: 'TVs', short: 'TV' },
  { id: 'notebook', label: 'Notebooks', short: 'Notebook' },
  { id: 'ssd', label: 'SSD', short: 'SSD' },
  { id: 'ram', label: 'Memória RAM', short: 'RAM' },
  { id: 'mobo', label: 'Placas-mãe', short: 'Placa-mãe' },
  { id: 'fonte', label: 'Fontes', short: 'Fonte' },
  { id: 'gabinete', label: 'Gabinetes', short: 'Gabinete' },
  { id: 'cooler', label: 'Coolers', short: 'Cooler' },
  { id: 'console', label: 'Videogames', short: 'Videogame' },
  { id: 'periferico', label: 'Controles', short: 'Controle' },
  { id: 'teclado', label: 'Teclados', short: 'Teclado' },
  { id: 'mouse', label: 'Mouses', short: 'Mouse' },
  { id: 'fone', label: 'Fones e headsets', short: 'Fone' },
];
const catLabel = (id) => CATS.find((c) => c.id === id)?.label || id;

const gb = (v) => (v >= 1000 ? `${+(v / 1024).toFixed(1)} TB` : `${v} GB`);
const inchBucket = (v) => (v <= 24 ? 'até 24"' : v <= 27 ? '25–27"' : v <= 32 ? '28–32"' : '34" ou mais');
const tvInch = (v) => (v <= 43 ? 'até 43"' : v <= 55 ? '50–55"' : v <= 65 ? '58–65"' : '70" ou mais');
const tvHz = (v) => (v < 100 ? '60 Hz' : v < 144 ? '100–120 Hz' : '144 Hz+');
const hzBucket = (v) => (v < 100 ? '60–75 Hz' : v < 144 ? '100–120 Hz' : v < 200 ? '144–180 Hz' : v < 300 ? '200–280 Hz' : '300 Hz+');
const order = (list) => (a, b) => list.indexOf(a) - list.indexOf(b);
// m2: número de slots (ficha técnica) ou 'Sim' (o título só diz que tem M.2/NVMe)
const m2Bucket = (v) => (v === 'Sim' ? 'Tem M.2' : v >= 3 ? '3 ou mais' : v == 2 ? '2 slots' : v == 1 ? '1 slot' : null);

// Filtros específicos de cada categoria: [chave, rótulo, formatação/bucket, ordenação]
const FACETS = {
  gpu: [
    ['fabricante', 'Chip'],
    ['serie', 'Série'],
    ['chip', 'Modelo'],
    ['vram', 'Memória (VRAM)', gb, 'num'],
    ['memoria', 'Tipo de memória'],
    ['pcie', 'Interface PCIe'],
  ],
  cpu: [
    ['fabricante', 'Fabricante'],
    ['linha', 'Linha'],
    ['socket', 'Soquete'],
    ['x3d', '3D V-Cache', (v) => (v === 'Sim' ? 'Só X3D' : v)],
    ['pcie', 'PCIe'],
  ],
  monitor: [
    ['polegadas', 'Tamanho', inchBucket, order(['até 24"', '25–27"', '28–32"', '34" ou mais'])],
    ['resolucao', 'Resolução', null, order(['HD', 'Full HD', 'UltraWide FHD', 'QHD 1440p', 'UltraWide QHD', '4K UHD', '5K'])],
    ['hz', 'Taxa de atualização', hzBucket, order(['60–75 Hz', '100–120 Hz', '144–180 Hz', '200–280 Hz', '300 Hz+'])],
    ['painel', 'Tipo de tela'],
    ['curvo', 'Formato'],
  ],
  tv: [
    ['polegadas', 'Tamanho', tvInch, order(['até 43"', '50–55"', '58–65"', '70" ou mais'])],
    ['resolucao', 'Resolução', null, order(['HD', 'Full HD', '4K UHD', '8K'])],
    ['hz', 'Taxa de atualização', tvHz, order(['60 Hz', '100–120 Hz', '144 Hz+'])],
    ['painel', 'Tipo de tela'],
    ['sistema', 'Sistema'],
  ],
  notebook: [
    ['ram', 'Memória RAM', gb, 'num'],
    ['armazenamento', 'Armazenamento', gb, 'num'],
    ['processador', 'Processador'],
    ['dedicada', 'Placa de vídeo'],
    ['gpu', 'GPU'],
    ['hz', 'Tela (Hz)', (v) => `${v} Hz`, 'num'],
    ['tela', 'Tamanho da tela', (v) => `${v}"`, 'num'],
  ],
  ssd: [
    ['capacidade', 'Capacidade', gb, 'num'],
    ['interface', 'Interface'],
    ['geracao', 'Geração PCIe'],
  ],
  ram: [
    ['capacidade', 'Capacidade', gb, 'num'],
    ['tipo', 'Tipo'],
    ['frequencia', 'Frequência', (v) => `${v} MHz`, 'num'],
    ['uso', 'Uso'],
    ['kit', 'Formato'],
  ],
  mobo: [
    ['plataforma', 'Plataforma'],
    ['chipset', 'Chipset'],
    ['ddr', 'Memória'],
    ['formato', 'Formato'],
    ['pcie', 'PCIe (slot da placa de vídeo)'],
    ['pcie16', 'Slots PCIe x16', (v) => (v >= 2 ? '2 ou mais (multi-GPU)' : '1 slot'), 'num'],
    ['m2', 'Slots M.2 (NVMe)', m2Bucket, order(['Tem M.2', '1 slot', '2 slots', '3 ou mais'])],
    ['wifi', 'Wi-Fi'],
  ],
  periferico: [
    ['conexao', 'Conexão'],
    ['plataforma', 'Plataforma'],
  ],
  console: [
    ['plataforma', 'Plataforma'],
    ['modelo', 'Modelo'],
    ['midia', 'Mídia'],
    ['armazenamento', 'Armazenamento', gb, 'num'],
  ],
  teclado: [
    ['conexao', 'Conexão'],
    ['switch', 'Tipo de tecla'],
    ['formato', 'Tamanho', null, order(['Full size', 'TKL', '75%', '65%', '60%'])],
    ['layout', 'Layout'],
  ],
  mouse: [
    ['conexao', 'Conexão'],
    ['dpi', 'DPI máximo', (v) => (v < 10000 ? 'até 10 mil' : v < 26000 ? '10–25 mil' : '26 mil ou mais'), order(['até 10 mil', '10–25 mil', '26 mil ou mais'])],
    ['peso', 'Peso', (v) => (v < 70 ? 'até 69 g (ultraleve)' : v < 100 ? '70–99 g' : '100 g ou mais'), order(['até 69 g (ultraleve)', '70–99 g', '100 g ou mais'])],
  ],
  fone: [
    ['tipo', 'Tipo'],
    ['conexao', 'Conexão'],
    ['anc', 'Cancelamento de ruído'],
    ['surround', 'Som'],
  ],
  cooler: [
    ['tipo', 'Tipo'],
    ['radiador', 'Radiador', (v) => `${v} mm`, 'num'],
    ['rgb', 'Iluminação'],
    ['lcd', 'Tela'],
  ],
  gabinete: [
    ['formato', 'Formato', null, order(['Full Tower', 'Mid Tower', 'Micro-ATX', 'Mini / ITX'])],
    ['vidro', 'Lateral'],
    ['aquario', 'Estilo'],
    ['fans', 'Ventoinhas inclusas', (v) => (v === 0 ? 'Sem ventoinhas' : v >= 4 ? '4 ou mais' : `${v}`), order(['Sem ventoinhas', '1', '2', '3', '4 ou mais'])],
  ],
  fonte: [
    ['potencia', 'Potência', (v) => (v < 600 ? 'até 599 W' : v < 750 ? '600–749 W' : v < 900 ? '750–899 W' : v < 1100 ? '900–1099 W' : '1100 W ou mais'), order(['até 599 W', '600–749 W', '750–899 W', '900–1099 W', '1100 W ou mais'])],
    ['certificacao', 'Certificação', null, order(['80 Plus', '80 Plus White', '80 Plus Bronze', '80 Plus Silver', '80 Plus Gold', '80 Plus Platinum', '80 Plus Titanium'])],
    ['modular', 'Cabos'],
    ['atx3', 'Padrão'],
  ],
};

const facetValue = (deal, f) => {
  const raw = deal.specs?.[f[0]];
  if (raw == null) return null;
  return f[2] ? f[2](raw) : String(raw);
};

// Chips de especificação mostrados no card
function specLine(d) {
  const s = d.specs || {};
  const out = [];
  const push = (v) => v && out.push(v);
  switch (d.category) {
    case 'gpu': push(s.chip); push(s.vram && `${s.vram} GB`); push(s.memoria); push(s.pcie); break;
    case 'cpu': push(s.linha); push(s.modelo); push(s.socket); push(s.pcie); break;
    case 'monitor': push(s.polegadas && `${s.polegadas}"`); push(s.resolucao); push(s.hz && `${s.hz} Hz`); push(s.painel); break;
    case 'tv': push(s.polegadas && `${s.polegadas}"`); push(s.resolucao); push(s.hz && `${s.hz} Hz`); push(s.painel); push(s.sistema); break;
    case 'notebook': push(s.processador); push(s.ram && `${s.ram} GB RAM`); push(s.armazenamento && gb(s.armazenamento)); push(s.gpu); push(s.hz && `${s.hz} Hz`); break;
    case 'ssd': push(s.capacidade && gb(s.capacidade)); push(s.interface); push(s.geracao); break;
    case 'ram': push(s.capacidade && `${s.capacidade} GB`); push(s.tipo); push(s.frequencia && `${s.frequencia} MHz`); push(s.uso === 'Notebook' ? 'SODIMM' : null); break;
    case 'mobo':
      push(s.chipset); push(s.ddr); push(s.formato);
      {
        // "2× PCIe 4.0 x16 · multi-GPU" / "1× PCIe 5.0 x16" / só "PCIe 4.0" quando não se sabe quantos slots
        const gen = s.pcie || 'PCIe';
        push(s.pcie16 >= 2 ? `${s.pcie16}× ${gen} x16 · multi-GPU` : s.pcie16 === 1 ? `1× ${gen} x16` : s.pcie);
      }
      push(s.m2 === 'Sim' ? 'M.2 NVMe' : s.m2 > 0 ? `${s.m2}× M.2 NVMe` : null);
      push(s.wifi);
      return out;
    case 'periferico': push(s.tipo); push(s.conexao); push(s.plataforma); break;
    case 'console': push(s.modelo); push(s.midia); push(s.armazenamento && gb(s.armazenamento)); break;
    case 'teclado': push(s.switch); push(s.formato); push(s.conexao); push(s.layout); break;
    case 'mouse': push(s.conexao); push(s.dpi && `${s.dpi.toLocaleString('pt-BR')} DPI`); push(s.peso && `${s.peso} g`); break;
    case 'fone': push(s.tipo); push(s.conexao); push(s.anc && 'ANC'); push(s.surround); break;
    case 'cooler': push(s.tipo); push(s.radiador && `${s.radiador} mm`); push(s.rgb); push(s.lcd); break;
    case 'gabinete': push(s.formato); push(s.vidro); push(s.aquario); push(s.fans != null && (s.fans ? `${s.fans} fans` : 'Sem fans')); break;
    case 'fonte': push(s.potencia && `${s.potencia} W`); push(s.certificacao); push(s.modular); push(s.atx3); break;
  }
  return out.slice(0, 5);
}

// ------------------------------------------------------------------ estado
const DEFAULT = { view: 'deals', cat: 'all', q: '', disc: 50, pmin: '', pmax: '', coupon: false, stores: [], brands: [], services: [], group: 'all', spec: {}, sort: 'disc' };
let S = { ...DEFAULT, ...readHash() };
let ALL = [];
let RADAR = [];
let COUPONS = [];
let STREAMS = [];
let USED = [];
let META = {};
const POOL = () => (S.view === 'radar' ? RADAR : S.view === 'used' ? USED : ALL);
const when = (d) => d.postedAt || d.firstSeen;

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const o = {};
  if (['radar', 'used', 'coupons', 'streaming'].includes(p.get('v'))) o.view = p.get('v');
  if (p.get('v') === 'assinaturas') o.view = 'streaming';
  if (o.view === 'streaming' && Object.hasOwn(SUB_GROUPS, p.get('grupo'))) o.group = p.get('grupo');
  if (p.get('serv')) o.services = p.get('serv').split(',');
  if (p.get('cat')) o.cat = p.get('cat');
  if (p.get('q')) o.q = p.get('q');
  if (p.get('d')) o.disc = +p.get('d');
  if (p.get('min')) o.pmin = p.get('min');
  if (p.get('max')) o.pmax = p.get('max');
  if (p.get('cupom')) o.coupon = true;
  if (p.get('lojas')) o.stores = p.get('lojas').split(',');
  if (p.get('marcas')) o.brands = p.get('marcas').split(',');
  if (p.get('sort')) o.sort = p.get('sort');
  const spec = {};
  for (const [k, v] of p) if (k.startsWith('s.')) spec[k.slice(2)] = v.split('|');
  if (Object.keys(spec).length) o.spec = spec;
  return o;
}
function writeHash() {
  const p = new URLSearchParams();
  if (S.view !== 'deals') p.set('v', S.view === 'streaming' ? 'assinaturas' : S.view);
  if (S.view === 'streaming' && S.group !== 'all') p.set('grupo', S.group);
  if (S.cat !== 'all') p.set('cat', S.cat);
  if (S.q) p.set('q', S.q);
  if (S.disc !== 50) p.set('d', S.disc);
  if (S.pmin) p.set('min', S.pmin);
  if (S.pmax) p.set('max', S.pmax);
  if (S.coupon) p.set('cupom', '1');
  if (S.stores.length) p.set('lojas', S.stores.join(','));
  if (S.brands.length) p.set('marcas', S.brands.join(','));
  if (S.services.length) p.set('serv', S.services.join(','));
  if (S.sort !== 'disc') p.set('sort', S.sort);
  for (const [k, v] of Object.entries(S.spec)) if (v.length) p.set(`s.${k}`, v.join('|'));
  const h = p.toString();
  history.replaceState(null, '', h ? `#${h}` : location.pathname + location.search);
}

// ------------------------------------------------------------------ filtragem
function baseFilter(d, skip) {
  if (skip !== 'cat' && S.cat !== 'all' && d.category !== S.cat) return false;
  if (S.view === 'deals' && d.discount < S.disc) return false;
  if (S.pmin && d.price < +S.pmin) return false;
  if (S.pmax && d.price > +S.pmax) return false;
  if (S.coupon && !d.coupon) return false;
  if (skip !== 'store' && S.stores.length && !S.stores.includes(d.store)) return false;
  if (skip !== 'brand' && S.brands.length && !S.brands.includes(d.brand)) return false;
  if (S.q) {
    const hay = norm(`${d.title} ${d.brand} ${STORES[d.store]?.name} ${specLine(d).join(' ')} ${d.coupon || ''}`);
    if (!norm(S.q).split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  if (S.cat !== 'all') {
    for (const f of FACETS[S.cat] || []) {
      if (skip === `spec:${f[0]}`) continue;
      const sel = S.spec[f[0]];
      if (sel?.length && !sel.includes(facetValue(d, f))) return false;
    }
  }
  return true;
}

const SORTS = {
  disc: (a, b) => (b.discount ?? -1) - (a.discount ?? -1) || a.price - b.price,
  save: (a, b) => (b.oldPrice ? b.oldPrice - b.price : 0) - (a.oldPrice ? a.oldPrice - a.price : 0),
  new: (a, b) => (when(b) || '').localeCompare(when(a) || ''),
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
};

// ------------------------------------------------------------------ render
const grid = $('#grid');
const tpl = $('#cardTpl');
const ago = (iso) => {
  if (!iso) return '';
  const m = Math.max(0, (Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${Math.round(m)} min`;
  if (m < 60 * 24) return `há ${Math.round(m / 60)} h`;
  return `há ${Math.round(m / 1440)} d`;
};

function card(d) {
  const el = tpl.content.firstElementChild.cloneNode(true);
  const st = STORES[d.store] || { name: d.store, c: '#888' };
  el.style.setProperty('--c', st.c);
  const imgA = $('.card__img', el);
  imgA.href = d.url;
  imgA.dataset.cat = catLabel(d.category);
  const img = $('img', el);
  if (d.image) {
    img.src = d.image;
    img.alt = d.title;
    img.onerror = () => { img.remove(); imgA.classList.add('noimg'); };
  } else {
    img.remove();
    imgA.classList.add('noimg');
  }
  const badge = $('.badge', el);
  if (d.discount == null) {
    badge.textContent = d.coupon ? 'CUPOM' : 'RADAR';
    badge.classList.add('is-radar');
  } else {
    badge.textContent = `-${d.discount}%`;
    if (d.discount >= 70) badge.classList.add('is-insane');
    else if (d.discount >= 60) badge.classList.add('is-hot');
    else if (d.discount < 50) badge.classList.add('is-low');
  }
  if (when(d) && Date.now() - new Date(when(d)) < 3 * 3600e3) $('.fresh', el).hidden = false;
  const s = $('.store', el);
  s.textContent = st.name;
  s.style.setProperty('--c', st.c);
  $('.brand', el).textContent = d.brand;
  const t = $('time', el);
  t.dateTime = when(d) || '';
  t.textContent = ago(when(d));
  const a = $('.card__title a', el);
  a.href = d.url;
  a.textContent = d.title;
  a.title = d.title;
  $('.specs', el).append(...specLine(d).map((v) => Object.assign(document.createElement('li'), { textContent: v })));
  if (d.oldPrice) {
    $('.old', el).textContent = `R$ ${brl(d.oldPrice)}`;
    $('.save', el).textContent = `−R$ ${brl0(d.oldPrice - d.price)}`;
  } else {
    $('.old', el).textContent = d.coupon ? 'preço com cupom' : 'preço anunciado';
    $('.old', el).classList.add('is-label');
    $('.save', el).remove();
  }
  $('.now', el).innerHTML = `<small>R$</small>${brl(d.price)}`;
  if (d.via) {
    const v = Object.assign(document.createElement('span'), { className: 'via', textContent: `via ${d.via}` });
    $('.card__actions', el).after(v);
  }
  $('.go', el).href = d.url;
  if (d.coupon) {
    const c = $('.coupon', el);
    c.hidden = false;
    $('b', c).textContent = d.coupon;
    c.title = 'Copiar cupom';
    c.onclick = () => copy(d.coupon, c);
  }
  if (d.hist && !d.used) {
    // conferido contra o histórico de preços (o nosso, ou o do Zoom/Buscapé enquanto o nosso enche)
    const h = $('.hist', el);
    h.hidden = false;
    const src = d.hist.source === 'nosso' ? 'histórico próprio' : d.hist.source.includes('buscape') ? 'Buscapé' : 'Zoom';
    h.textContent = `menor em 30 dias R$ ${brl(d.hist.min30)} · mediana R$ ${brl(d.hist.median30)} · ${src}`;
    h.title = `Desconto conferido contra ${d.hist.days} dias de preço antes da oferta aparecer`;
  }
  if (d.ref && !d.used) {
    const r = $('.ref', el);
    r.hidden = false;
    r.textContent = `* "De" estimado: ${d.ref.toLowerCase()}.`;
  }
  if (d.used) usedCard(d, el);
  freteRow(d, $('.frete', el));
  return el;
}

// ------------------------------------------------------------------ frete por CEP (só versão local, sob demanda)
// Nada é calculado sem CEP. Com CEP, cada card ganha "Calcular frete"; o servidor abre a página da loja
// escondido (Playwright), digita o CEP e devolve o frete. Resultado guardado aqui por oferta+CEP.
let CEP = store.get('cep', '');
const FRETE = new Map(); // `${id}|${cep}` → { loading } | resposta do servidor
const cepFmt = (c) => (c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c);
function freteRow(d, box) {
  if (!LOCAL || CEP.length !== 8) return;
  box.hidden = false;
  const r = FRETE.get(`${d.id}|${CEP}`);
  if (!r) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Calcular frete' });
    b.title = `Frete para o CEP ${cepFmt(CEP)}`;
    b.onclick = () => calcFrete(d, box);
    box.replaceChildren(b);
    return;
  }
  if (r.loading) {
    box.innerHTML = '<button type="button" disabled>Calculando frete…</button><small>leva uns segundos</small>';
    return;
  }
  if (!r.ok) {
    box.innerHTML = `<span>Frete: veja na loja</span>`;
    box.title = r.reason || '';
    return;
  }
  const c = r.cheapest;
  const price = c.price === 0 ? '<b class="is-free">Frete grátis</b>' : `Frete <b>R$ ${brl(c.price)}</b>`;
  const eta = c.eta ? ` · ${c.eta.replace(/^até /, 'chega até ')}` : '';
  box.innerHTML = `<span>${price}${eta}</span>${c.price > 0 ? `<small>total R$ ${brl(r.total)}</small>` : ''}`;
  box.title = [
    `CEP ${cepFmt(r.cep)}${r.announced ? ' · frete grátis anunciado pela loja (confira a região)' : ''}`,
    ...r.options.map((o) => `${o.name}: ${o.price === 0 ? 'grátis' : `R$ ${brl(o.price)}`}${o.eta ? ` (${o.eta})` : ''}`),
  ].join('\n');
}
async function calcFrete(d, box) {
  const key = `${d.id}|${CEP}`;
  FRETE.set(key, { loading: true });
  freteRow(d, box);
  try {
    const r = await fetch('api/frete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: d.id, cep: CEP }) });
    FRETE.set(key, await r.json());
  } catch {
    FRETE.set(key, { ok: false, reason: 'O servidor local não respondeu.' });
  }
  const res = FRETE.get(key);
  if (!res.ok && !res.unsupported) FRETE.delete(key); // erro passageiro: o botão volta
  if (box.isConnected) freteRow(d, box);
  if (!res.ok && !res.unsupported) toast(res.reason || 'Não deu para calcular o frete');
}
function setupCep() {
  const box = $('#cepBox'), input = $('#cep');
  box.hidden = false;
  input.value = cepFmt(CEP);
  box.classList.toggle('is-set', CEP.length === 8);
  input.addEventListener('input', () => {
    const v = input.value.replace(/\D/g, '').slice(0, 8);
    input.value = cepFmt(v);
    const next = v.length === 8 ? v : '';
    if (next === CEP) return;
    CEP = next;
    store.set('cep', CEP);
    box.classList.toggle('is-set', !!CEP);
    renderGrid();
  });
}

// Usado: o riscado é o preço de referência (novo, ou outros usados), mais estado, vendedor, frete e cidade.
const UI = {
  cond: '<path d="M20 6 9 17l-5-5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.5"/><circle cx="17" cy="17.5" r="1.5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
};
function usedCard(d, el) {
  const h = d.hist || {};
  const badge = $('.badge', el);
  badge.classList.remove('is-insane', 'is-hot', 'is-low');
  badge.classList.add(d.discount >= 50 ? 'is-hot' : 'is-low');
  badge.title = h.kind === 'novo' ? 'Mais barato que o preço de novo' : 'Mais barato que os outros usados do mesmo modelo';
  $('.old', el).textContent = `${h.kind === 'novo' ? 'novo' : 'usados'} R$ ${brl(d.oldPrice)}`;
  const parts = [];
  if (h.kind === 'novo') parts.push(`novo: mediana R$ ${brl(h.median30)}${h.days > 1 ? ` em ${h.days} dias` : ' hoje'}`);
  if (h.usedMedian) parts.push(`${h.usedN} usados parecidos: mediana R$ ${brl(h.usedMedian)}`);
  const hl = $('.hist', el);
  hl.hidden = !parts.length;
  hl.textContent = parts.join(' · ');
  hl.title = d.ref || '';
  const info = [];
  const li = (icon, text, cls = '', title = '') =>
    info.push(`<li class="${cls}"${title ? ` title="${title}"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${UI[icon]}</svg>${text}</li>`);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  if (d.condition) li('cond', esc(d.condition.replace(/^Usado - /, 'Usado, ').toLowerCase().replace(/^./, (c) => c.toUpperCase())));
  const s = d.seller || {};
  if (s.rating != null && s.reviews) li('star', `${s.rating.toFixed(1).replace('.', ',')} (${s.reviews} ${s.reviews === 1 ? 'avaliação' : 'avaliações'})${s.name ? ` · ${esc(s.name)}` : ''}`, '', `Nota do vendedor no Enjoei (0 a 5)${s.sales != null ? `, ${s.sales} vendas` : ''}`);
  else if (s.rating != null) li('star', `${s.rating.toFixed(1).replace('.', ',')}${s.name ? ` · ${esc(s.name)}` : ''}`, '', 'Nota do vendedor na OLX (0 a 5)');
  else if (s.sales != null) li('star', `${s.sales} vendas${s.name ? ` · ${esc(s.name)}` : ''}`, '', 'Vendas do vendedor no Enjoei (vendedor experiente)');
  const ship = { free: 'Frete grátis', platform: d.store === 'olx' ? 'Envio pela OLX' : 'Envio pelo Enjoei', local: 'Combinar entrega' }[d.shipping];
  if (ship) li('truck', ship, d.shipping === 'free' ? 'is-free' : '');
  if (d.location) li('pin', esc(d.location));
  const ul = $('.usedinfo', el);
  ul.innerHTML = info.join('');
  ul.hidden = !info.length;
  $('.go', el).firstChild.textContent = 'Ver anúncio ';
  $('.fresh', el).textContent = 'recente'; // "novo" aqui confundiria com produto novo
}

const PERIOD = { 'mês': '/mês', ano: '/ano' };
// "R$ 14,90" + "/mês · por 12 meses"; grátis: "Grátis" + "por 3 meses"
function streamPrice(x) {
  if (!(x.price > 0)) return ['Grátis', x.duration ? ` por ${x.duration}` : x.period && !PERIOD[x.period] ? ` por ${x.period}` : ''];
  const per = x.period ? PERIOD[x.period] || ` por ${x.period}` : '';
  return [`R$ ${brl(x.price)}`, `${per}${x.duration ? ` · por ${x.duration}` : ''}`];
}
function streamCard(x) {
  const el = $('#streamTpl').content.firstElementChild.cloneNode(true);
  const sv = $('.service', el);
  sv.textContent = x.service;
  sv.style.setProperty('--c', SERVICES[x.service] || '#888');
  const t = $('time', el);
  t.dateTime = when(x) || '';
  t.textContent = ago(when(x));
  const a = $('.stream__title a', el);
  a.href = x.url;
  a.textContent = x.title;
  a.title = x.title;
  const [main, small] = streamPrice(x);
  $('.now', el).append(main, Object.assign(document.createElement('small'), { textContent: small }));
  if (x.oldPrice) {
    const o = $('.old', el);
    o.hidden = false;
    o.textContent = `R$ ${brl(x.oldPrice)}`;
  }
  if (x.discount) {
    const b = $('.badge', el);
    b.hidden = false;
    b.textContent = `-${x.discount}%`;
    if (x.discount >= 70) b.classList.add('is-insane');
    else if (x.discount >= 50) b.classList.add('is-hot');
    else b.classList.add('is-low');
  }
  if (x.coupon) {
    const c = $('.coupon', el);
    c.hidden = false;
    $('b', c).textContent = x.coupon;
    c.title = 'Copiar cupom';
    c.onclick = () => copy(x.coupon, c);
  }
  $('.ticket__go', el).href = x.url;
  $('.ticket__via', el).textContent = x.via ? `via ${x.via}` : '';
  return el;
}
function streamMatch(x, skipService, skipGroup = false) {
  if (!skipGroup && S.group !== 'all' && S.group !== x.group) return false;
  if (!skipService && S.services.length && !S.services.includes(x.service)) return false;
  if (S.pmin && x.price < +S.pmin) return false;
  if (S.pmax && x.price > +S.pmax) return false;
  if (S.coupon && !x.coupon) return false;
  if (S.q) {
    const hay = norm(`${x.service} ${SERVICE_ALIASES[x.service] || ''} ${x.title} ${x.coupon || ''}`);
    if (!norm(S.q).split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

function ticket(c) {
  const el = $('#couponTpl').content.firstElementChild.cloneNode(true);
  const st = STORES[c.store] || { name: c.store, c: '#888' };
  const s = $('.store', el);
  s.textContent = st.name;
  s.style.setProperty('--c', st.c);
  const t = $('time', el);
  t.dateTime = when(c) || '';
  t.textContent = ago(when(c));
  $('.ticket__title', el).textContent = c.discount || c.title || 'Cupom';
  if (c.rules || (c.title && c.title !== c.discount)) {
    const r = $('.ticket__rules', el);
    r.hidden = false;
    r.textContent = c.rules || c.title;
  }
  const b = $('.coupon', el);
  $('b', b).textContent = c.code;
  b.title = 'Copiar cupom';
  b.onclick = () => copy(c.code, b);
  if (c.url) {
    const g = $('.ticket__go', el);
    g.hidden = false;
    g.href = c.url;
  }
  const via = $('.ticket__via', el);
  via.textContent = c.via ? `via ${c.via}` : '';
  $('.ticket__foot', el).append(via);
  return el;
}

async function copy(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  btn?.classList.add('is-copied');
  toast(`Cupom ${text} copiado`);
  setTimeout(() => btn?.classList.remove('is-copied'), 1800);
}

let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), 2200);
}

function chip(label, pressed, onClick, extra = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.setAttribute('aria-pressed', String(pressed));
  if (extra.color) {
    const sw = document.createElement('i');
    sw.className = 'sw';
    sw.style.setProperty('--c', extra.color);
    b.append(sw);
  }
  b.append(label);
  if (extra.count != null) b.append(Object.assign(document.createElement('small'), { textContent: extra.count }));
  b.onclick = onClick;
  return b;
}

const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const countBy = (list, fn) => {
  const m = new Map();
  for (const d of list) {
    const k = fn(d);
    if (k != null) m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
};

function renderCats() {
  $('#cats').hidden = S.view === 'coupons';
  if (S.view === 'streaming') {
    const matches = STREAMS.filter((x) => streamMatch(x, true, true));
    const counts = countBy(matches, (x) => x.group);
    const nav = $('#cats');
    const scroll = nav.scrollLeft;
    nav.replaceChildren(...Object.entries(SUB_GROUPS).map(([id, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat';
      b.setAttribute('aria-pressed', String(S.group === id));
      const count = document.createElement('small');
      count.textContent = id === 'all' ? matches.length : counts.get(id) || 0;
      b.append(label, count);
      b.onclick = () => { S.group = id; S.services = []; update(); };
      return b;
    }));
    nav.scrollLeft = scroll;
    return;
  }
  const pool = POOL().filter((d) => baseFilter(d, 'cat'));
  const counts = countBy(pool, (d) => d.category);
  const nav = $('#cats');
  // recriar os botões zera a rolagem: guarda e devolve, para a barra ficar onde o visitante deixou
  const keep = nav.scrollLeft;
  nav.replaceChildren(
    ...CATS.map((c) => {
      const b = document.createElement('button');
      b.className = 'cat';
      b.type = 'button';
      b.setAttribute('aria-pressed', String(S.cat === c.id));
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[c.id]}</svg>${c.label}<small>${c.id === 'all' ? pool.length : counts.get(c.id) || 0}</small>`;
      b.onclick = () => { S.cat = c.id; S.spec = {}; update(); };
      return b;
    })
  );
  nav.scrollLeft = keep;
  // categoria escolhida fora da área visível (ex.: link com #cat=fone): traz para a vista, uma vez
  if (!catsShown) {
    catsShown = true;
    const sel = nav.querySelector('[aria-pressed="true"]');
    if (sel) {
      const n = nav.getBoundingClientRect(), b = sel.getBoundingClientRect();
      if (b.left < n.left || b.right > n.right) nav.scrollLeft += b.left - n.left - 16;
    }
  }
}
let catsShown = false;

// Barra de categorias: arrastar com o mouse e rolar com a rodinha (no celular o dedo já arrasta).
(() => {
  const nav = $('#cats');
  let down = null, moved = false;
  nav.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = { x: e.clientX, left: nav.scrollLeft };
    moved = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (!moved && Math.abs(dx) < 6) return; // clique normal, não arrasto
    moved = true;
    nav.classList.add('is-drag');
    nav.scrollLeft = down.left - dx;
  });
  window.addEventListener('pointerup', () => {
    down = null;
    nav.classList.remove('is-drag');
  });
  // depois de arrastar, soltar o botão em cima de uma categoria não deve selecioná-la
  nav.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  nav.addEventListener('dragstart', (e) => e.preventDefault());
  // rodinha vertical vira rolagem lateral (só quando a barra realmente passa da tela)
  nav.addEventListener('wheel', (e) => {
    if (nav.scrollWidth <= nav.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const before = nav.scrollLeft;
    nav.scrollLeft += e.deltaY;
    if (nav.scrollLeft !== before) e.preventDefault(); // no fim da barra, deixa a página rolar
  }, { passive: false });
})();

function renderFacetGroup(container, title, entries) {
  if (!entries.length) return;
  const sec = document.createElement('section');
  sec.className = 'fgroup';
  sec.innerHTML = `<h3>${title}</h3>`;
  const wrap = document.createElement('div');
  wrap.className = 'chips';
  wrap.append(...entries);
  sec.append(wrap);
  container.append(sec);
}

function renderFilters() {
  const isCoupons = S.view === 'coupons';
  const isStream = S.view === 'streaming';
  $('#storeTitle').closest('.fgroup').hidden = isStream && !STREAMS.length;
  $('#discGroup').hidden = S.view !== 'deals';
  for (const id of ['#pmin', '#onlyCoupon']) $(id).closest('.fgroup').hidden = isCoupons;
  for (const id of ['#brandChips', '#specFacets']) $(id).closest('.fgroup, #specFacets').hidden = isCoupons || isStream;
  $('#storeTitle').textContent = isStream ? 'Serviços' : 'Lojas';
  if (isStream) {
    // Os serviços disponíveis no grupo selecionado.
    const sc = countBy(STREAMS.filter((x) => streamMatch(x, true)), (x) => x.service);
    for (const v of S.services) if (!sc.has(v)) sc.set(v, 0);
    $('#storeChips').replaceChildren(
      ...[...sc.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([v, n]) => chip(v, S.services.includes(v), () => { S.services = toggle(S.services, v); update(); }, { color: SERVICES[v] || '#888', count: n }))
    );
    $('#pricePresets').replaceChildren(
      ...[[0, 0], [0, 20], [20, 40], [40, '']].map(([a, b]) => {
        const lbl = b === 0 ? 'Grátis' : b === '' ? `R$ ${a}+` : a === 0 ? `até ${b}` : `${a}–${b}`;
        const on = String(S.pmin || 0) === String(a) && String(S.pmax) === String(b);
        return chip(lbl, on, () => {
          if (on) { S.pmin = ''; S.pmax = ''; } else { S.pmin = a ? String(a) : ''; S.pmax = String(b); }
          syncInputs();
          update();
        });
      })
    );
    return;
  }
  // lojas
  const sc = isCoupons
    ? countBy(COUPONS.filter((c) => couponMatch(c, true)), (c) => c.store)
    : countBy(POOL().filter((d) => baseFilter(d, 'store')), (d) => d.store);
  // usados: só OLX e Enjoei; nas outras abas, só as lojas de novos
  const storeList = Object.entries(STORES).filter(([, v]) => !v.used === (S.view !== 'used'));
  $('#storeChips').replaceChildren(
    ...storeList.map(([k, v]) =>
      chip(v.name, S.stores.includes(k), () => { S.stores = toggle(S.stores, k); update(); }, { color: v.c, count: sc.get(k) || 0 })
    )
  );
  // marcas
  const bc = countBy(POOL().filter((d) => baseFilter(d, 'brand')), (d) => d.brand);
  for (const b of S.brands) if (!bc.has(b)) bc.set(b, 0);
  $('#brandChips').replaceChildren(
    ...[...bc.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([b, n]) => chip(b, S.brands.includes(b), () => { S.brands = toggle(S.brands, b); update(); }, { count: n }))
  );
  // specs da categoria
  const box = $('#specFacets');
  box.replaceChildren();
  if (S.cat !== 'all' && !isCoupons) {
    for (const f of FACETS[S.cat] || []) {
      const pool = POOL().filter((d) => baseFilter(d, `spec:${f[0]}`));
      const counts = countBy(pool, (d) => facetValue(d, f));
      const sel = S.spec[f[0]] || [];
      for (const v of sel) if (!counts.has(v)) counts.set(v, 0);
      if (!counts.size) continue;
      let keys = [...counts.keys()];
      if (f[3] === 'num') {
        const raw = new Map(pool.map((d) => [facetValue(d, f), d.specs[f[0]]]));
        keys.sort((a, b) => (raw.get(a) ?? 0) - (raw.get(b) ?? 0));
      } else if (typeof f[3] === 'function') keys.sort(f[3]);
      else keys.sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b, 'pt', { numeric: true }));
      renderFacetGroup(
        box,
        f[1],
        keys.map((v) =>
          chip(v, sel.includes(v), () => { S.spec = { ...S.spec, [f[0]]: toggle(sel, v) }; update(); }, { count: counts.get(v) })
        )
      );
    }
  }
  // atalhos de preço
  const presets = [[0, 500], [500, 1500], [1500, 3000], [3000, 6000], [6000, '']];
  $('#pricePresets').replaceChildren(
    ...presets.map(([a, b]) => {
      const lbl = b === '' ? `R$ ${brl0(a)}+` : a === 0 ? `até ${brl0(b)}` : `${brl0(a)}–${brl0(b)}`;
      const on = String(S.pmin || 0) === String(a) && String(S.pmax) === String(b);
      return chip(lbl, on, () => {
        if (on) { S.pmin = ''; S.pmax = ''; } else { S.pmin = a ? String(a) : ''; S.pmax = String(b); }
        syncInputs();
        update();
      });
    })
  );
}

function activeTags() {
  const tags = [];
  const add = (label, off) => tags.push([label, off]);
  if (S.disc > 50) add(`≥ ${S.disc}%`, () => (S.disc = 50));
  if (S.pmin || S.pmax) add(`R$ ${S.pmin || 0} – ${S.pmax || '∞'}`, () => { S.pmin = ''; S.pmax = ''; });
  if (S.coupon) add('Com cupom', () => (S.coupon = false));
  if (S.q) add(`“${S.q}”`, () => (S.q = ''));
  S.stores.forEach((s) => add(STORES[s]?.name || s, () => (S.stores = S.stores.filter((x) => x !== s))));
  S.brands.forEach((b) => add(b, () => (S.brands = S.brands.filter((x) => x !== b))));
  S.services.forEach((v) => add(v, () => (S.services = S.services.filter((x) => x !== v))));
  Object.entries(S.spec).forEach(([k, vs]) => vs.forEach((v) => add(v, () => (S.spec = { ...S.spec, [k]: vs.filter((x) => x !== v) }))));
  $('#activeTags').replaceChildren(
    ...tags.map(([l, off]) => {
      const b = document.createElement('button');
      b.className = 'tag';
      b.type = 'button';
      b.textContent = l;
      b.onclick = () => { off(); syncInputs(); update(); };
      return b;
    })
  );
  $('#activeCount').textContent = tags.length || '';
}

function couponMatch(c, skipStore) {
  if (!skipStore && S.stores.length && !S.stores.includes(c.store)) return false;
  if (S.q) {
    const hay = norm(`${c.code} ${c.title} ${c.discount} ${STORES[c.store]?.name}`);
    if (!norm(S.q).split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

const NOTES = {
  radar: 'Posts de cupom em hardware (Telegram e Promobit) que não informam o preço “de” — não dá pra garantir os 50%, mas costumam ser os melhores preços do momento. Mostrando as últimas 48 h, só marcas boas.',
  used: 'Usados da OLX e do Enjoei que valem a pena: pelo menos 30% abaixo do preço de novo do nosso histórico e não acima dos outros usados do mesmo modelo. Só anúncios em bom estado (sem defeito, avaria ou “para peças” no título, na condição ou na descrição), de vendedor com nota 4,5+ na OLX ou com vendas no Enjoei. Preço bem abaixo dos outros usados é descartado como suspeito. Confira fotos e descrição antes de comprar.',
  coupons: 'Cupons gerais das lojas, das últimas 36 h. Muitos esgotam em minutos e alguns valem só para itens selecionados ou no app.',
  streaming: 'Ofertas dos últimos 7 dias no Telegram e no Promobit. Confira o prazo da promoção, o preço de renovação e se o plano exige uma conta nova.',
};

const defaultEmptyText = $('#empty p').textContent;
const defaultPlaceholder = $('#q').placeholder;

function renderGrid() {
  const subscriptions = S.view === 'streaming';
  if (LOCAL) $('#cepBox').hidden = subscriptions || S.view === 'coupons';
  $('.hero__copy').hidden = $('#stats').hidden = $('.fnote').hidden = subscriptions;
  $('#subscriptionHeading').hidden = !subscriptions;
  $('#q').placeholder = subscriptions ? 'Buscar Game Pass, GTA+, ChatGPT, Netflix…' : defaultPlaceholder;
  $('#empty p').textContent = subscriptions
    ? 'Confira outras categorias ou ative os alertas de assinaturas para receber novas promoções.'
    : defaultEmptyText;
  $('#viewNote').hidden = !NOTES[S.view];
  $('#viewNote').textContent = NOTES[S.view] || '';
  $('.sort').hidden = S.view === 'coupons' || S.view === 'streaming';
  $$('.views button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === S.view)));
  if (S.view === 'coupons') {
    const list = COUPONS.filter((c) => couponMatch(c));
    $('#count').innerHTML = `<b>${list.length}</b> ${list.length === 1 ? 'cupom' : 'cupons'}`;
    $('#empty').hidden = list.length > 0;
    grid.replaceChildren(...list.map((c, i) => Object.assign(ticket(c), { style: `animation-delay:${Math.min(i, 16) * 18}ms` })));
    return;
  }
  if (S.view === 'streaming') {
    const list = STREAMS.filter((x) => streamMatch(x));
    $('#count').innerHTML = `<b>${list.length}</b> ${list.length === 1 ? 'promoção' : 'promoções'} de assinatura`;
    $('#empty').hidden = list.length > 0;
    grid.replaceChildren(...list.map((x, i) => Object.assign(streamCard(x), { style: `animation-delay:${Math.min(i, 16) * 18}ms` })));
    return;
  }
  const list = POOL().filter((d) => baseFilter(d)).sort(SORTS[S.sort] || SORTS.disc);
  $('#count').innerHTML = `<b>${list.length}</b> ${list.length === 1 ? 'oferta' : 'ofertas'}${S.cat !== 'all' ? ` em ${catLabel(S.cat).toLowerCase()}` : ''}`;
  $('#empty').hidden = list.length > 0;
  const frag = document.createDocumentFragment();
  list.slice(0, 400).forEach((d, i) => {
    const c = card(d);
    c.style.animationDelay = `${Math.min(i, 16) * 18}ms`;
    frag.append(c);
  });
  grid.replaceChildren(frag);
}

function renderStats() {
  $('#stCount').textContent = $('#vDeals').textContent = ALL.length;
  $('#stBest').textContent = ALL.length ? `-${Math.max(...ALL.map((d) => d.discount))}%` : '—';
  $('#stRadar').textContent = $('#vRadar').textContent = RADAR.length;
  $('#stCoupons').textContent = $('#vCoupons').textContent = COUPONS.length;
  $('#vStreaming').textContent = STREAMS.length;
  $('#vUsed').textContent = USED.length;
  if (META.telegramChannels?.length) $('#tgList').textContent = META.telegramChannels.map((c) => `@${c}`).join(', ');
  const up = $('#updated');
  const stale = META.updatedAt && Date.now() - new Date(META.updatedAt) > 3 * 3600e3;
  up.classList.toggle('is-stale', !!stale);
  $('span', up).textContent = META.updatedAt ? `atualizado ${ago(META.updatedAt)}` : 'sem dados';
  const src = META.sources || {};
  const names = { promobit: 'Promobit', kabum: 'KaBuM API', amazon: 'Amazon', patoloco: 'Pato Loco', pichau: 'Pichau', terabyte: 'Terabyte', telegram: 'Telegram', live: 'Live', olx: 'OLX (usados)', enjoei: 'Enjoei (usados)' };
  $('#sourceStatus').innerHTML = Object.entries(src)
    .filter(([k]) => k !== 'historico')
    .map(([k, v]) => `<span class="src ${v.ok ? '' : 'is-off'}">${names[k] || k}: ${v.ok ? `${v.count}` : 'fora do ar'}</span>`)
    .join('');
  if (META.removedInflated > 0)
    $('#sourceStatus').insertAdjacentHTML(
      'beforeend',
      `<span class="src is-warn" title="O preço &quot;de&quot; anunciado não bate com o histórico de preços">${META.removedInflated} ofertas removidas por preço inflado</span>`
    );
}

function syncInputs() {
  $('#q').value = S.q;
  $('#disc').value = S.disc;
  $('#discOut').textContent = `${S.disc}%`;
  $('#pmin').value = S.pmin;
  $('#pmax').value = S.pmax;
  $('#onlyCoupon').checked = S.coupon;
  $('#sort').value = S.sort;
  paintRange($('#disc'));
}
function paintRange(r) {
  r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
}

function update() {
  writeHash();
  renderCats();
  renderFilters();
  activeTags();
  renderGrid();
}

// ------------------------------------------------------------------ eventos
let qT;
$('#q').addEventListener('input', (e) => { clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value.trim(); update(); }, 160); });
$('#disc').addEventListener('input', (e) => { S.disc = +e.target.value; $('#discOut').textContent = `${S.disc}%`; paintRange(e.target); update(); });
const onlyNum = (v) => v.replace(/\D/g, '');
for (const id of ['pmin', 'pmax']) {
  $(`#${id}`).addEventListener('input', (e) => {
    e.target.value = onlyNum(e.target.value);
    clearTimeout(qT);
    qT = setTimeout(() => { S[id] = e.target.value; update(); }, 250);
  });
}
$('#onlyCoupon').addEventListener('change', (e) => { S.coupon = e.target.checked; update(); });
$('#sort').addEventListener('change', (e) => { S.sort = e.target.value; update(); });
$$('.views button').forEach((b) =>
  b.addEventListener('click', () => {
    if (S.view === b.dataset.view) return;
    if (S.view === 'streaming' || b.dataset.view === 'streaming') {
      S = { ...DEFAULT, q: S.q };
      $('#cats').scrollLeft = 0;
    }
    S.view = b.dataset.view;
    S.sort = S.view === 'radar' ? 'new' : 'disc';
    syncInputs();
    update();
  })
);
const clearAll = () => { S = { ...DEFAULT, view: S.view, cat: S.cat, sort: S.sort }; syncInputs(); update(); };
$('#clearBtn').onclick = clearAll;
$('#emptyClear').onclick = () => { S = { ...DEFAULT, view: S.view }; syncInputs(); update(); };
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); $('#q').focus(); }
  if (e.key === 'Escape') closeFilters();
});
// gaveta de filtros (mobile)
const openFilters = () => { $('#filters').classList.add('is-open'); $('#scrim').hidden = false; };
const closeFilters = () => { $('#filters').classList.remove('is-open'); $('#scrim').hidden = true; };
$('#openFilters').onclick = openFilters;
$('#closeFilters').onclick = closeFilters;
$('#scrim').onclick = closeFilters;
// tema
const applyTheme = (t) => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
applyTheme(store.get('theme', null));
$('#themeBtn').onclick = () => {
  const cur = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const next = cur === 'light' ? 'dark' : 'light';
  applyTheme(next);
  store.set('theme', next);
};
window.addEventListener('hashchange', () => { S = { ...DEFAULT, ...readHash() }; syncInputs(); update(); });

// ------------------------------------------------------------------ dados
async function load() {
  const r = await fetch(`${DATA_URL}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  const j = await r.json();
  META = j;
  ALL = (j.deals || []).filter((d) => d && d.price > 0);
  RADAR = (j.radar || []).filter((d) => d && d.price > 0);
  COUPONS = j.coupons || [];
  STREAMS = (j.streaming || []).filter((x) => x && x.price >= 0).map((x) => ({ group: 'streaming', ...x }));
  USED = (j.used || []).filter((d) => d && d.price > 0);
  return ALL;
}

function skeletons() {
  grid.replaceChildren(...Array.from({ length: 8 }, () => Object.assign(document.createElement('div'), { className: 'skeleton' })));
}

// ------------------------------------------------------------------ alertas
const NDEF = { on: false, min: 60, max: 100, cats: [], maxPrice: '', radar: false, coupons: false, streaming: false };
let N = { ...NDEF, ...store.get('alerts', {}) };
let seen = new Set(store.get('seen', []));

const sheet = $('#notifSheet');
function paintDual() {
  const a = $('#nMin'), b = $('#nMax');
  const pa = ((a.value - 50) / 50) * 100, pb = ((b.value - 50) / 50) * 100;
  a.style.setProperty('--a', `${pa}%`);
  a.style.setProperty('--b', `${pb}%`);
  $('#nRangeOut').textContent = `${a.value}% – ${b.value}%`;
}
function permText() {
  const p = $('#nPerm');
  if (!('Notification' in window)) { p.textContent = 'Este navegador não suporta notificações.'; p.className = 'hint is-warn'; return; }
  const m = { granted: 'Permissão concedida ✓', denied: 'Notificações bloqueadas — libere no cadeado da barra de endereço.', default: 'O navegador vai pedir permissão ao salvar.' };
  p.textContent = m[Notification.permission];
  p.className = `hint ${Notification.permission === 'denied' ? 'is-warn' : ''}`;
}
let nCatsSel = [];
function renderNCats() {
  const box = $('#nCats');
  const all = chip('Todas', nCatsSel.length === 0, () => { nCatsSel = []; renderNCats(); });
  box.replaceChildren(
    all,
    ...CATS.filter((c) => c.id !== 'all').map((c) => chip(c.short || c.label, nCatsSel.includes(c.id), () => { nCatsSel = toggle(nCatsSel, c.id); renderNCats(); }))
  );
}
function openSheet() {
  $('#nOn').checked = N.on;
  $('#nMin').value = N.min;
  $('#nMax').value = N.max;
  $('#nMaxPrice').value = N.maxPrice;
  $('#nRadar').checked = !!N.radar;
  $('#nCoupons').checked = !!N.coupons;
  $('#nStreaming').checked = !!N.streaming;
  nCatsSel = [...N.cats];
  const h = $('#nEveryHint');
  const off = LOCAL && !LOCAL.every;
  h.textContent = !LOCAL
    ? 'Os alertas são checados quando você abre a página.'
    : off
      ? 'A coleta automática está desligada (topo da página): os alertas só chegam quando houver uma coleta nova.'
      : `Os alertas chegam assim que cada coleta termina (${$('#every').selectedOptions[0].text}). Deixe a página aberta, pode ficar em segundo plano.`;
  h.className = `hint ${off ? 'is-warn' : ''}`;
  paintDual();
  permText();
  renderNCats();
  // tópicos ntfy (push no celular, gerados pelo coletor)
  const topic = META.ntfyTopic;
  $('#phoneBox').hidden = !topic;
  if (topic) {
    $('#ntfyMin').textContent = META.ntfyMin || 60;
    $('#topics').replaceChildren(
      ...[['', 'Todas 50%+'], ...CATS.filter((c) => c.id !== 'all').map((c) => [`-${c.id}`, c.short || c.label]), ['-radar', 'Radar de cupons'], ['-cupons', 'Cupons de loja'], ['-streaming', 'Assinaturas']].map(([suf, l]) =>
        Object.assign(document.createElement('a'), { href: `https://ntfy.sh/${topic}${suf}`, target: '_blank', rel: 'noopener', textContent: `${l} ↗`, title: `${topic}${suf}` })
      )
    );
  }
  sheet.showModal();
}
$('#notifBtn').onclick = openSheet;
$('#nMin').addEventListener('input', () => { if (+$('#nMin').value > +$('#nMax').value) $('#nMax').value = $('#nMin').value; paintDual(); });
$('#nMax').addEventListener('input', () => { if (+$('#nMax').value < +$('#nMin').value) $('#nMin').value = $('#nMax').value; paintDual(); });
$('#nMaxPrice').addEventListener('input', (e) => (e.target.value = onlyNum(e.target.value)));
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

$('#notifForm').addEventListener('submit', async (e) => {
  if (e.submitter?.value !== 'save') return;
  e.preventDefault();
  N = {
    on: $('#nOn').checked,
    min: +$('#nMin').value,
    max: +$('#nMax').value,
    cats: nCatsSel,
    maxPrice: $('#nMaxPrice').value,
    radar: $('#nRadar').checked,
    coupons: $('#nCoupons').checked,
    streaming: $('#nStreaming').checked,
  };
  if (N.on && 'Notification' in window && Notification.permission !== 'granted') {
    const p = await Notification.requestPermission();
    if (p !== 'granted') { N.on = false; toast('Permissão negada pelo navegador'); }
  }
  store.set('alerts', N);
  // ao ativar, o que já está na tela conta como visto — só avisamos do que for novo
  if (N.on) { [...ALL, ...RADAR, ...COUPONS, ...STREAMS].forEach((d) => seen.add(d.id)); saveSeen(); }
  sheet.close();
  paintBell();
  toast(N.on ? `Alertas ligados: ${N.min}–${N.max}% · ${N.cats.length ? N.cats.map((c) => CATS.find((x) => x.id === c).short).join(', ') : 'todas as categorias'}` : 'Alertas desligados');
});

$('#nTest').onclick = async () => {
  if (!('Notification' in window)) return toast('Navegador sem suporte a notificações');
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return toast('Permissão negada');
  permText();
  const d = [...ALL].sort(SORTS.disc)[0];
  showNotif(d ? { ...d, test: true } : null);
};

function matchAlert(d) {
  if (d.discount < N.min || d.discount > N.max) return false;
  if (N.cats.length && !N.cats.includes(d.category)) return false;
  if (N.maxPrice && d.price > +N.maxPrice) return false;
  return true;
}
function saveSeen() { store.set('seen', [...seen].slice(-3000)); }

async function showNotif(d) {
  let title = 'Garimpo';
  let body = 'Notificações funcionando!';
  if (d?.couponItem) {
    title = d.title;
    body = d.body;
  } else if (d) {
    title = `${d.discount != null ? `-${d.discount}%` : '🎟 Radar'} · ${d.title.slice(0, 70)}`;
    body = `R$ ${brl(d.price)}${d.oldPrice ? ` (era R$ ${brl(d.oldPrice)})` : ''} · ${STORES[d.store]?.name}${d.coupon ? ` · cupom ${d.coupon}` : ''}`;
  }
  const opts = { body, icon: d?.image || 'assets/icon-192.png', badge: 'assets/icon-192.png', tag: d?.id || 'test', data: { url: d?.url || location.href } };
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) return reg.showNotification(title, opts);
  } catch {}
  const n = new Notification(title, opts);
  n.onclick = () => window.open(opts.data.url, '_blank');
}

// Confere o que chegou de novo nos dados e dispara os alertas que batem com o filtro.
async function checkAlerts() {
  if (!N.on) return;
  const fresh = ALL.filter((d) => !seen.has(d.id));
  const freshRadar = RADAR.filter((d) => !seen.has(d.id));
  const freshCoupons = COUPONS.filter((c) => !seen.has(c.id));
  const freshStreams = STREAMS.filter((x) => !seen.has(x.id));
  [...fresh, ...freshRadar, ...freshCoupons, ...freshStreams].forEach((d) => seen.add(d.id));
  saveSeen();
  if (N.radar) {
    const r = freshRadar.filter((d) => (!N.cats.length || N.cats.includes(d.category)) && (!N.maxPrice || d.price <= +N.maxPrice));
    for (const d of r.slice(0, 3)) await showNotif({ ...d, radarItem: true });
  }
  if (N.coupons) {
    for (const c of freshCoupons.slice(0, 3)) await showNotif({ couponItem: true, id: c.id, title: `Cupom ${STORES[c.store]?.name}: ${c.code}`, body: c.discount || c.title || '', url: c.url || location.href });
  }
  if (N.streaming) {
    for (const x of freshStreams.slice(0, 3))
      await showNotif({ couponItem: true, id: x.id, title: `${x.service}: ${streamPrice(x).join('')}`, body: x.title, url: x.url });
  }
  const hits = fresh.filter(matchAlert).sort(SORTS.disc);
  for (const d of hits.slice(0, 5)) await showNotif(d);
  if (hits.length > 5) showNotif({ id: 'more', discount: hits[5].discount, title: `+${hits.length - 5} ofertas novas no Garimpo`, price: hits[5].price, oldPrice: hits[5].oldPrice, store: hits[5].store, url: location.href });
}
function paintBell() { $('#notifDot').hidden = !N.on; }

// ------------------------------------------------------------------ modo local (node server.mjs)
// O servidor local coleta no intervalo escolhido aqui e avisa a página assim que termina;
// as ofertas novas aparecem na hora, sem precisar atualizar. No GitHub Pages a coleta é diária.
let LOCAL = null; // status do servidor local, ou null no site publicado
const fmtMin = (iso) => {
  const m = Math.round((new Date(iso) - Date.now()) / 60000);
  return m <= 0 ? 'agora' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
};
function paintCollector() {
  const up = $('#updated');
  const label = $('span', up);
  if (!LOCAL) {
    up.classList.remove('is-running');
    label.textContent = META.updatedAt ? `atualizado ${ago(META.updatedAt)} · coleta diária` : 'sem dados';
    return;
  }
  up.classList.toggle('is-running', !!LOCAL.running);
  if (LOCAL.running) {
    label.textContent = 'coletando…';
    up.title = LOCAL.progress || 'Coletando ofertas nas lojas';
  } else {
    const parts = [META.updatedAt ? `atualizado ${ago(META.updatedAt)}` : 'sem dados'];
    if (LOCAL.nextAt) parts.push(`próxima em ${fmtMin(LOCAL.nextAt)}`);
    label.textContent = parts.join(' · ');
    up.title = LOCAL.lastError ? `Última coleta falhou: ${LOCAL.lastError}` : 'Última atualização dos dados';
  }
  $('#every').value = String(LOCAL.every);
  $('#f5').checked = !!LOCAL.f5;
  paintLive();
}

// ------------------------------------------------------------------ modo live (Telegram)
const agoSec = (iso) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso)) / 1000));
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`;
};
function paintLive() {
  const L = LOCAL?.live;
  const b = $('#liveBtn');
  if (!L) return;
  b.classList.toggle('is-on', !!L.on);
  b.setAttribute('aria-pressed', String(!!L.on));
  const how = L.mode === 'account' ? `pela sua conta (${L.user})` : 'pela prévia pública t.me/s';
  b.title = L.on
    ? `Live ligado, ${how}. ${L.lastPostAt ? `Último post há ${agoSec(L.lastPostAt)}.` : 'Esperando o primeiro post novo.'} Clique para desligar.`
    : 'Modo live: posts novos dos canais do Telegram entram na hora. Clique para ligar.';
  $('#tgBtn').classList.toggle('is-warn', !!L.error);
  if ($('#tgSheet').open) paintTg();
}
async function liveApi(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (LOCAL) LOCAL.live = j.live || (j.channels ? j : LOCAL.live);
  paintLive();
  if (!r.ok) throw new Error(j.error || r.status);
  return j;
}
function paintTg() {
  const L = LOCAL?.live || {};
  const err = $('#tgError');
  const logged = L.mode === 'account';
  let msg = L.error || '';
  if (L.gramjs === false && !msg) msg = 'Para entrar com sua conta, rode "npm install" na pasta do Garimpo. Sem conta, o live funciona pela prévia pública.';
  err.hidden = !msg;
  err.textContent = msg;
  $('#tgLogin').hidden = logged || L.gramjs === false;
  $('#tgConnected').hidden = !logged;
  $('#tgFoot').hidden = !logged;
  if (logged) $('#tgUser').textContent = L.user;
  const step = L.loginStep || 'creds';
  for (const el of document.querySelectorAll('#tgLogin [data-step]')) el.hidden = el.dataset.step !== step;
  $('#tgNext').textContent = step === 'creds' ? 'Enviar código' : 'Entrar';
  $('#tgChannels').replaceChildren(
    ...(L.channels || []).map((c) => {
      const li = document.createElement('li');
      const a = Object.assign(document.createElement('a'), { href: `https://t.me/${c.name}`, target: '_blank', rel: 'noopener', textContent: `@${c.name}` });
      const st = document.createElement('span');
      st.className = 'muted';
      st.textContent = c.paused
        ? `pausado até ${new Date(c.until).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
        : c.joined
          ? 'na hora, pela sua conta'
          : 'pela prévia t.me/s';
      li.append(a, st);
      if (logged && !c.joined) {
        const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn--ghost btn--sm', textContent: 'Seguir' });
        btn.title = `Entrar no canal @${c.name} com a sua conta, para os posts chegarem na hora`;
        btn.onclick = async () => {
          btn.disabled = true;
          try {
            await liveApi('api/telegram/join', { channel: c.name });
            toast(`Seguindo @${c.name}`);
          } catch (e) {
            toast(`Não consegui seguir: ${e.message}`);
            btn.disabled = false;
          }
        };
        li.append(btn);
      }
      return li;
    })
  );
}
function setupLive() {
  $('#liveBtn').hidden = false;
  $('#tgBtn').hidden = false;
  $('#liveBtn').onclick = async () => {
    const on = !LOCAL?.live?.on;
    try {
      await liveApi('api/live', { on });
      toast(on ? 'Live ligado: posts novos do Telegram entram na hora' : 'Live desligado');
    } catch {
      toast('Não consegui mudar o modo live');
    }
  };
  const tg = $('#tgSheet');
  $('#tgBtn').onclick = () => {
    paintTg();
    tg.showModal();
  };
  $('#tgClose').onclick = () => tg.close();
  tg.addEventListener('click', (e) => { if (e.target === tg) tg.close(); });
  $('#tgNoAccount').onclick = () => tg.close();
  $('#tgLogout').onclick = async () => {
    try {
      await liveApi('api/telegram/logout');
      toast('Saiu da conta. O live segue pela prévia pública.');
    } catch (e) {
      toast(`Erro: ${e.message}`);
    }
  };
  $('#tgLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const step = LOCAL?.live?.loginStep || 'creds';
    const btn = $('#tgNext');
    btn.disabled = true;
    try {
      if (step === 'creds') await liveApi('api/telegram/login', { apiId: $('#tgApiId').value.trim(), apiHash: $('#tgApiHash').value.trim(), phone: $('#tgPhone').value.trim() });
      else if (step === 'code') await liveApi('api/telegram/code', { code: $('#tgCode').value });
      else await liveApi('api/telegram/password', { password: $('#tgPass').value });
      if (LOCAL?.live?.mode === 'account') toast(`Conectado como ${LOCAL.live.user}`);
    } catch (err) {
      toast(`Telegram: ${err.message}`);
    } finally {
      $('#tgPass').value = '';
      btn.disabled = false;
      paintTg();
    }
  });
}

// Recarrega os dados que o servidor local já tem (parciais ou finais) e mostra na hora.
async function refreshFromServer({ final } = {}) {
  try {
    await load();
    renderStats();
    update();
    if (final) toast(`Coleta concluída: ${ALL.length} ofertas 50%+, ${RADAR.length} no radar, ${COUPONS.length} cupons`);
    await checkAlerts();
  } catch {}
}

async function saveLocalSettings(patch) {
  const r = await fetch('api/settings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
  if (!r.ok) throw new Error(r.status);
  LOCAL = await r.json();
  paintCollector();
}

async function connectLocal() {
  try {
    const r = await fetch('api/status', { cache: 'no-store' });
    if (!r.ok) return false;
    LOCAL = await r.json();
  } catch {
    return false;
  }
  $('#everyBox').hidden = false;
  $('#f5Box').hidden = false;
  setupCep();
  setupLive();
  paintCollector();
  $('#every').addEventListener('change', async (e) => {
    const every = +e.target.value;
    try {
      await saveLocalSettings({ every });
      toast(every ? `Coleta completa ${e.target.selectedOptions[0].text}` : 'Coleta automática desligada');
    } catch {
      toast('Não consegui salvar o intervalo');
    }
  });
  $('#f5').addEventListener('change', async (e) => {
    try {
      await saveLocalSettings({ f5: e.target.checked });
      toast(e.target.checked ? 'F5 agora refaz a coleta inteira' : 'F5 só recarrega a página');
    } catch {
      toast('Não consegui salvar a opção');
    }
  });
  const es = new EventSource('api/events');
  es.addEventListener('status', (ev) => { LOCAL = JSON.parse(ev.data); paintCollector(); });
  es.addEventListener('live', (ev) => { if (LOCAL) { LOCAL.live = JSON.parse(ev.data); paintLive(); } });
  es.addEventListener('progress', (ev) => { if (LOCAL) { LOCAL.progress = JSON.parse(ev.data).progress; paintCollector(); } });
  // uma fonte terminou: o que ela trouxe aparece na hora, sem esperar o resto
  es.addEventListener('partial', () => refreshFromServer());
  // coleta inteira terminou
  es.addEventListener('updated', () => refreshFromServer({ final: true }));
  // F5 com a opção ligada: refaz a coleta inteira
  const nav = performance.getEntriesByType('navigation')[0];
  if (LOCAL.f5 && nav?.type === 'reload' && !LOCAL.running) {
    fetch('api/collect', { method: 'POST' }).then(() => toast('F5: coletando tudo de novo…')).catch(() => {});
  }
  return true;
}

// ------------------------------------------------------------------ boot
(async () => {
  syncInputs();
  skeletons();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const isLocal = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) && (await connectLocal());
  try {
    await load();
  } catch {
    ALL = [];
  }
  renderStats();
  paintCollector();
  if (!ALL.length && !RADAR.length && isLocal && LOCAL?.running) $('#updated span').textContent = 'primeira coleta… (leva alguns minutos)';
  update();
  paintBell();
  checkAlerts();
  setInterval(() => { renderStats(); paintCollector(); }, 30000);
})();