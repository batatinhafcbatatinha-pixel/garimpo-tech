// Offline, time-scaled benchmark of a full collect (scraper/scrape.mjs). No network access: see preload.mjs.
//
//   node bench/collect/run.mjs [scraperDir] [runs]
//
// Needs a local data set in data/local (deals.json + history.json, from a real local collect).
// Each run works on a fresh temp copy, with external-history.json empty (so Zoom/Buscapé lookups happen)
// and every previous deal marked as seen now. Prints one @@bench JSON line per run.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const scraper = resolve(process.argv[2] || join(ROOT, 'scraper'));
const runs = +(process.argv[3] || 1);
const local = join(ROOT, 'data', 'local');
for (let i = 0; i < runs; i++) {
  const dir = mkdtempSync(join(tmpdir(), 'garimpo-bench-'));
  try {
    copyFileSync(join(local, 'history.json'), join(dir, 'history.json'));
    writeFileSync(join(dir, 'external-history.json'), '{}');
    const prev = JSON.parse(readFileSync(join(local, 'deals.json'), 'utf8'));
    const now = new Date().toISOString();
    for (const d of [...(prev.deals || []), ...(prev.radar || [])]) d.lastSeen = now;
    writeFileSync(join(dir, 'deals.json'), JSON.stringify(prev));
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'bench/collect/preload.mjs')).href, join(scraper, 'scrape.mjs')], {
      env: { ...process.env, DATA_FILE: join(dir, 'deals.json'), PARTIAL: '', NTFY_TOPIC: '', PREV_URL: '' },
      encoding: 'utf8',
    });
    const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@bench'));
    console.log(line || `run failed (exit ${r.status}): ${(r.stderr || '').slice(-300)}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
