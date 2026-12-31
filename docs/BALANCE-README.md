# Balance database | v0.40 Founding Jobs private playtest candidate (unpublished)

## v0.46-dev Cosmetic Foundations — private COS-001 candidate (unpublished)

Owner authorized COS-001 implementation only on published v0.45 Refined Horizons c0568f2ee032d6d2bb63c5dfb408ad6bc3169ad8. One shard per verified unique world restoration; versioned cosmetic ownership, price-paid spending, safe legacy migration, immediate durable purchase/equip transaction and free collection reward; separate balance reporting. Existing rewards, combat, gear, mastery, assets and global themes unchanged. Solar catalog pricing (39 shards) is provisional private test data, not a released shop. See [COS-001 QA](COS-001-QA.md). No publication, shop interface or artwork authorized. Next COS-002 requires explicit approval. Published v0.45 remains authoritative.


## v0.45 Refined Horizons — release authorization (DEC-037)

Owner authorized publication to the existing owner-only site. DEC-032–036 implement the desktop, mobile, Armory and title/visual updates. Gameplay balance, engine and save schema unchanged from v0.40; regenerate balance from this source. The following private candidate sections preserve their historical status. Remaining QA gates are not closed by release authorization; Development HQ records verified deployment.

## v0.45-dev Refined Horizons — private integration candidate (unpublished)

DEC-032–035 approved, DEC-036 integration on published v0.40 parent 4ca850da8a2c9cc6d6f5c32e37618060bb2f0ec8. Desktop shell/sidebar, mobile navigation and context, shared Armory, gold/crystal visual polish and animated 17-job title implemented. All gameplay tables and runtime hashes identical to v0.40. See [private QA record](REFINED-HORIZONS-QA.md). Physical mobile, exhaustive visual/accessibility and existing founding job balance gates remain open; no publish authorization.


## v0.40 release authorization

The owner approved the combined Founding Jobs playtest for the existing owner-only site. The Development HQ Release History records deployment status and source revision. Earlier private candidate notes describe pre-release checks. Early farming and mobile validation remain open.

**Where to start:** `BALANCE.sqlite` is a portable queryable SQLite database with 41 tables (candidate snapshot); `BALANCE.json` is the equivalent machine-readable source snapshot. Both are generated from currently implemented JavaScript data. Values represent the approved local candidate, not the published Foundation snapshot. Published baseline is preserved at the Foundation commit. Runtime code is the single source of truth; the database does not drive gameplay.

## Tables
- **Jobs:** `jobs`, `arts`, `art_paths`, `instinct_ranks`, `job_ranks`, `specializations`, `specialization_nodes`, `vanguard_rules`, `arcanist_rules`, `wayfarer_rules`, `luminary_rules`. Join on job ID; join paths on job and art ID. Kit order is definition order, not necessarily cast priority.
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

SELECT rank, battles_required, dungeons_required, sp_granted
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

## COS-002A/B private candidate
The candidate retains the COS-001 one-shard restoration reward and 39-shard provisional pilot prices. The only table change is `cosmetic_pilot.asset_ready=false` for all 13 entries. No new purchases or equips are possible until actual assets and rendering are verified. See COS-002AB-QA.md; live published balance unchanged.

## COS-003A / COS-002C private candidate
Only the four founding Solar palette rows become asset_ready=true following targeted QA; all nine other rows remain false. All prices and gameplay values unchanged. Published Balance Database remains v0.45; see COS-003A-QA.md.
