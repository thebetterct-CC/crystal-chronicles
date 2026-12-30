# Refined Horizons — private v0.45-dev integration candidate
Date: 2026-12-29 (America/New_York). Approved DEC-032–035; implementation authorized by owner. Parent published revision `4ca850da8a2c9cc6d6f5c32e37618060bb2f0ec8` (v0.40 Founding Jobs). No deployment or remote push.

## Scope
Desktop: full-width shell, persistent expanded/compact navigation, compact hierarchy, Explore grid and Atlas detail alongside map, Party equipment links and preserved per-screen scroll/context. Mobile: five primary tabs (Explore, Party, Armory, Dominion, More), Atlas shortcut, safe-area-aware shell, four hero vital cards, large touch controls, bottom-sheet gear inspection, responsive title. Existing Party, Atlas, Customize, Dominion, Codex, settings, save/trial actions retained. Positively framed but heuristic inventory comparison, same source data. Title: original crystal and artwork split into cached scenery and animated foreground, 17 base job frames (8/9 orbits, 33/39-second cycles), five-second vertical bob, theme-aware gold/blue gradients and border accents; honors reduced motion, hidden tab and title subview changes. This is a local candidate, not a release.

Armory: shared bag/T0 vault/equipped views, per-hero and slot context, set index, string search, multi-filters (slot, rarity, set, affix, tier, level, protection), six sorts, 24-item pages, grid/list, stable ids, runtime effective comparisons and set thresholds; separately shown 700 capacity and T0 count. Shared gear actions use unchanged engine functions. Individual manual sale confirms; bulk preview exact IDs and gold with revalidation, excludes protected/T0/equipped, no new policy changes. Protected flag remains existing automation-only state. Loot policy reused including party default, per-hero override and rarity policy; new navigation to Forge for affixed non-T0 items. No engine or save schema changes. No new currencies, gear rules, or combat coefficients.

## Regression and data
- `node test.cjs` PASS.
- `node test-vanguard.cjs`, `test-arcanist.cjs`, `test-wayfarer.cjs`, `test-luminary.cjs` PASS: inherited rank/gear/migration/seeded offline replay checks.
- `node test-founding.cjs` PASS, 486 combat trials.
- `node test-founding-save.cjs /absolute/path/to/v0.35/dist/engine.js` PASS, combined legacy SP refund replay and 81 trial launches. Initial invocation missing required baseline argument failed, corrected and rerun.
- `node test-armory.cjs` PASS. 700 ordinary + 80 T0 + 28 worn; all slots and rarities/tiers; mixed filters, sort, view, no save mutation from browsing, compare before/after, exact quote, protected/equipped/T0 exclusions, race/stale quote rejection, duplicate selection dedup, gold credited once. Initial fixture expected no auto-pruning while auto-sale enabled, corrected to explicitly disable auto-sale for test; production behavior unchanged.
- All dist JS parsed and git diff whitespace check passed.
- Regenerated JSON/SQLite with export tools; 41 gameplay tables and 2,093 rows, integrity_check ok. Gameplay tables and runtime module source hashes exactly equal verified published v0.40 export. Private metadata label differs only. Published Drive balance and Release History unchanged.

## Browser
Manual managed Chrome private preview ~1363×936: title crystal and distinct orbiting sprites visually observed at two time points; unsaved trial, Explore, Armory inspection/search/grid/bulk selection/protection, skill tree, Dominion, Customize, Codex, Atlas and settings/return verified. Trial saved controls hidden and existing three displayed slots were not altered. The final local responsive iframe harness (tools/ui-matrix.html; copy temporarily to dist/qa-ui.html before opening via Sites preview, remove after QA) used synthetic unsaved trial data; 12/12 passed:
1280×720, 1366×768, 1440×900, 1920×1080, 2560×1440, 320×568, 360×800, 390×844, 430×932, 768×1024, 844×390, 1024×768.
Checks exercised all screens, title, no document horizontal overflow, skill tree, desktop inspector or compact sheet, search/grid, selection/protect/locked exclusions, set filters and loot policy, exact selected bulk sale, navigation continuity, trial settings, and return to title. The separate optional Playwright headless runner could not start because the local Chromium executable was missing; final viewport tests instead ran successfully in actual managed Chrome iframes, not physical devices. No test fixtures or QA page in deployed dist.

## Outstanding gates
Not a release-ready claim: physical Android Chrome and iOS Safari, safe-area and text scaling on real devices, alternate theme exhaustive visual inspection, long-session frame/battery performance and all animations under reduced-motion hardware settings, complete real-browser saved-slot import/export/creation and offline dialog exercise, full visual review at all breakpoints, and user playtest. Existing v0.40 role/farm/gear/late-world and early progression gates remain open. No changes to combat balance or hosted version. Explicit release authorization required.


## DEC-037 — Release authorization
Owner approved publishing the tested candidate as v0.45 Refined Horizons. No mechanics or save schema changes; outstanding QA gates above remain open. Drive Release History records verified deployment.
