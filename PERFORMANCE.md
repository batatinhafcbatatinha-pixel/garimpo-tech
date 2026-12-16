# Performance notes

## 2026-12-16 — collect wall time: start the used-listing searches earlier

### What was measured first

The collector (`scraper/scrape.mjs`) is network-bound with deliberate politeness pauses; CPU work is tiny.
Phase timings from the last five GitHub Actions runs (`gh run view <id> --log`, log timestamps):

| Phase (sequential before this change) | Typical duration |
|---|---|
| KaBuM (alone, feeds the reference prices) | ~1–1.5 min |
| Promobit, Telegram, Amazon, Pato Loco, Pichau, Terabyte (parallel) | ~1–2 min |
| Motherboard sheets | ~5–15 s |
| Zoom/Buscapé external history (paused 3–6 s between requests) | 1.7–4.5 min |
| **Used listings (OLX via Chrome + Enjoei)** | **3.5–8 min** |

The used-listing searches (OLX, Enjoei) do not depend on the price history; only the judging step does.
They ran strictly after the Zoom/Buscapé phase anyway. Now `fetchUsed()` starts them right after the main
sources finish, so they overlap the motherboard-sheet and Zoom/Buscapé phases (different sites, so no
site gets more traffic). Judging still waits for the saved history, as before.

CPU hot spots checked and left alone (too small to matter next to minutes of network time):

| Measurement (local data: 259 deals, 1,972 history models) | Result |
|---|---|
| `build()` with history verification | 1.9 ms per call (median of 3 × 20 calls) |
| `indexHistory()` (once per collect) | ~62 ms |
| `node server.mjs` ready (first `/api/status` answer) | ~530 ms (median of 5) |
| `node server.mjs` idle working set | ~54 MB (median of 5) |
| One `chrome --headless=new --dump-dom` on a local page, fresh profile vs reused profile | 118 ms vs 147 ms (median of 6): reusing profiles does not help |

### Result

Offline, time-scaled replay of a whole collect (`bench/collect/`): `fetch` and Chrome are mocked with fixed
latencies (300 ms per HTTP request, 8 s per Chrome page), every timer runs 20× faster, and the result is
scaled back. The latencies are assumptions. Real network is slower and the used phase is longer than in
this model, so the real saving should be at least this large in absolute terms, but this was not measured
against the live sites.

| Metric | Before | After |
|---|---|---|
| Simulated full collect (median of 5, interleaved) | 339 s | 275 s (−19%) |
| HTTP requests per collect | 167 | 167 |
| Chrome page loads per collect | 29 | 29 |
| Max Chrome instances at once | 2 | 2 |
| Output `deals.json` (ignoring timestamps) | — | identical |

Commands:

```sh
# before: git archive <old commit> scraper | tar -x -C /some/dir ; then
node bench/collect/run.mjs /some/dir/scraper 1   # before
node bench/collect/run.mjs scraper 1             # after (alternate the two, several runs, take medians)
npm test
```

`bench/collect/run.mjs` needs a local data set in `data/local` (from a real local collect). It works on a
temp copy and never touches the network.

### Not changed, and why

- **One persistent Playwright Chrome for Pichau/Terabyte/OLX** instead of one `--dump-dom` process per page:
  launches are cheap here (~120 ms), concurrency is already capped at 2, and `scraper/frete.mjs` documents
  that Cloudflare rejects the automated browser on Pichau. It would risk breaking those sources.
- **Shorter pauses / more parallel requests per site**: the pauses are there to avoid rate limits and blocks.
- **Server idle memory and startup**: ~54 MB / ~0.5 s, mostly Node itself; `telegram` and `playwright-core`
  are already loaded lazily, only when used.
- **Front-end**: plain JS/CSS with no build step (~70 KB total). Not a bottleneck.
- The GitHub Actions workflow runs the `site` branch. This change reaches the published collector only after
  it is merged there.
- Pre-existing test failure: `poller: 1ª leitura só marca onde parou…` in `test/live.test.mjs` fails the same
  way before and after this change. The fixture posts are dated 2026-11-27, older than `COUPON_HOURS`.
