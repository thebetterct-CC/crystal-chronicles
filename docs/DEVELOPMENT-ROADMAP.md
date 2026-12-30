# Crystal Chronicles — Development roadmap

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

