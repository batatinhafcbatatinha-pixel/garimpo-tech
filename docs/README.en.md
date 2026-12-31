# garimpo

[Português (Brasil)](../README.md) | **English**

Computer hardware deals with **50% off or more**, coupons included, at the main stores in Brazil. Only **new products** from **good brands** appear.

**CPU · GPU · Monitors · TVs · Laptops · SSD · RAM · Motherboards · Power supplies · Cases · Coolers · Video games · Controllers · Keyboards · Mice · Headsets** — plus **subscription deals** for gaming, AI, software and streaming.

Motherboards show how many PCIe x16 slots they have (can you use more than one graphics card?), which generation (PCIe 3.0/4.0/5.0) and how many M.2 NVMe slots, read from the KaBuM spec sheet, including for deals from other stores. Processors and graphics cards also show the PCIe generation (and the lanes, when the card is not x16).

TVs: LG, Samsung, Sony and TCL only. Each one shows (and filters by) size, resolution (HD, Full HD, 4K, 8K), refresh rate in Hz, panel type (OLED, QD-OLED, Neo QLED, QNED, QLED, Mini LED, NanoCell, LED) and operating system (Google TV, Tizen, webOS…), when the title includes them.

## Branches

| Branch | Purpose |
|---|---|
| **`main`** (this one) | **Local** version, to run on your PC. You choose on the page how often the scrape runs, and deals appear on screen as soon as it finishes. |
| **`site`** | **Online** version, published by GitHub Actions once a day at https://batatinhafcbatatinha-pixel.github.io/garimpo-tech/. It has no interval selector. |

## Using it on your PC

Double-click **`Abrir Garimpo.bat`**, or:

```bash
node server.mjs --open     # http://localhost:4322
```

Keep the window open. At the top of the page there are two options:

- **"Coletar a cada"** (Collect every): the interval of the full scrape (off, 10 or 15 min, 30 min, 1, 3, 6, 12 or 24 h).
- **"F5 coleta"** (F5 collects): when on, pressing F5 (reloading the page) redoes the full scrape. When off, F5 only reloads the page.

You do not have to wait for the scrape to finish. The deals from each source (KaBuM, Telegram, Promobit, Pichau...) appear on the page as soon as that source finishes, and alerts fire right away.

**Expired:** ended deals and coupons are deleted, both here and in the online version. These are the ones Promobit stopped approving, Telegram posts marked as "esgotado" (sold out) or "encerrado" (ended), coupons with a "esgotou CODE" (CODE ran out) notice, and KaBuM flash deals past their deadline. Items from directly scraped stores that disappeared from the store are removed too.

**Expiry:** every deal has a deadline (`scraper/fresh.mjs`), and the page hides by itself whatever expires between scrapes.

- Telegram or Promobit post: 72 h from the date of the post (`POST_HOURS`); 48 h in the radar (`RADAR_HOURS`).
- Directly scraped store: 36 h without the price being seen again (`SEEN_HOURS`), or 15 days at the same price (`DEAL_DAYS`). After that it is the regular price, not a deal. It only returns if the price drops by more than 3%.
- Price checked at the store (`scraper/links.mjs`): before saving, posts linking to Mercado Livre, Amazon and KaBuM are opened. Sold out, or 15% more expensive than in the post, and the deal is removed (60% if the post has a coupon). Shopee and Magalu do not show the price, so they only follow the deadline.
- Used: 36 h without the listing being seen again. On Enjoei, sold listings are removed right away.

In the online version, `scraper/check.mjs` checks the finished file and blocks publishing if it finds a stale deal.

## Live mode (PC only)

**Live** button at the top of the page. When on, new posts from the Telegram channels show up on the page and fire alerts within seconds, without waiting for the scrape. It is meant for store live streams, when a deal sells out in minutes. It stays on until you turn it off, even if you close and reopen Garimpo.

Live works in two ways (paper plane button, next to Live):

- **With your Telegram account (recommended):** Telegram sends each post instantly. Garimpo does not poll the channels, so there is no risk of your IP being rate limited. To connect:
  1. At [my.telegram.org/apps](https://my.telegram.org/apps), create an app (any name) and copy the `api_id` and `api_hash`.
  2. In the panel, fill in both and your phone number with country code. Enter the code that arrives on Telegram (and the password, if the account has two-step verification).

  Each person uses their own account. Garimpo only **reads** the channels in the list: it sends no messages and only joins a channel when you click **Seguir** (Follow). Channels the account does not follow are still read through the public preview.

  The session is stored in `data/local/telegram-session.txt`, outside git. It gives full access to your account: do not share that file. **Sair da conta** (Log out) in the panel deletes the session.
- **Without an account:** reads only the first page of each channel's public preview (`t.me/s/<channel>`), one at a time, with 2 to 5 s between them, and repeats every 45 to 90 s. If Telegram refuses, it waits 1, 2, 4, 8 minutes (up to 15). After 5 failures in a row, that channel is paused for 30 min.

To log in with the account, Garimpo uses the gramjs library. `Abrir Garimpo.bat` installs it the first time (`npm install`). Without it, live works only through the public preview.

If a full scrape is running at the same time, whatever live brought in is reapplied when it finishes. Sold-out coupons also stay out.

## Price history (PC only)

On every scrape, Garimpo stores the lowest price of the day for each model, merging all stores (`data/local/history.json`, 90 days). From KaBuM, every product read is included, not just deals, and that is what gives the regular price. A price that is only available with a coupon is stored separately and does not count.

With this, the advertised discount is checked. The reference is the **median of the prices in the 30 days before the deal appeared**. If, against it, the real discount is below 50%, the deal **disappears** from the 50%+ list. It does not go to the radar or anywhere else. Those that pass show "lowest in 30 days · median" on the card. The footer shows how many were removed for an inflated price.

The same applies to the **Coupon radar**, where posts without a "from" price go. If the model has history, the post's price is compared with the median. With a real discount of 50% or more, the post moves up to the 50%+ list, with the median as the "from" price. Below that, it is removed from everything. Without history, it stays on the radar.

While our history for a model is short, the **Zoom** history is also used (Buscapé is the fallback; both have the same data). The lookup applies only to deals that passed 50% by the advertised price, with at most 40 models per scrape, one query at a time and a 24 h cache. Once the model has a price on 20 of the last 30 days in our history, Zoom is no longer queried for it. With less than 7 days of data, the deal follows the old rule (the store's "from" price).

The model is recognized by the code in the title (e.g. `5700X`, `SN770`, `G502`). A product without an identifiable model code does not go through this check.

On your PC, Pichau and Terabyte work: Cloudflare lets headless Chrome through from a residential IP and blocks the ones coming from GitHub's servers. Requires Node 20+ and Chrome or Edge installed. The data, the interval, the history and the Telegram session live in `data/local/`, outside git.

Tests: `npm test`.

## Used items (OLX and Enjoei)

The **Usados** (Used) tab shows only what is worth buying used:

- **Price:** at most 70% of the new price (`USED_MAX_RATIO`), which is the median of the lowest new price per day in our history (30 days, all stores). Graphics cards are matched by chip and memory, any brand. Consoles by model. Everything else by model code. The used item also cannot cost more than the median of the other used listings of the same model collected in that run.
- **Inflated "new" price:** discontinued parts are sometimes only sold "new" on marketplaces at absurd prices. If the new price is more than 2.5× the used median, it is ignored. In that case, and when the model has no new price, the comparison is against the other used listings: at most 80% of their median (`USED_VS_USED`), with at least 3 listings (`USED_MARKET_MIN`). The card says which reference was used.
- **Scams:** below 40% of the used median (or 25% of the new price, when there are no used listings to compare) is discarded.
- **Condition:** on OLX, only "Novo", "Usado - Excelente" or "Usado - Bom". Everywhere, listings that mention defects, damage, burnt, "for parts", cracked screen, mining, "read the description"… in the title or, on Enjoei, in the description are dropped. "No defects" and "never mined" pass.
- **Seller:** on OLX, rating 4.5 or higher (`OLX_MIN_RATING`; no rating means out). On Enjoei, only sellers with Enjoei's own experienced-seller badge with at least 5 sales (`ENJOEI_MIN_SALES`) and a rating of 4.5 or higher over at least 3 reviews (`ENJOEI_MIN_RATING`, `ENJOEI_MIN_REVIEWS`; no reviews means out).

OLX is read with headless Chrome (like Pichau), so it only works on the PC. Enjoei uses the public search and also works online. Mercado Livre is left out: it refuses even the automated browser. A listing that disappears from search leaves the list. If a platform is down, the previous ones stay for up to 36 h.

## Shipping to your CEP (PC only)

Above the deals there is a **CEP p/ frete** field. Without a CEP, nothing happens. With a CEP, each card gets **Calcular frete** (Calculate shipping). Garimpo opens the deal's page in a hidden Chrome (Playwright, no window), types the CEP and shows the cheapest shipping, the delivery time and the total. Hover to see every option. Takes 5 to 20 s. The result is kept for 6 h and Chrome closes by itself after 3 min without use.

| Store | Shipping |
|---|---|
| KaBuM, OLX, Amazon | real price and delivery time for the CEP |
| Terabyte | the page does not calculate: shows free shipping when the store advertises it |
| Enjoei | login only: shows "free shipping" when the listing has it |
| Pichau, Mercado Livre, Shopee, Magalu, AliExpress, Pato Loco | "see the store" (they block the automated browser or require login) |

The server only quotes deals that are in the list: the page sends the deal id, never an address.

## Five views

| View | What it is |
|---|---|
| **50%+ OFF** | Proven discount: the "from" price advertised by the store (or the regular price of the same model on KaBuM) against the current price. |
| **Radar de cupons** (Coupon radar) | Coupon posts for hardware (Telegram and Promobit) that do not include the "from" price. 50% cannot be guaranteed, but they are usually the best prices of the moment. |
| **Usados** (Used) | OLX and Enjoei: good condition, well-rated seller and a price well below new (see above). |
| **Cupons de loja** (Store coupons) | General coupons, such as "R$ 250 OFF over R$ 999" at Mercado Livre, Amazon, Shopee, Magalu, AliExpress and KaBuM. |
| **Assinaturas** | Gaming (Game Pass, EA Play, Rockstar GTA+), AI (ChatGPT, Claude, Gemini), software (Microsoft 365, Adobe, Canva) and streaming subscriptions (Netflix, Spotify and more) posted on Telegram and Promobit in the last 7 days (`STREAMING_HOURS`). Shows the price per month or per year, the "from" price and discount when the post gives them, and how long the price lasts ("for 12 months"). Internet or mobile plans "with Netflix included" are left out. |

## Sources

```
scraper/scrape.mjs → data/deals.json
  ├─ KaBuM          public catalog API
  ├─ Pichau         headless Chrome (works only on the PC)
  ├─ Terabyte       headless Chrome (on GitHub, only partly)
  ├─ Amazon         search with discount filter
  ├─ Pato Loco      category pages
  ├─ Promobit       aggregator (coupons from ML, Shopee, Magalu, Amazon, KaBuM, Pichau, Terabyte)
  ├─ Telegram       channels' public preview (t.me/s/<channel>): Mercado Livre, Shopee, AliExpress…
  ├─ OLX            used items, headless Chrome (works only on the PC)
  └─ Enjoei         used items, public search
```

Default channels: `pcdofafapromo`, `ofertasbenevides`, `ofertasdecomputador`, `EconoMister`, `LinksBrazil`, `gamerdasofertas`, `linguicapromocoes`, `ofertasportateis`. To change them, use `TELEGRAM_CHANNELS=channel1,channel2` (environment variable or repository variable).

Filters applied to all sources (except the Used tab): only new products (discards used, refurbished and open box), only computer hardware, and only brands from the good list of each category. Duex, Positivo, Multilaser, Vaio/Compaq BR, Afox, Goline, BRX, Redragon and similar are blocked (`scraper/classify.mjs`).

## Alerts

- **In the browser**: *Alertas* button. You choose the discount range, the categories, the maximum price and whether you also want notices from the radar and store coupons. In the local version, alerts arrive as soon as each scrape finishes.
- **On your phone**: **ntfy** app (Android/iOS). Subscribe to the topics shown in the alerts panel (including `<topic>-tv` and `<topic>-streaming`). The local scrape and the GitHub one push to them.

## Limitations

- The Mercado Livre, Magalu, Shopee and GK Informática sites block even automated browsers. ML, Shopee and Magalu arrive through Telegram and Promobit; GK has no source yet.
- In the online version, and on the PC while a model's history is still short and Zoom does not have that model, the "from" price is what the store advertises. Stores tend to inflate that value. Always check the page before buying.
- Telegram coupons run out fast and some are valid only for selected items or in the app.
