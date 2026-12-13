# Market Intelligence Scanner V3 — update only

Replace files at these exact paths in the existing GitHub repository (main branch). Do not upload this ZIP as a file or create an enclosing folder.

- `index.html` (replace)
- `assets/app.mjs` (replace)
- `assets/engine.mjs` (replace)
- `assets/data.mjs` (replace)
- `assets/replay.mjs` (new)
- `tests/advanced.test.mjs` (replace: fixture updated to represent a strong close and sufficient structural room)
- `tests/replay.test.mjs` (new)

Keep the existing `.github/workflows/pages.yml`, `assets/style.css`, `assets/stream.mjs`, scripts, and other files. Commit changes together; existing Publish scanner GitHub Actions workflow runs the tests and deploys. If upload is split across commits, wait for the final deployment. Refresh the deployed page with Ctrl+F5. Existing local paper portfolio and settings remain in browser storage.

## Changes
- Evaluate each enabled strategy and both sides separately; prefer a valid candidate over a blocked high-score candidate. Reject ambiguous competing valid directions. Stronger candle-close, expansion volume, friction and nearest structural obstacle filters. These are research hypotheses, not fitted or validated improvements in returns.
- Historical replay uses next-minute executable quote approximation, same slippage/fee/funding-reserve model as paper exits, unleveraged capital cap, equity-adjusted position sizing, daily realized-loss pause (UTC), stop-first ambiguity handling and conservative gap handling. One position per replay track. Actual spread/order flow/liquidity unavailable; historical BTC 15m context is used for non-BTC contracts when data is available. The final open position is excluded, as before.
- Independent combined and seven strategy reports, first 70% and last 30% chronological outcomes, rejection reason counts, trade outcome list and CSV. The last 30% is not truly independent once results have influenced settings. The flags are review prompts, not automatic approvals. Individual strategy toggles are available in Settings; all seven remain enabled by default unless manually changed. Independent replays always test all seven.
- WebSocket watches broader eligible universe where possible; REST ticker screening covers the catalog; deep analysis still rotates by batch. Restored STOP control between auto scans. Browser must remain open. Existing key-free GitHub Pages architecture retained.

## Check after deploy
1. Backtest BTCUSD 7 days using the same capital, fees, risk and settings as before. Results are not directly comparable because V2 position sizing was inconsistent with paper trading. No promise that the new result will be positive.
2. Run 30 and 90 days for BTCUSD, ETHUSD, and other liquid contracts. Review independent strategy results and trade counts. Do not enable/disable based on ten trades; reserve fresh data for validation after any changes.
3. Confirm live scan, alternative setup checks and paper-trade flow. 22 local Node unit tests passed (including synthetic LONG and SHORT paths). Live exchange integration, browser end-to-end behavior and actual profitability were not reverified here.
4. Telegram integration is not part of this update. No API key is required. No real order execution.
