# V4.1 deployment recovery — full repository

This package includes the entire V4 application, not just a patch. The trading rules and configuration keys are unchanged. All browser modules are now served from `assets/v4.1/`, and tests, Telegram and snapshot scripts use that exact same version. A startup guard reports module failures and keeps scan controls disabled until initialization. A favicon is included.

## Upload
1. Extract this ZIP. Upload all contents (including hidden `.github` folder) to the existing repository root, replacing matching files. Do not upload the ZIP itself or nest the files in another folder. Old files directly inside `assets/` are unused; do not remove `assets/v4.1/`. For a clean repository, delete obsolete root asset files only after deployment is successful.
2. Check `index.html` and `assets/v4.1/engine.mjs` are in the correct locations on main. The latter exports STRATEGIES.
3. Settings → Pages → Source: GitHub Actions. Actions → Publish scanner → Run workflow (main), or allow push workflow to finish. Check build AND deploy are green. Existing Telegram secrets and repository variables are unchanged.
4. Open the existing Pages URL in a new incognito window or append `?v=4.1` once. Verify the page says V4.1 and the notice starts `V4.1 ready`. In DevTools Network verify `assets/v4.1/boot.mjs`, `app.mjs` and `engine.mjs` return 200. Click Scan now. Confirm the catalog populates or an explicit API error is shown.
5. Settings should display seven strategies. Backtest should expose Export full research JSON. Run the 7-day replay before the longer tests in UPDATE-V4.md. No need to reset the browser storage; existing paper positions and settings are preserved on the same origin.

## Validation
Run `node --test tests/*.test.mjs` from the repository root. The package includes a module graph test, named export test and actual entry initialization against a minimal mocked DOM/network. Real Chromium navigation was blocked in the build environment, so deployed browser behavior and live exchange connectivity remain unverified. This is a deployment fix, not evidence of improved trading performance.

The original V4 ZIP already exported STRATEGIES. A stale or mixed version is the likely cause of the reported error; the exact deployed files were not independently inspected.
