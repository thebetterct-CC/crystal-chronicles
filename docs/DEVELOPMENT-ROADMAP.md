# Crystal Chronicles — Development roadmap

## TRN-013D — private implementation / targeted functional QA passed; review pending (2026-12-31)
C owner accepted; one Crystal Sanctum replaces old crystal-purchase interface, with native Attunement, existing Rest and TAL preserved. 11 targeted UI/render/save groups, eight native regressions incl B/C and TAL passed; no numerical changes. Actual browser/device QA remains open because Chromium binary was unavailable. Cumulative patch and complete portable checkpoint required. E calibration and F integrated QA gated; no publication.

## TRN-013C — private implementation / targeted QA passed; acceptance pending (2026-12-31)
B owner accepted. Verified B parent, all 24 Gift combat effects with encounter snapshots and provenance. 120 rank fixtures, 13 integration groups (including all 24 specializations with live Gifts), 24 B transaction/migration groups, eight native job suites, 24 native capstone + 12 edge checks passed. 48 native tables/2,260 rows unchanged. Durable cumulative private checkpoint; no publication. D UI not started; E paired balance and F integrated/browser QA remain gated. See TRN-013C-QA.md.

## TRN-013B — private implementation / targeted QA passed, acceptance pending (2026-12-31)
TRN-013A owner accepted. Verified A checkpoint; 24 B + 19 A + 17 clock/Rest/lifecycle test groups, full native regression and selected native job/late-route save suites. Exact 48 native reference tables/2,260 rows; new private executable provisional economy separate from published. Durable cumulative patch verified from v0.50; actual browser/device signoff and C combat effects, D Sanctum, E balance, F integrated verification gated. No release, further implementation or unrelated merges.

## v0.50 Combat & Progression — owner-authorized release candidate (2026-12-31)

Promote verified INT-001 Rest checkpoint ecfe531d376cd4004b3534440d9077e4eab49b85 (tree 3c15f723631ee668220acabbbe8d102db7544800) on the existing published v0.46 source e1e0dab80dd6e534cad9d80d5775241821650884. The cumulative Rest patch applied to the exact live baseline and reconstructed that tree. Only release labels, generated balance version metadata and documentation changed; 48 gameplay tables, 2,260 rows and runtime hashes identical to the private candidate. Scope CBT-003A–G, TAL-001–004, INT-001 and Rest. Owner explicitly approved live promotion after positive mobile/playtest feedback; remaining detailed G visual/physical lifecycle and early pacing QA are follow-up items, not claimed passed. COS/Ascension and CBT-004 excluded. Preserve same origin, access policy and save slots; export/import supported for separate private-site saves. Publication status is authoritative in verified deployment and HQ Release History. Next milestone design-only workshop follows release.


## CBT-003G — integrated private QA candidate (visual/device signoff open)

Verified F parent. Corrected browser lifecycle credited timestamp, one-second gaps, fractional remainder, throttled/hidden/pagehide/reload catch-up; eight-hour cap and same schema retained. Seven native-engine/saves lifecycle fixtures pass; full regression 382496s World1 unchanged; three full actual specialization-invested campaigns World1 106.88–150.72h, rank99 113.75–144.62h, rank32 8.77–10.14h across four profiles. 4 capstones bought naturally under SP-reserve policy; early dungeon/biome targets still faster, purchase-gap and route payoff reviewed. Six World2/10 native 2h cases exact replay/save round-trip, synthetic World100/1000/2000 finite; no balance changes (48 tables/2260 rows exact F). Actual browser visual/physical-device QA unavailable, so G not fully accepted; see CBT-003G-QA.md. Published v0.46 unchanged; no CBT-004.


## CBT-003F — private lifetime records and Chronicle

Private v0.50-dev.1: versioned compact per-slot records, canonical historic facts and observed-only route detail, 23 tiered deeds, 10 honorary titles, 9 seals and 4 archive unlocks. No power or economy changes; original saves backed up once. 18 targeted groups, exact native E/F and offline parity, full engine regression 382496s World1 identical to E, clock and static Chronicle renderer pass. Browser unavailable; integrated G QA deferred. 48 private tables/2260 rows; only chronicle_deeds added. See CBT-003F-QA.md. Published v0.46 unchanged.


## CBT-003E — private reward and mastery pacing

Private v0.50-dev.1: half-credit per victory before rank32; first frontier boss 3 mastery credits, Harvest 2, cleared recovery/repeat 1, uncleared practice 0. Existing rank/SP/thresholds and mastery markers preserved; one-time development gold on first conquest only. 36 fixtures, 8 matched campaign pairs, 12 matched route pairs, 8h parity, full engine regression passed; 121h46m rank99 single seed, World1 106h14m matched regression. Early timing targets remain provisional and missed; broader pacing and integrated visual QA deferred. 47 private balance tables/2237 rows. Published v0.46 unchanged; see CBT-003E-QA.md.


## CBT-003D — private encounter and expedition adaptation

CBT-003D scoped engine/functionality accepted; 17 fixtures, 9 matched one-hour profiles, 36 native six-party trials, 132 capstone fixtures, full World 1 and 8h exact replay passed. Retry opportunity cost monitored; visual QA deferred. See CBT-003D-QA.md. E and CBT-004 not begun.

## CBT-003C — private acceptance

Accepted adaptation gate; 132 fixture pairs with exact deterministic replay, 108 comparative trials, 36+24 native farming trials and exact offline replays, affected suites pass. Follow-up clear-count caveat recorded; integrated browser QA deferred and no publication or D. See CBT-003C-QA.md.

## v0.46 — Biome Jobs Playtest

Owner approved a combined milestone playtest on v0.45.1: Grave Knight (Bloodreaver, Dreadwarden, Soulreaper), Pyromancer (Wildfire, Hellforger, Phoenix), Moonstalker and Grovekeeper, three exclusive branches each. Retains founding jobs, audio, existing save slots and ordinary progression. Blood and Heat replace MP in their respective branches. The title's Try Biome Jobs option creates an unsaved party across 81 possible branch combinations. Combined safety/functional gate passed; numerical balance, campaign and physical-device gates remain open. No Emporium, training or unrelated private branches. See BIOME-JOBS-PLAYTEST-QA.md for evidence; Development HQ records verified deployment.


## v0.45.1 — Audio foundations (AUDIO-001)

Owner approved publication of the audio-only update from the current published v0.45 baseline. Crystal Sanctuary and Shardbound March loop according to the current screen; five menu/reward effects, separate music/effects volume and mute, local preference storage, gesture-based playback and hidden-page suspension. No engine, balance, existing saves or unpublished branch changes. Physical-device and listening QA remain open.

## v0.45 Refined Horizons — release authorization (DEC-037)

Owner authorized publication to the existing owner-only site. DEC-032–036 implement the desktop, mobile, Armory and title/visual updates. Gameplay balance, engine and save schema unchanged from v0.40; regenerate balance from this source. The following private candidate sections preserve their historical status. Remaining QA gates are not closed by release authorization; Development HQ records verified deployment.

## v0.45-dev Refined Horizons — private integration candidate (unpublished)

DEC-032–035 approved, DEC-036 integration on published v0.40 parent 4ca850da8a2c9cc6d6f5c32e37618060bb2f0ec8. Desktop shell/sidebar, mobile navigation and context, shared Armory, gold/crystal visual polish and animated 17-job title implemented. All gameplay tables and runtime hashes identical to v0.40. See [private QA record](REFINED-HORIZONS-QA.md). Physical mobile, exhaustive visual/accessibility and existing founding job balance gates remain open; no publish authorization.


## v0.40 release authorization

The owner approved the combined Founding Jobs playtest for the existing owner-only site. The Development HQ Release History records deployment status and source revision. Earlier private candidate notes describe pre-release checks. Early farming and mobile validation remain open.

## v0.40 Founding Jobs • private integration playtest

DEC-029 combines 12 branches and 84 nodes with an unsaved trial picker. Early farming access regressed in the automated team sample. Review boss pacing, support AI, gear and mobile layout before publication. See [playtest results](../PLAYTEST.md).

### v0.39-rc1 Luminary — private playtest only

DEC-027 approved and implemented on Wayfarer RC1. All four founding jobs now have private candidates; 84 specialization nodes, 117 remaining legacy nodes. Luminary functional tests pass; Seraph stressed boss, Aegis prevention/stun tradeoff, Inquisitor native farm, cross-job gear/late-world/mobile gates remain open. See [Luminary brief](jobs/healer.md). Published Foundation unchanged.

### v0.38-rc1 Wayfarer — private playtest only

DEC-025 implemented locally, 21 exclusive specialization nodes, Focus/Scout/Tailwind, active/archived migration. Functional regression passes; Deadeye boss role gate met; Pathfinder marginally below personal/ally targets, Windrunner farming and role separation, late-world and UI gates open. See [Wayfarer brief](jobs/ranger.md). Published Foundation unchanged.

## Baseline v0.35 Foundation | 2026-12-29

This is a proposed development sequence, not a promise of dates or a fixed feature specification. Prioritize the user's current goal: strengthen each job's identity before adding more unrelated systems. We will use small, reviewable design passes, batch implementations only after approval and maintain playable milestone releases.

| ID | Milestone / stage | State | Acceptance criteria |
|---|---|---|---|
| FND-001 | v0.35 Foundation baseline | Complete when published | Existing game rules retained, full regression pass, Bible/database/roadmap, reproducible data export, stable hosting and save keys |
| JOB-001 | Vanguard design review | Approved DEC-011 | Current kit audited; job promise, distinctive loop, synergy, weaknesses, progression gates and proposed values approved |
| JOB-002 | Vanguard implementation and test | RC1 playtest candidate; Bastion balance and browser QA open | Approved behavior and presentation, per-art/instinct tests, save migration, seeded comparisons vs v0.35 |
| JOB-003 | Founding class audit | All four founding jobs private RC1; combined balance and UI gates open | Arcanist, Wayfarer, Luminary each receive equivalent design review and tests; no one class eclipses peers across every scenario |
| JOB-004 | Biome job identity pass | Planned | Thirteen individual briefs; compare each against family and different parties, validate clear strengths/weaknesses |
| JOB-005 | Cross-job balance milestone | Planned | All 17 reviewed, test matrix, gear/trait interactions, early-game pacing and stable save compatibility |
| BAL-001 | Balance laboratory | Planned | Reusable seeded party scenarios, per-job metrics, automation edge cases and time-to-mastery measures; compare baseline versions |
| PROG-001 | Progression pacing and economy | Planned | Sample early/mid/late worlds and time to major unlocks; identify walls with alternatives; evaluate parallel Dominion/forge paths |
| WORLD-001 | Enemy and world differentiation | Planned | Region and boss identity support the newly expanded job kits; avoid adding pure stat inflation |
| UX-001 | Onboarding and decision clarity | v0.45 release authorized; responsive iframe QA passed, physical-device and other QA gates open | Explain build decisions and failure recovery, maintain responsive mobile layout, thin UI only where useful |
| END-001 | Long-term collection / mastery depth | Explore | Review job/mastery and T0 completion pacing, recurring goals and permanent horizontal systems |
| PLATFORM-001 | Portability and synchronization | Explore | Evaluate Android/desktop packaging and safe save transfer/sync architecture; no promise before design/security review |

### Job-review template (one chat per job)
1. Read the current Bible, roadmap, balance database and source; identify the stable job ID.
2. Record observed behavior, current arts, passive branches, instinct, mastery reward, MP/cooldown model and related set interactions.
3. Write a one-sentence job fantasy, desired battle identity, distinctive gameplay loop and 2–3 tradeoffs. Define a typical early/late build and intended teammates.
4. Propose specific changes as **proposals**, including unchanged elements and any save remapping. Give numbers with units, triggers, caps, cooldown and expected result.
5. Discuss with the user; mark decisions accepted/rejected/deferred. Do not change the runtime during an exploratory design-only chat.
6. Record the accepted design in a job brief under `docs/jobs/<job-id>.md`. Implement and balance against the baseline only once requested.
7. Update the Bible + export; add tests for new behavior and old-save compatibility. Publish when explicitly requested (or as part of an agreed release).

### Balance comparison matrix (planned)
| Scenario | Suggested measurements |
|---|---|
| Default party, no investment | First stall, deaths, clears, time; early dungeon 4 intended gate |
| Invested baseline party | World 1 clear time, time-to-level/rank, gold/SP spent, retreat count |
| Melee, ranged and caster offense | Damage per round, MP over time, useful art casts, status uptime |
| Solo boss + supports | Targeting, threat/taunt control, survival, healing and wasted casts |
| Large packs | AOE contribution, clear time, mitigation, support utility |
| Mixed party / same-family alternatives | Relative strengths and weaknesses, synergy, role replacement |
| Farm vs frontier | XP/gold/loot per hour, job rank time and recovery |
| Mid-battle save/restore and offline | Same state outcomes and no double reward, invalid state or resets |
| Dominion at different active investment levels | Resource stocks, guild/building/time bottlenecks, specialty materials |

Current tests are functional checks, not all these measurements. Establish v0.35 fixture results before changing numbers. Choose seeded, repeatable RNG and documented starting equipment/levels/automation. Avoid tuning to one seed. Use multiple seeds and report spread, not just best clear time.

### Release procedure
- Freeze scope and decide whether it is design-only, a patch, or a milestone.
- Record the previous version and approved changes; inspect `git status`; avoid accidental gameplay drift.
- Run `node test.cjs`; add targeted regression cases; run syntax and asset checks. For economy changes run `node balance-dominion.cjs` and compare data; run scenario benchmarks when built.
- Regenerate balance with `node tools/export-balance.cjs && python3 tools/export-sqlite.py`. Validate the DB and inspect changed values/diffs. A generated database is a baseline snapshot, not a separate editable gameplay authority.
- Verify title/settings version, README release notes, Bible and roadmap. Preserve save key and migrations, protect old data, and avoid changing hosted origin/access unless asked.
- Perform focused browser smoke QA for changed UI where available. Document limitations.
- Commit the tested source, publish to the existing private Site, verify hosting response. Keep a tagged/referenceable source revision and test output. Update release status only after deployment succeeds.

### Decision log
| Decision | Status | Basis |
|---|---|---|
| Freeze v0.35 as Foundation (no balance retuning) | Implemented in release scope | Establish comparable baseline |
| Prioritize expanding job identities | User direction | Two playthroughs: playstyles work, identity needs breadth |
| Start with Vanguard | User direction | Separate job design conversation |
| Keep 17 jobs, save continuity, idle loop | Baseline guardrail | Existing progression and design pillars |
| Specific job redesigns, new mechanics and balance targets | Open | Require individual review/approval |
| Set up seeded comparative benchmark suite | Proposed | Reduce regressions and support evidence-based tuning |


## INT-001 private integration
Verified TAL-004 presentation + CBT-003G; 46/46 browser checks plus targeted and full regression passed. Owner-only playtest update authorized; hands-on INT-001 device feedback remains pending. CBT-004 not started.

## INT-001 Rest after battle (private follow-up)
Approved owner feedback implemented and verified with targeted native and browser checks; device feedback pending. Not a live release.

## TRN-012 / TRN-013 — Crystal Ascension (private v0.60 work)

TRN-012A–G technical design owner-approved; TRN-013A foundation implemented privately and targeted QA passed against verified published v0.50 `74949bea`: 24-Gift immutable catalog, read-only deed/Attunement/slot/mastery derivation, strict prospective versioned fixture validators and actual MP-compatible inspection. No runtime effect, currency, save writer/format change or publish. [Implementation and QA evidence](TRN-013A-QA.md). Await owner acceptance before TRN-013B durable transactions and legacy conversion. C shared effects, D Sanctum, E economy/legacy calibration, F integrated QA remain gated. Keep release history and native Balance DB authoritative; no provisional numbers promoted.
