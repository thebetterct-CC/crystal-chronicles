# Crystal Chronicles — Development roadmap
## Baseline v0.35 Foundation | 2026-12-29

This is a proposed development sequence, not a promise of dates or a fixed feature specification. Prioritize the user's current goal: strengthen each job's identity before adding more unrelated systems. We will use small, reviewable design passes, batch implementations only after approval and maintain playable milestone releases.

| ID | Milestone / stage | State | Acceptance criteria |
|---|---|---|---|
| FND-001 | v0.35 Foundation baseline | Complete when published | Existing game rules retained, full regression pass, Bible/database/roadmap, reproducible data export, stable hosting and save keys |
| JOB-001 | Vanguard design review | Next | Current kit audited; job promise, distinctive loop, synergy, weaknesses, progression gates and proposed values approved |
| JOB-002 | Vanguard implementation and test | Planned | Approved behavior and presentation, per-art/instinct tests, save migration, seeded comparisons vs v0.35 |
| JOB-003 | Founding class audit | Planned | Arcanist, Wayfarer, Luminary each receive equivalent design review and tests; no one class eclipses peers across every scenario |
| JOB-004 | Biome job identity pass | Planned | Thirteen individual briefs; compare each against family and different parties, validate clear strengths/weaknesses |
| JOB-005 | Cross-job balance milestone | Planned | All 17 reviewed, test matrix, gear/trait interactions, early-game pacing and stable save compatibility |
| BAL-001 | Balance laboratory | Planned | Reusable seeded party scenarios, per-job metrics, automation edge cases and time-to-mastery measures; compare baseline versions |
| PROG-001 | Progression pacing and economy | Planned | Sample early/mid/late worlds and time to major unlocks; identify walls with alternatives; evaluate parallel Dominion/forge paths |
| WORLD-001 | Enemy and world differentiation | Planned | Region and boss identity support the newly expanded job kits; avoid adding pure stat inflation |
| UX-001 | Onboarding and decision clarity | Planned | Explain build decisions and failure recovery, maintain responsive mobile layout, thin UI only where useful |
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

