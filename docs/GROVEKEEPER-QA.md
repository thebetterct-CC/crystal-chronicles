# GRV-001 — Development candidate QA | 2026-12-30
Private isolated branch, explicit implementation/testing authorization. Published v0.45 untouched. No COS changes included.

## Functional verification
- `node test-grovekeeper.cjs`: pass — all 3 trees, nine nodes, gating/13 SP, exclusivity, switch archive, queue reset, migration refunds/idempotence/malformed warning, all three capstone triggers, effective heal and resource cap, no overheal, deterministic replay, owner exclusivity, root windows, melee/ranged reaction limits, Orchid cost, instinct isolation.
- `node test.cjs`: full inherited suite passed; path count changed from 117 to 108 deliberately.
- `test-vanguard.cjs`, `test-arcanist.cjs`, `test-wayfarer.cjs`, `test-luminary.cjs`, `test-armory.cjs`: passed (includes inherited 8h parity).
- `test-founding-save.cjs /tmp/grv-foundation/dist/engine.js`: v0.35 replay and 81 trial launches passed; `test-founding.cjs`: all 486 combat trials passed.
- Managed Chrome desktop private preview: original trial launch/navigation and Luminary skill panel; separate disposable unsaved Grovekeeper fixture rendered Wildbloom with correct gates, cost 19 MP, Flourish meter, two locked branches and context-aware reset label. Fixture removed. Responsive/device matrix, full branch interaction and actual save import/export UI not completed.
- Candidate balance generated from source, 42 tables/2,115 records; SQLite integrity OK.

## Provisional scenario evidence (not release acceptance)
`node balance-grovekeeper.cjs <absolute published-v0.45 checkout>/dist/engine.js`: 864 synthetic 90-round fights, 12 seeds × 3 levels (15/30/60) × 3 scenarios (melee boss/melee pack/ranged pack) × 8 configurations (legacy all paths, shared pathless, 3 Grovekeepers, 3 Luminaries). Three unselected founding teammates; matched rank/levels/passives, no gear suite, enormous foe HP to hold exposure constant. Unequal specialization investment (legacy 39 SP, Grovekeeper13, Luminary27) is a matched-passive not equal-total-SP control. Compare effective caster healing, damage, party damage received and stuns; not natural clear speed, native campaign pace or equal-budget performance. Capstones measured for Grovekeeper only. See GROVEKEEPER-BALANCE-v0.46-dev.txt.
- Wildbloom effective heal higher than shared baseline in each scenario (+10.5% boss, +6.6% pack, +5.0% ranged); capstone low (0.2/0.6/0.3 per 90 rounds), not robust enough for desired identity. Seraph sustains packs better.
- Lifebinder reduces pack stuns from 4.4 to 0.8, ranged 5.9 to 0.9, strong pack sustain, but boss heal barely improves and bond switching needs dedicated pressure/gear audit.
- Thornwarden melee-pack damage taken 3971 vs shared 4927 (~19.4% lower), deals more damage, but stuns 7.8 vs 4.4 — significant protection/triage regression. No ranged capstone as intended; boss prevention notably weaker than Aegis. Must tune priority/MP and examine death/retreat tradeoffs.
- Legacy paths had substantially greater damage in some fixtures; no assumption of direct numerical parity or backward balance acceptance.

## Open gates
Tune Wildbloom capstone access/coverage and Thornwarden emergency support without inflating damage; compare equal-SP and optimized builds; expand matched gear/duplicates, pressure switching, opening/KO, interception and long encounter stress, native early/frontier/farm/late worlds, Grovekeeper 8h native replay, responsive and physical mobile QA. Existing foundation early farm gates remain open. No release or RC decision.
