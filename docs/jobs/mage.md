# Arcanist — DEC-017 approved implementation, v0.37-dev (private)

Parent: Vanguard v0.36-rc1, a6c9e4100b131d4d325a7bde5a89707231c6946a. The published game remains v0.35. This is not a release candidate.

## Candidate mechanics
- One exclusive seven-node 27-SP specialization per hero's mage job. Gates 2/8/14/22/42/60/75, maximum ranks 1/3/3/3/3/3/1 and per-rank SP 1/1/1/1/2/2/5. Signature art required. Unchanged 75 total SP, art learning and passive investment.
- Resonance starts at 20 per encounter and caps at 100, actual gain at 30 per round. Paid successful arts give 16 plus Starfire splash up to 8; selected instinct pulse and talents add conditional gains. Capstones require 60 and have 12-round cooldowns. No carry.
- Astralist (Starfire): threshold/spend 40/30, cap cost45. Radius +2/4/6; four bonus splash targets, echoes on empowered kills, conditional other-art gain and Celestial Ruin refund. Supernova adds primary damage and greater splash. Native gear MP capped at 6 per selected Starfire cast.
- Chronomancer (Frostbind): threshold/spend35/25, cap cost45; mark a next normal attack for delay, resistance 8 or boss12 from actual delay. Two subsequent attacks mitigated, next allied paid art gets opening, conditional MP discount, shared recipient CD lock, primary refund. Time Collapse can delay two additional nearby nonboss foes.
- Spellweaver (Rift Bolt): threshold/spend35/25, cap cost50 with at least one thread. Nonrefreshing Solar/Glacial threads last 12 rounds; changed art bonus, discounted missing-thread preparation, thread consumption, pierce, basic-triggered overflow. Perfect Weave bonus80pp instead of35. Standard arts retain original MP and CD except explicit discounts.
- Legacy mage path refund once to active or archived mage SP, max39; missing or invalid record preserves data and warns; no automatic repair interface. Safe reset/exchange and queued combat reset. Unselected mage has original arts, instinct, AI but retired paths. Runtime code and generated candidate balance tables are the values reference.

## Verification, not signoff
Full existing regression and Vanguard tests pass; Arcanist focused suite passes 42 rank/gear instances (7 ranks, 3 branches, 2 gear states), costs/gates, reset, job switch, migration, basic capstones, thread costs/toggle, bounds and serialized RNG replay. See REGRESSION-v0.37-dev.txt. Balance JSON records 348 deterministic 60-round runtime probes: 192 overall (four cases, four builds), 48 Spellweaver rotation and 108 matched-passive. Level30, immortal artificial foes, 12 seeds/case, no gear/training, equal total75 SP, old 39 legacy +7 passive vs new27 tree +19 passive (matched control intentionally leaves12 SP unspent). Not real campaign throughput or final balance.

| Mean applied personal damage, 60r | RC1 mage | Astralist | Chronomancer | Spellweaver |
|---|---:|---:|---:|---:|
| Solo | 13255.83 | 10930.33 | 9859.00 | 12950.67 |
| Boss (party) | 14439.50 | 11964.33 | 10742.58 | 14160.17 |
| Pack (party) | 13370.25 | 19444.67 | 10475.75 | 14198.83 |
| High-pressure pack | 10193.83 | 14272.67 | 8750.58 | 10691.83 |

Astralist pack +45.4% vs target +10–25% (above envelope; role separation works). Spellweaver solo −2.3%, boss −1.9% (goal +10–18%); all-arts solo +7.7% vs Rift-only, essentially parity with Frost+Rift, dual weave observed, 2 capstones mean. Chrono boss weak-pressure total received 166.17 vs 329.42 (−49.6%); high-pressure 5714.42 vs 6123.42 (−6.7%), stuns35.25 vs39.92 (−11.7%), promising but further testing needed. No tune applied beyond DEC-017; do not alter published baseline.

## Next iteration
Audit Astralist passive allocation, splash/gear cap and kill/echo attribution first; tune toward approved envelope, preserve cluster identity. Diagnose Spellweaver cast reliability, baseline passives, mana flow and sequence damage; then peer/gear-supported 1/2/3-art cases. Chrono pressure/duplicate resistance, scripted effects and cooldown recipient tests. Expand low-rank cases, real gear-set combinations, active/archived malformed migration, save slots, offline 8h, native campaign/farm throughput, late-world and responsive rendered UI. Current UI has specialization cards, toggles, dynamic cost, resonance and thread countdowns, queue and delay labels; richer forecast/reason readouts and actual mobile browser QA remain open. Do not publish until release gates and explicit approval.

## v0.37-rc1 private playtest (2026-12-29)

User authorized the balance iteration toward an RC. Runtime changes supersede the corresponding DEC-017 coefficients; no changes to SP, Resonance cap, shared temporal locks, other jobs or save schema.
- Astralist: empowered splash +10pp (was +30), Cascade +2/4/6pp (was 6/12/18), Supernova +25pp splash (was +60), +20pp primary retained. First splash target remains full; second/third 55% and fourth onward 30% of modified splash (including normal Starfire, Astralist only). This new distance-ordered falloff controls pack scaling, not the number of original hits, gear cap, or Echo logic.
- Spellweaver: ordinary empowered Rift +45pp (was +35); cap +110pp instead (was +80); Sequence +40/80/120pp per thread (was +20/40/60), dual-thread additive bonus unchanged; Runic Precision adds +42/84/126pp to empowered Rift in addition to its unchanged penetration. Chosen to improve sustained damage without requiring extra actions or changing MP economy. No Chrono coefficient changes.
- Live Resonance meter, conditional capstone hint and cost display. Title smoke verified in private browser, existing three saves untouched; actual specialization panel and responsive mobile rendering not verified.

### Measured results, not final balance
780 seeded runtime probes (12 seeds each, 60 rounds): 384 core scenarios (8x4x12), 48 rotation, 108 matched passives, 96 geared, 144 peer. No gear outside explicit gear cases; equal 75 SP and 19 new vs 7 old passive ranks, 12 unspent in matched control. Legacy engine is restored Vanguard RC1. Full data in ARCANIST-BALANCE-v0.37-rc1.json.
- Astralist 16578.33 pack vs 13370.25 legacy (+24.0%, target +10–25%); 18220.50 eight-foe vs 14153.67 (+28.7%, large-pack excess), stronger than Spellweaver 17238.58 there. Four-foe lead over Spellweaver 16350.83 is narrow. Two-foe +0.4%. No isolated cap.
- Spellweaver solo 14824.75 vs 13255.83 (+11.8%); boss 16204.33 vs 14439.50 (+12.2%); strongest appropriate peer Void Scholar 15551.58 x 1.10 = 17106.74 ceiling, respected. All arts 14824.75 vs Rift-only 13645.50 (+8.6%), Frost+Rift 14939.25 (all 0.8% lower), Star+Rift 14237.67. High armor boss +23.2%, Winterglass boss +9.6%; capped natural dual-thread capability verified.
- Chronomancer stressed boss HP loss 1571.34 vs 2114.00 (−25.7%); high-pressure pack 5714.42 vs 6123.42 (−6.7%), stuns 35.25 vs 39.92 (−11.7%). Weak boss HP loss −49.6%, do not generalize absolute results to campaign. Duplicate shared resistance tested with four Chronomancers.
- Marked Silver Quiver four-foe case (seven generated rare matching pieces and premarked foes, deliberately favorable legacy gear): legacy 92469.92, Astralist 81546.50 (−11.8%), Spellweaver 85948.33 (−7.1%); relative identity and recovery cap tradeoff open. Synthetic setup intentionally not typical actual mark uptime.
- Native campaign 3 seeds x four builds, 5400 rounds, progressive earned SP (rank31–34 at finish), comparable automated spending. All Astralist and Spellweaver reached zone14, Chrono two reached14 and one13. Farm kills/hour mean legacy 1059.7 (3), Astro 1032 (3, −2.6%), Spell 996.3 (3, −6.0%), Chrono 953 (2 successful farm transitions, −10.1%). Aspirational +5–15% Astralist throughput not met. No claim invested endgame farm balance.

### Status and gate
Functional regression, Vanguard 42 rank/gear suite and Arcanist 42 rank/gear suite, all three selected Starfire recovery caps, four-caster boss lock, three independent slot writes/reads, 3 x 8-hour offline/online parity with identical global and tick RNG passed; syntax and SQLite integrity passed. First browser menu verified; no save changed. Open: campaign throughput, marked-Quiver identity, oversized packs, late-world optimized synergy, actual responsive skill UI, additional edge migration/recovery checks. RC1 is **private playtest**, not release-ready signoff. No publication until founding jobs and user approval.
