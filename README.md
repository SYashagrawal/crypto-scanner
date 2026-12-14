# V4.1 — Read [README-V4.1.md](README-V4.1.md) first

This is the complete recovery repository. Older V2 documentation below is historical; the V4 guide is UPDATE-V4.md. For current file locations use assets/v4.1/.

# Market Intelligence Terminal — GitHub Edition V2.0

Complete static application for Delta Exchange India perpetual futures research. No external hosting, subscriptions, API keys, or real order execution. The browser runs the scanner; GitHub serves the dashboard and can generate historical snapshots and official headlines. No strategy is represented as profitable or validated for real money.

## Deploy on GitHub (only)

1. Extract this ZIP. Create a **public** repository at https://github.com/new (name: `crypto-scanner`, default branch `main`).
2. Upload the **contents** of the extracted folder into the repository root. Include `index.html`, `assets`, `tests`, `scripts`, `.github/workflows/pages.yml`, `.nojekyll`, `.gitignore`, and this README. Do not upload the ZIP itself. If GitHub's browser uploader omits hidden folders, create `.github/workflows/pages.yml` manually using Add file → Create new file and paste the supplied YAML. GitHub Desktop or `git push` also preserves them.
3. Repository → Settings → Pages → Build and deployment → Source: **GitHub Actions**. This is the recommended mode (publishes tests, headlines and optional snapshots). If first push ran before Pages was enabled, open Actions → Publish scanner → Run workflow → Run workflow again. The workflow must succeed.
4. Open the Pages URL shown in Settings → Pages, normally `https://YOUR-USERNAME.github.io/crypto-scanner/`. Press **Scan now**. Turn **Auto scan ON** to repeat; keep the tab open and the computer awake. Initial REST data can take time. STREAM shows public socket status. Select a row for a chart, levels and reasons. Only current LONG/SHORT statuses can open paper positions.
5. If you prefer branch hosting, choose Deploy from a branch → main → /(root). Core scanner works, but generated headlines/snapshots are not published by that mode. Use GitHub Actions mode for all features.

### API keys
No key required for public market data. Never paste Delta secret keys into frontend code, repository, or browser storage. All trades are paper simulations; no account access or automatic exchange execution. The public endpoints are `https://api.india.delta.exchange/v2` and documented alternate `https://cdn.india.deltaex.org/v2`, with public socket `wss://public-socket.india.delta.exchange`. See https://docs.delta.exchange/.

### Optional GitHub-only scheduled snapshot
Settings → Secrets and variables → Actions → Variables → New repository variable → `ENABLE_HOURLY_SNAPSHOT` = `true`. The included workflow attempts hourly historical snapshot and headline refresh. This does NOT create an always-on intraday scanner; GitHub scheduling and publishing are delayed/non-guaranteed and may be disabled by inactivity. Historical snapshots cannot be used for paper entry. Alternatively Actions → Publish scanner → Run workflow → enable snapshot. Leave variable unset to avoid recurring builds. No paid hosting is required.

## What's included
- Automatic liquid USD-turnover perpetual catalog, rotating batches, 1m/5m/15m/1h/4h candles, dynamic directional scores, trend/range/volatility filters, closed candles and anti-chase checks.
- Trend pullback, breakout, breakout retest, liquidity sweep, range rejection, momentum expansion, compression breakout. Each candidate is assessed independently for long/short; the strongest is reported. Scores are fixed heuristic weights, not calibrated probabilities.
- Public WebSocket compact ticker, top-10 order book imbalance, two-minute signed trade volume and taker imbalance, funding, mark/spot basis, REST fallback, stale-data protection. Opposing book + taker pressure can veto an otherwise valid trade; missing optional flow data is displayed as unavailable, not fabricated. OI change is between scans, not a constant-duration statistic. No liquidation feed is assumed.
- Risk-based entry/target/stop, estimated fees, slippage and funding reserve, capped unleveraged paper exposure, max paper positions and realized daily loss limit. Intraday time exit is six hours. No guarantee a real order could fill at those prices.
- Paper portfolio, manual close, stop/target/time exits on observed quotes, CSV export, realized performance metrics, persistent browser journal. Offline periods can miss price touches. Position quantity is a USD-equivalent underlying amount, not Delta contract lot size or INR account settlement. No exchange orders.
- Historical replay up to 90 days subject to data availability; paginated candles, next-bar execution, conservative stop-first on ambiguous bars, no look-ahead, fixed cost assumptions and separate final 30% reporting. No historical order flow, BTC market filter, true funding or full book; historical results therefore evaluate core strategy only. Final 30% reporting is not independent model validation if settings are tuned on that period. Open trade at end excluded. No ML model or statistically calibrated probability is claimed.
- Official Fed/SEC headlines on GitHub deployment (if feeds accessible), manual event pause and calendar links. Headlines are event-awareness only, not automated news direction or a full crypto news feed.

## Suggested first-use workflow
Scan → select highest qualified setup → read blocking conditions and live quote freshness → paper trade → review journal/portfolio. WAIT means no valid entry yet, not an instruction to trade. EXPIRED means rescan. No trade quota; do not lower filters merely to produce signals. Run replay on several symbols and time windows, then forward paper test. The default capital is USD-equivalent 10,000; risk 0.5%, minimum net R:R 1.5, daily realized loss limit 2%, max 2 paper positions. Change in Settings if needed. Default batch 24 contracts, scan interval 60 seconds **after each completed scan**. Auto scan is not tick-by-tick signal generation.

## Reliability and verification
Run `node --test tests/*.test.mjs` on Node 22. Tests include synthetic valid LONG/SHORT, stale/future/gapped candles, risk filters, paper outcomes, compact WebSocket decoding, order-flow veto and REST fallback. Tests do not demonstrate real-data profitability. Live exchange and GitHub deployment were not verified in the build environment (network DNS unavailable). Browser REST requests depend on exchange CORS/CDN access; if denied, GitHub Pages cannot proxy arbitrary requests. Socket disconnects reconnect automatically; REST fallback still needs CORS for candles. Never infer an actionable signal from a snapshot or stale data. In a closed/background tab browsers may suspend timers, and the system cannot guarantee monitoring. GitHub Pages is static, and GitHub Actions is not a permanent server.

## Troubleshooting
- Pages 404: verify main branch, root index.html, source GitHub Actions, and successful workflow; check exact URL from Settings.
- Data unavailable: inspect Data errors & limitations, browser developer console and network tab; confirm https://api.india.delta.exchange/v2/tickers?contract_types=perpetual_futures is reachable. No API key fixes CORS. If direct public REST is blocked, the historical snapshot is research-only, not a real-time workaround.
- No qualified signal: inspect WAIT reason, score, liquidity, and net R:R. No forced entry; market and data may legitimately fail conditions.
- Stream unavailable: scanner uses REST where possible, but advanced live flow fields may be missing.
- News unavailable: use linked official calendars; feed may be blocked. Do not treat missing headlines as absence of events.
- Backtest API errors: reduce requested period, or choose an older and more liquid contract. Long periods can take many requests; no fabricated data.

## Local check (optional, not required for hosting)
`python -m http.server 8000` then open http://localhost:8000; don't double-click index.html because modules require HTTP. `node --test tests/*.test.mjs` runs the offline unit test suite. Source: `assets/engine.mjs` (signal + paper risk), `assets/data.mjs` (REST + replay), `assets/stream.mjs` (public feed), `assets/app.mjs` (UI). GitHub official hosting documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages.
