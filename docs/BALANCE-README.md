# Balance database | v0.46 Biome Jobs Playtest

## TRN-013C — private executable Gift combat effects (2026-12-31)
All 24 approved provisional Gift rank curves now implemented privately (TRN-013C-effects.json); separate from the 48 unchanged native reference tables/2,260 rows. B economy/legacy credit unchanged. Shared 35% direct damage/healing/mitigation ceilings; native crit/crit-power/penetration caps retained. No new balance calibration or published numerical changes; E paired calibration remains mandatory. See TRN-013C-QA.md and evidence.

## TRN-013B — private executable economy, not published (2026-12-31)
Native 48 reference tables/2,260 rows exactly v0.50; engine source hash and candidate purpose metadata updated. The blessings and blessing_costs tables are v1 historical reference only; the old four tracks no longer buy or apply after v2 conversion. TRN-013B-economy.json records private price-version 1: 7,220 company crystals, 8,060,000 gold per hero and 32,240,000 for four at all rank V; manifest free. Reference conversion 0/428/17,512 for all ranks 0/10/40. These prices remain provisional; no Gift combat effects or paired-balance signoff yet. Do not replace the published Balance Database's source hash or numeric values.

## v0.50 Combat & Progression — owner-authorized release candidate (2026-12-31)

Promote verified INT-001 Rest checkpoint ecfe531d376cd4004b3534440d9077e4eab49b85 (tree 3c15f723631ee668220acabbbe8d102db7544800) on the existing published v0.46 source e1e0dab80dd6e534cad9d80d5775241821650884. The cumulative Rest patch applied to the exact live baseline and reconstructed that tree. Only release labels, generated balance version metadata and documentation changed; 48 gameplay tables, 2,260 rows and runtime hashes identical to the private candidate. Scope CBT-003A–G, TAL-001–004, INT-001 and Rest. Owner explicitly approved live promotion after positive mobile/playtest feedback; remaining detailed G visual/physical lifecycle and early pacing QA are follow-up items, not claimed passed. COS/Ascension and CBT-004 excluded. Preserve same origin, access policy and save slots; export/import supported for separate private-site saves. Publication status is authoritative in verified deployment and HQ Release History. Next milestone design-only workshop follows release.


## CBT-003G — integrated private QA candidate (visual/device signoff open)

Verified F parent. Corrected browser lifecycle credited timestamp, one-second gaps, fractional remainder, throttled/hidden/pagehide/reload catch-up; eight-hour cap and same schema retained. Seven native-engine/saves lifecycle fixtures pass; full regression 382496s World1 unchanged; three full actual specialization-invested campaigns World1 106.88–150.72h, rank99 113.75–144.62h, rank32 8.77–10.14h across four profiles. 4 capstones bought naturally under SP-reserve policy; early dungeon/biome targets still faster, purchase-gap and route payoff reviewed. Six World2/10 native 2h cases exact replay/save round-trip, synthetic World100/1000/2000 finite; no balance changes (48 tables/2260 rows exact F). Actual browser visual/physical-device QA unavailable, so G not fully accepted; see CBT-003G-QA.md. Published v0.46 unchanged; no CBT-004.


## CBT-003F — private lifetime records and Chronicle

Private v0.50-dev.1: versioned compact per-slot records, canonical historic facts and observed-only route detail, 23 tiered deeds, 10 honorary titles, 9 seals and 4 archive unlocks. No power or economy changes; original saves backed up once. 18 targeted groups, exact native E/F and offline parity, full engine regression 382496s World1 identical to E, clock and static Chronicle renderer pass. Browser unavailable; integrated G QA deferred. 48 private tables/2260 rows; only chronicle_deeds added. See CBT-003F-QA.md. Published v0.46 unchanged.


## CBT-003E — private reward and mastery pacing

Private v0.50-dev.1: half-credit per victory before rank32; first frontier boss 3 mastery credits, Harvest 2, cleared recovery/repeat 1, uncleared practice 0. Existing rank/SP/thresholds and mastery markers preserved; one-time development gold on first conquest only. 36 fixtures, 8 matched campaign pairs, 12 matched route pairs, 8h parity, full engine regression passed; 121h46m rank99 single seed, World1 106h14m matched regression. Early timing targets remain provisional and missed; broader pacing and integrated visual QA deferred. 47 private balance tables/2237 rows. Published v0.46 unchanged; see CBT-003E-QA.md.


## CBT-003D — private encounter and expedition adaptation

Private CBT-003D 46 tables/2230 records. New expedition_rules and dungeon classifications only; generated from runtime. Published values untouched; see CBT-003D-QA.md for numerical decisions and evidence.

## CBT-003C — private balance export

v0.50-dev.1 private candidate, 45 tables / 2217 gameplay rows; not published. Review the actual runtime and CBT-003C-QA.md before replacing published values. Combat rounds now four real seconds; world ticks remain one second. No unrelated numerical tuning.

## v0.46 — Biome Jobs Playtest

Owner approved a combined milestone playtest on v0.45.1: Grave Knight (Bloodreaver, Dreadwarden, Soulreaper), Pyromancer (Wildfire, Hellforger, Phoenix), Moonstalker and Grovekeeper, three exclusive branches each. Retains founding jobs, audio, existing save slots and ordinary progression. Blood and Heat replace MP in their respective branches. The title's Try Biome Jobs option creates an unsaved party across 81 possible branch combinations. Combined safety/functional gate passed; numerical balance, campaign and physical-device gates remain open. No Emporium, training or unrelated private branches. See BIOME-JOBS-PLAYTEST-QA.md for evidence; Development HQ records verified deployment.


## v0.45 Refined Horizons — release authorization (DEC-037)

Owner authorized publication to the existing owner-only site. DEC-032–036 implement the desktop, mobile, Armory and title/visual updates. Gameplay balance, engine and save schema unchanged from v0.40; regenerate balance from this source. The following private candidate sections preserve their historical status. Remaining QA gates are not closed by release authorization; Development HQ records verified deployment.

## v0.45-dev Refined Horizons — private integration candidate (unpublished)

DEC-032–035 approved, DEC-036 integration on published v0.40 parent 4ca850da8a2c9cc6d6f5c32e37618060bb2f0ec8. Desktop shell/sidebar, mobile navigation and context, shared Armory, gold/crystal visual polish and animated 17-job title implemented. All gameplay tables and runtime hashes identical to v0.40. See [private QA record](REFINED-HORIZONS-QA.md). Physical mobile, exhaustive visual/accessibility and existing founding job balance gates remain open; no publish authorization.


## v0.40 release authorization

The owner approved the combined Founding Jobs playtest for the existing owner-only site. The Development HQ Release History records deployment status and source revision. Earlier private candidate notes describe pre-release checks. Early farming and mobile validation remain open.

**Where to start:** `BALANCE.sqlite` is a portable queryable SQLite database with 45 gameplay tables (v0.46 snapshot); `BALANCE.json` is the equivalent machine-readable source snapshot. Both are generated from currently implemented JavaScript data. Values represent the integrated v0.46 playtest source, not the older Foundation snapshot. The v0.45.1 parent is preserved in Git. Runtime code is the single source of truth; the database does not drive gameplay.

## Tables
- **Jobs:** `jobs`, `arts`, `art_paths`, `instinct_ranks`, `job_ranks`, `specializations`, `specialization_nodes`, `vanguard_rules`, `arcanist_rules`, `wayfarer_rules`, `luminary_rules`, `grovekeeper_rules`, `moonstalker_rules`, `grave_knight_rules`, `pyromancer_rules`. Join on job ID; join paths on job and art ID. Kit order is definition order, not necessarily cast priority.
- **World:** `biomes`, `dungeons` (232 authored World 1 locations), `species`, `hunt_rewards`, `discovery_rewards`, `enemy_roles`, `boss_patterns`, `world_rewards` (worlds 1–10 samples).
- **Equipment:** `gear_slots`, `gear_rarities`, `gear_affixes`, `gear_sets`, `rarity_rolls` (levels 1/6/14 bracket), `t0_odds` (conditional on an item having sufficient affixes; T0 natural drops only).
- **Progression:** `level_curve` and `training_samples` are sampled curves, `training`, `blessings`, `blessing_costs`, `castle_tiers`, `constants`.
- **Dominion:** `guilds`, `guild_levels`, `guild_recipes`, `buildings`, `building_costs`, `smithing_levels`, `smithing_tiers`, `research`, `runes`.
- **SQLite metadata:** `metadata` has schema/game version, SHA-256 hashes of runtime modules and snapshot purpose.

## Example queries
```sql
SELECT j.name AS job, a.name AS art, a.mp, a.cooldown, a.trigger
FROM jobs j JOIN arts a ON j.id=a.job_id
WHERE j.id='sword' ORDER BY a.kit_order;

SELECT branch_id, name, gate, max_rank, sp_per_rank, description FROM specialization_nodes
WHERE job_id='sword' ORDER BY branch_id, node_order;

SELECT rank, battle_credits_required, mastery_credits_required, sp_granted
FROM job_ranks WHERE rank IN (1,8,12,32,42,60,75,99);

SELECT * FROM guild_recipes WHERE guild_id=2 AND type='tool';
```

Python's standard library can query directly:
```python
import sqlite3
cx = sqlite3.connect("docs/BALANCE.sqlite")
print(cx.execute("SELECT name, base_hp, base_mp FROM jobs").fetchall())
```

Units: rounds are one simulated combat second. Percent fields use percentage points unless named probability (0–1). Nested values such as dungeon enemies and recipe fuel are JSON text in SQLite. Rank cost rows are cost to buy the listed next rank. Gold, raw resources and specialty material costs are separated. Stored `jobWins` combines battle and dungeon thresholds (858 at completion, marker 859). Sampling is not extrapolation beyond the represented levels. Source descriptions and actual runtime effects can diverge; compare execution branches during each job audit.

## Maintain
From root: `node tools/export-balance.cjs && python3 tools/export-sqlite.py`. Node 18+ and Python 3 are sufficient. The exporter validates key record counts and SQLite integrity; update assertions deliberately when adding content. Keep both outputs in Git. Do **not** independently hand-edit generated tables. Edit source after design approval, regenerate, inspect the diff, re-run regression and update the Bible/release notes. Some formulas and dynamic effects are not fully normalized: the DB provides current definitions, thresholds, direct function-derived samples, NOT exhaustive combat telemetry or a balance verdict. Reference engine execution for exact interactions and use scenario benchmarks.

## Existing measured baseline
- `REGRESSION-v0.35.txt` — complete existing regression stdout from the unchanged v0.34 runtime retained in v0.35. The invested World 1 fixture completed at 116,848 simulated seconds (~32.46 hours); eight uninvested seeds stop at dungeon 4. It is an automated instructed-investment fixture, not actual player completion time. One historical console label mentions 80 upgrades; the assertions actually cover 160 (4 tracks × 40). 
- `DOMINION-BALANCE-v0.35.txt` — existing isolated city benchmark, 240 simulated hours, artificially supplied 1e12 gold and 10,000 initial raw resources per type, periodic upgrades, no active minigames. Under those assumptions all building levels reach 30 by hour 200; guilds 99 and all tools/projects 15 by hour 160. This is not a natural player campaign prediction.

## INT-001
Regenerated exports match CBT-003G byte-for-byte (48 tables, 2,260 rows); no numeric retuning. Resource display text reconciled with current engine.

## INT-001 Rest
Regenerated 48 tables / 2,260 rows; values identical to INT-001, engine source hash updated only. No balance tuning.

## TRN-013A — inactive catalog, no implemented balance update

Regenerated the published v0.50 native exports: both JSON and SQLite byte-identical, 48 tables / 2,260 rows, SQLite integrity ok. The 24 Gift curves, cost anchors and caps are provisional metadata in the detached Ascension catalog only, not implemented gameplay or tuning inputs. No numerical balance change, no legacy conversion, no release. See [TRN-013A QA](TRN-013A-QA.md).
