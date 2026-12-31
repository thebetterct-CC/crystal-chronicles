# CBT-003C Specialization Adaptation — private acceptance report
Date: 2026-12-30. Scope: CBT-003A/B/C only. No publication, unrelated merge, or CBT-003D.
Status: accepted for private combat adaptation and future integrated QA; not a release authorization.

## Source and inherited evidence
Published v0.46 source snapshot e1e0dab80dd6e534cad9d80d5775241821650884; historically reconstructed CBT parent 6532bb1fc5e78b42d0023b5a91ef69239a783997. Historical targeted commit f432a404df93cad2340685fe5188075bb12ba122 was not available as a Git object. The published-source snapshot from the separately verified local TAL baseline (base tree only, no TAL commits or changes) matched all six published module hashes. The Library targeted patch a59ce144db52538ca36209e83aee2a23cf74434c8675ea9f67159cfb4bd4f25e passed SHA-256, clean index application and reverse application. Reconstructed local base 4c49f17cf84273a1ed38ea54625df3b688542998; recovered candidate 5dcf2880bfd5ba0967ba117f8a27a2bbafed04d6, tree ce9ac3fc87f7efb7cf3b4a9833b4cc2a21fd41c4. AB reference patch SHA-256 f5ef4c774fd8d984041fc84528ea3df1895dd7355091c506ac875d0f51dbcc50 applied on same base and reproduced prior comparative AB aggregates. Existing HQ records document accepted clock/functional presentation, 486 founding trials, nine clock benchmarks, 8-hour parity, 5400-tick presentation parity; inherited evidence was not re-run. Targeted, pressure, comparative, Flourish and post-Thornwarden farming JSONs were materialized and hashed. The final candidate retains these prior corrections.

## Capstone acceptance
132 matched deterministic fixtures: for each branch, an eligible four-round fixture, a cooldown-locked four-round control, a capstone-uninvested four-round control, an eight-round all-auto fixture, and a one-round context-negative fixture (120); plus 12 targeted edge/emergency fixtures. Each fixture replayed from migrated serialized state with identical RNG and exact state equality; every simulated round checked valid save state and bounded active resource. In each positive fixture capstone activated in round 1; locked, uninvested and context-negative fixtures did not activate. All-auto activation was round 1 except Soulreaper round 2 after ordinary Oath. All-auto eight-round fixtures retained at least two ordinary art casts (some included repeated signature use). No unexplained missed eligible activation in these controlled cases. This is targeted evidence, not exhaustive natural-encounter opportunity enumeration. Ordinary casts are context dependent; a healthy Thornwarden does not need Lifebloom, and emergency fixtures verify it when needed.

Actual four-round payoff below is eligible minus locked control. Damage means party damage unless specified, taken is incoming damage, and heal is effective healing. This fixture is not a balance percentage or campaign estimate.

| Specialization | Actual payoff | Additional observation |
|---|---|---|
| Bastion | -13 damage taken | Reduced real damage; interception retained. |
| Commander | +132 team damage | Allied follow-up, nonstacking Rally retained. |
| Retaliator | +91 own damage | Own damage +91, team +40; incoming +56 in isolated fixture; role tradeoff, not campaign claim. |
| Astralist | +57 own damage | Splash payoff; no cap on solo. |
| Chronomancer | -50 damage taken | Mitigation; team damage -52; delay/resistance retained. |
| Spellweaver | +77 own damage | Threads consumed; no cap without threads. |
| Deadeye | +63 own damage | Spend only if first arrow leaves original target alive. |
| Pathfinder | +93 team damage | Real allied damage; require ally in attack range. |
| Windrunner | +70 own damage | Multi-target payoff; no solo spend. |
| Seraph | +92 effective healing | Emergency Miracle retained. |
| Aegis | +130 absorbed | Absorption +130, taken -130; emergency Dawnlight prioritized. |
| Inquisitor | +101 own damage | Healthy-party gate and emergency healing retained. |
| Wildbloom | +36 effective healing | Productive Flourish and existing 85% gate. |
| Lifebinder | +20 effective healing | Bonded heal and Springtide; keep 65% gate. |
| Thornwarden | +238 own damage | Real melee retaliation, no wounded gate; taken -18. |
| Moonfang | +201 own damage | Durable marked foe; explicit weak target uses ordinary attack. |
| Eclipse | -71 damage taken | Extra Blind reduces incoming damage; no solo cap. |
| Silverwarden | +61 team damage | Actual shared-quarry allied damage; no solo cap. |
| Bloodreaver | +55 effective healing | Rebirth at <35%; ordinary emergency Oath at 30 Blood. |
| Dreadwarden | +30 absorbed | At 45% injured allies, actual 30 additional absorbed; threshold 55% supported in controlled pressure. |
| Soulreaper | +94 own damage | Final Harvest at 8 Souls; +37 healing; durable solo nonboss accepted. |
| Wildfire | +425 own damage | Max-intensity death payoff; bounded explosion, no lower gate. |
| Hellforger | +68 team damage | Furnace exposure with follow-up; five-stack gate. |
| Phoenix | +109 own damage | Durable target preferred, emergency low-HP heal permitted; +50 effective healing. |

## Retained and rejected changes (private, not published)
- Four-second combat rounds, one-second world clock, presentation and save migration from accepted A/B.
- Retain Soulreaper Harvest cost/threshold 10→8, Moonfang original pre-marked Moonpiercer gain 5→10, Dreadwarden Vigil HP threshold 35→55% subject to threat and useful barrier, shared once/round productive Flourish generation (effective own Regrowth, useful Verdant Circle, effective bonded Lifebloom, successful Living Thorns retaliation), Bloodreaver contextual 50 Blood reserve while maintaining normal 30 emergency reserve, Thornwarden proactive actual melee target with no 85% HP capstone gate. Values and identities otherwise preserved. Dreadwarden targeted pressure had mixed aggregate HP results; the new locked-control fixture at 45% demonstrates actual barrier absorption, not merely casts.
- Corrected Deadeye payment after first-arrow survival (critical kill no waste, ordinary retarget still legal), Pathfinder Scout only with actual in-range live allied follow-up, Moonfang durable marked preference when capstone ready, Soulreaper Final Harvest on durable solo nonboss, Phoenix Ascension on a durable burning foe or critical self-HP emergency (<35%) with explicit burning target order respected. The existing 3× ATK durability heuristic is reused, not a new damage coefficient. Fixed stale tooltip text for Vigil, Flourish, Moonfang, Thornwarden and Phoenix.
- Rejected isolated Bastion 45→40 (no additional useful activation), Flourish start 0→2 and Wildbloom 85→90% / Lifebinder 65→75% (not justified by isolated evidence; productive generation is preferable), Bloodreaver 35→40% Rebirth (no demonstrated useful improvement), reduced-intensity Wildfire fallback (not implemented; five-stack death retained). Rejected Deadeye low-durability MP-reserve relaxation: six additional native team-1 seeds showed clear loss 11→8; restoring previous reservation while retaining actual first-arrow fix restored 11 clears. This is an isolated experimental reversal, not an automatic cap-driven nerf.
- Targeted edge/pressure tests include first-arrow critical kill, solo nonboss Harvest, low-value vs durable marked/burning target selection, explicit Weakest order, Phoenix emergency healing, distant allies unable to consume Scout, Inquisitor/Thornwarden/Aegis emergency healing, Bloodreaver emergency Oath. Prior Grave Knight reserve/threshold evidence and eight prior job suites supply ownership, effect nonstacking, reaction/recursion, cooldown and resource bounds; affected regression re-runs cover Wayfarer, Moonstalker, Grave Knight, Pyromancer and PYR-007. Presentation snapshot test also passed after tooltip changes. A/B browser integration QA remains deferred, unchanged.

## Final comparison (accepted AB vs C)
108 matched synthetic 12/45/60-round trials, 54 per version, six parties with 24 branches; no sustained damage increase >15% or damage-taken improvement >20%. Native 36 1800-second runs, 18 per version, each paired with exact offline replay; active resource bounds/state validated each tick. Follow-up 24 additional native runs and offline replays (teams 1, 4, six more seeds each, matched AB and C). Results replace only changed-team rows after corrections; untouched rows reused from same source behavior. Intermediate experiment and controls preserved separately.

| Team (branches) | Party damage AB→C | Incoming AB→C | Native kills AB→C | Clears AB→C | Gold AB→C |
|---|---:|---:|---:|---:|---:|
| Bastion / Thornwarden / Seraph / Bloodreaver | 132989→135389 | 10789→10627 | 284→292 | 3→3 | 6469→6384 |
| Commander / Deadeye / Silverwarden / Hellforger | 202034→202762 | 15916→15966 | 399→380 | 6→6 | 9457→10029 |
| Retaliator / Astralist / Windrunner / Wildfire | 151313→150127 | 16027→16239 | 413→410 | 6→6 | 10092→10567 |
| Dreadwarden / Chronomancer / Eclipse / Lifebinder | 167289→167289 | 10363→10363 | 308→313 | 3→3 | 6579→7209 |
| Pathfinder / Spellweaver / Inquisitor / Phoenix | 170818→170818 | 18574→18574 | 339→357 | 4→3 | 7933→8103 |
| Aegis / Wildbloom / Moonfang / Soulreaper | 157509→157840 | 10920→11263 | 264→265 | 3→3 | 6198→5600 |

Final six-party aggregate damage changes +1.80%, +0.36%, -0.78%, 0%, 0%, +0.21%; incoming -1.50%, +0.31%, +1.32%, 0%, 0%, +3.14%. Native kills -4.76% to +5.31%; gold -9.65% to +9.58%. The intermediate 16.16% gold trigger disappeared with control/reversal and added seeds; combined nine-seed team 1 gold 28207→28175 (-0.11%), kills 1197→1139 and clears 17→17. Team 4 nine-seed kills 1028→1057, clears 11→9, gold 23763→23553. Pre-audit candidate also cleared 9 in same nine seeds, so this is a pre-existing CBT-C clear-count tradeoff, not a new audit regression. It warrants monitoring in broader progression integration but no evidence of runaway power; kills improve and total gold remains within 1%. No mandatory numerical change for this observation. No long-horizon population or physical-device claim.

## QA disposition
All five affected job suites exit 0 (including extended migration/duplicate/ownership, resource bounds and replay cases). Existing unaffected job suite and prior A/B results reused. All 120 investment node IDs, ranks, costs and gates and all 24 branch identities identical to AB. Only gameplay table differences: moonstalker_rules, grave_knight_rules, specialization_nodes descriptions. Generated 45 tables / 2217 records, SQLite integrity_check OK, all six module hashes match generated metadata.
Private adaptation acceptance is supported by the scoped deterministic, control, comparative and farming checks; integrated browser visual/save-slot playtest and later campaign depth are independent milestone integration/QA gates, not represented as completed. Published v0.46 remains authoritative for live values. Release History unchanged. No CBT-003D.
