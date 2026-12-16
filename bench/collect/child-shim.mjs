// Fake `chrome --dump-dom <url>`: answers after CHROME_MS (scaled by the patched setTimeout).
const CHROME_MS = +(process.env.BENCH_CHROME_MS || 8000);
const ads = Array.from({ length: 50 }, (_, i) => ({ subject: `Placa de Video RTX 3060 12GB ${i}`, listId: 1000 + i, url: `https://olx.com.br/a${i}`, price: 'R$ 1.200', properties: [], olxPay: { transactionalSellerRating: 4.8 } }));
const olxPage = `<script>self.__next_f.push([1,${JSON.stringify(JSON.stringify({ ads }))}])</script>`;
export function execFile(file, args, opts, cb) {
  const url = args[args.length - 1];
  const s = globalThis.__benchStats;
  s.chrome++;
  s.live = (s.live || 0) + 1;
  s.chromeMax = Math.max(s.chromeMax, s.live);
  const out = url.includes('pichau') ? '<a data-cy="list-product" href="/x"><h2>x</h2></a>' : url.includes('terabyte') ? '<div class="product-item__name"></div>' : url.includes('olx') ? `${olxPage} olx-adcard` : '';
  setTimeout(() => { s.live--; cb(null, out, ''); }, CHROME_MS);
}
export * from 'node:child_process';
