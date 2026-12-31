# Crystal Chronicles — The Shattered Dawn

## TRN-013D — private Crystal Sanctum UI (2026-12-31)
C accepted by owner. Existing Castle/Party shortcuts lead to one Sanctum (no separate Rest menu or permanent navigation). Replaces crystal-funded facility purchasing; historical stage/ranks/credit read-only. Native gold Attunement and TAL preserved; existing Rest action reused with non-fight Gift eligibility. Shared Revelations, individual Awakening, current-job Manifestation, exact quote/commit, deeds, slots, compatibility and encounter snapshots read from existing source. 11 targeted DOM-double/durable UI groups and eight scoped regressions passed. No runtime kernel/economy changes; browser binary missing, actual browser/Android visual signoff remains open. See TRN-013D-QA.md.

## TRN-013C — private combat effects implemented (2026-12-31)
B accepted by owner. All 24 approved provisional Crystal Gift effects run only from converted-v2 encounter-entry manifestations, with owner/rank/job/resource snapshots, direct original-action provenance, typed incoming attacks, bounded counters, native then Crystal barriers, MP-only quotes/commit and victory/retreat cleanup. B saves already mid-fight finish deferred after exact original backup; no retroactive Gifts or repeated migration. No change to prices, native Attunement, job numerical tuning or published version. See TRN-013C-QA.md, TRN-013C-effects.json and TRN-013C-results.json. Next D Sanctum/Rest UI only upon owner approval; E balance and F integrated QA pending.

## TRN-013B — implemented privately (2026-12-31)
A accepted by owner. The v2 save writer/activation and explicit durable Revelations, Awakening and Manifestation commands now exist privately. Native v1 battle finishes unchanged before exact reference-credit archive and living HP fraction conversion; v2 old crystal percentage bonuses disabled only after boundary. Native Attunement, skills, SP, gear and timing unchanged. Castle discovery appearance has separate milestones; historical Chronicle remains. Raw backup, lock, replay and failure recovery required. No Gift combat effect or Sanctum UI; no publication. See TRN-013B-QA.md and TRN-013B-economy.json.

## v0.50 Combat & Progression — owner-authorized release candidate (2026-12-31)

Promote verified INT-001 Rest checkpoint ecfe531d376cd4004b3534440d9077e4eab49b85 (tree 3c15f723631ee668220acabbbe8d102db7544800) on the existing published v0.46 source e1e0dab80dd6e534cad9d80d5775241821650884. The cumulative Rest patch applied to the exact live baseline and reconstructed that tree. Only release labels, generated balance version metadata and documentation changed; 48 gameplay tables, 2,260 rows and runtime hashes identical to the private candidate. Scope CBT-003A–G, TAL-001–004, INT-001 and Rest. Owner explicitly approved live promotion after positive mobile/playtest feedback; remaining detailed G visual/physical lifecycle and early pacing QA are follow-up items, not claimed passed. COS/Ascension and CBT-004 excluded. Preserve same origin, access policy and save slots; export/import supported for separate private-site saves. Publication status is authoritative in verified deployment and HQ Release History. Next milestone design-only workshop follows release.


## CBT-003G — integrated private QA candidate (visual/device signoff open)

Verified F parent. Corrected browser lifecycle credited timestamp, one-second gaps, fractional remainder, throttled/hidden/pagehide/reload catch-up; eight-hour cap and same schema retained. Seven native-engine/saves lifecycle fixtures pass; full regression 382496s World1 unchanged; three full actual specialization-invested campaigns World1 106.88–150.72h, rank99 113.75–144.62h, rank32 8.77–10.14h across four profiles. 4 capstones bought naturally under SP-reserve policy; early dungeon/biome targets still faster, purchase-gap and route payoff reviewed. Six World2/10 native 2h cases exact replay/save round-trip, synthetic World100/1000/2000 finite; no balance changes (48 tables/2260 rows exact F). Actual browser visual/physical-device QA unavailable, so G not fully accepted; see CBT-003G-QA.md. Published v0.46 unchanged; no CBT-004.


## CBT-003F — private lifetime records and Chronicle

Private v0.50-dev.1: versioned compact per-slot records, canonical historic facts and observed-only route detail, 23 tiered deeds, 10 honorary titles, 9 seals and 4 archive unlocks. No power or economy changes; original saves backed up once. 18 targeted groups, exact native E/F and offline parity, full engine regression 382496s World1 identical to E, clock and static Chronicle renderer pass. Browser unavailable; integrated G QA deferred. 48 private tables/2260 rows; only chronicle_deeds added. See CBT-003F-QA.md. Published v0.46 unchanged.


## CBT-003E — private reward and mastery pacing

Private v0.50-dev.1: half-credit per victory before rank32; first frontier boss 3 mastery credits, Harvest 2, cleared recovery/repeat 1, uncleared practice 0. Existing rank/SP/thresholds and mastery markers preserved; one-time development gold on first conquest only. 36 fixtures, 8 matched campaign pairs, 12 matched route pairs, 8h parity, full engine regression passed; 121h46m rank99 single seed, World1 106h14m matched regression. Early timing targets remain provisional and missed; broader pacing and integrated visual QA deferred. 47 private balance tables/2237 rows. Published v0.46 unchanged; see CBT-003E-QA.md.


## CBT-003D — private encounter and expedition adaptation

Private CBT-003D: encounter tiers and selective Liberation durability, deterministic complementary existing roles, readable two-phase frontier bosses, Advance/Consolidate/Harvest and bounded readiness-based recovery retries. See CBT-003D-QA.md. No reward/mastery or specialization retuning; no publication.

## CBT-003C — accepted private combat adaptation

Private v0.50-dev.1 only. All 24 specializations audited; preserve existing identities, costs and gates. Retain productive Flourish, contextual Blood reserve, proactive Thornwarden, Harvest 8 Souls, marked Moonpiercer 10 Focus and Vigil 55% useful threat threshold. Actual payoff, missed opportunity and contextual priority fixtures verified; see CBT-003C-QA.md. Published v0.46 unchanged.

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

## Game Design Bible | v0.35 Foundation | 2026-12-29

**Status:** published Foundation baseline, with explicit design direction and open decisions. This replaces chronological design notes as the first design reference; `../DESIGN.md` remains historical. Exact live values are in `BALANCE.json` and `BALANCE.sqlite`. Runtime code is authoritative when documentation conflicts. Direction statements are proposals for discussion, not newly implemented mechanics.

### Unpublished Arcanist RC1 private playtest

Runtime tuning supersedes v0.37-dev Arcanist splash and Rift coefficients. Main synthetic targets pass; farm throughput, marked-Quiver pack identity, larger-pack tuning, late-world and actual responsive UI validation remain open. See [Arcanist brief](jobs/mage.md). Published Foundation unchanged.

### Unpublished Arcanist development candidate (v0.37-dev)

DEC-017 approved, implemented locally on v0.36-rc1. [Arcanist job brief](jobs/mage.md) records candidate mechanics, retirement/refund of nine legacy mage path nodes, 21 specialization nodes and unresolved balance targets. Candidate database: 135 legacy nodes and 42 exclusive Vanguard/Arcanist specialization nodes. Foundation remains published; this is not final balance or a release candidate.

### Unpublished Vanguard playtest candidate (v0.36-rc1)

DEC-013 tuning supersedes DEC-011 candidate numerical values. See [Vanguard brief](jobs/sword.md) and current generated database. Foundation remains published. Commander target met, Retaliator dedicated DPS guardrail met with incompatible relative target explicitly noted; Bastion raw damage and actual browser QA remain open.

### Historical unpublished Vanguard candidate (v0.36-dev)

DEC-011 approved and implemented on the development branch only. Published v0.35 behavior below remains historical baseline. The local generated balance database now describes v0.36-dev: 144 non-Vanguard art-path nodes + 21 Vanguard exclusive specialization nodes. Vanguard branch-only reset, Resolve, dynamic AI and save migration are specified in [the Vanguard brief](jobs/sword.md). Functional tests passed; balance targets not met and browser QA blocked. Do not treat the candidate as live or approved for release.

### 1. Vision and player promise

An original menu-driven, mobile-first fantasy idle JRPG about a company of four adventurers restoring corrupted worlds. The party continues the adventure while the player is away; the player returns to make interesting long-term choices about job builds, exploration, equipment, crafts and a growing floating city. The intended appeal is breadth, depth, visible mastery and collection over months or years, not a mandatory reset treadmill.

**World premise:** The Crystal is all material reality. Each world is a shard; regions within worlds have local crystal outcrops and identities. Restore a world through conquest, then discover the next. The first world is Elyndra. The story must remain original; regional atmosphere, discovery and visible restoration should communicate progress even when explicit completion fractions are absent.

**Design pillars (established):**
- Permanent, additive progress. No mandatory prestige or character wipes; failed excursions retain earned resources and experience.
- Expedition-first, fixed real-time progression. Automatic combat is the default; active sessions improve decisions, not simulation speed.
- Horizontal and vertical growth. Jobs, mastery, gear, bestiary, world restoration, crafting and Dominion should keep different goals viable.
- Meaningful build identity. Roles should be recognizable by behavior, synergy and decision-making, not just different names and colors.
- Discovery, collection and visual rewards. Prioritize newly discovered rooms, enemies, crystals and unlocks; cosmetic milestones must not grant hidden combat power.
- Respect the player's time. A wall should suggest an alternate avenue of permanent improvement, not weeks of inactivity.

### 2. Current game loop

1. Start or continue one of three independent browser-local campaigns. Create four named heroes from four founding jobs; duplicate jobs are permitted.
2. The company moves through the world, arrives at a dungeon, explores procedurally seeded rooms, fights, receives loot and discovers stairs or the guardian.
3. Auto combat spends one action per conscious hero per round (art, basic attack, movement or support behavior). AI considers range, mana, target priorities, contextual triggers and formations.
4. Victory grants gold, XP, gear and bestiary credit. Boss victories clear the location; successful progression unlocks the next destination.
5. Between excursions, recover at a field camp. Failure or an encounter timeout initiates safe retreat and recovery farming. Resume progression explicitly when prepared.
6. Check in to upgrade training, learn arts, allocate SP, change jobs, exchange gear, configure target/formation, invest crystals, assign workers, craft and research.
7. Liberating a biome unlocks a shared job crystal and cosmetic pet, a regional reward and gold benefit. All 232 dungeons restore a world; subsequent worlds reuse and recombine the 13 biome mechanics with deterministic names and routes.

**Time:** 1 tick/second; offline catch-up capped at 28,800 elapsed seconds (8 hours). Never silently change simulation speed for balance. Browser-local persistence means exports remain important; account synchronization and native packaging are not implemented.

### 3. Progression layers and their boundaries

| Layer | Scope | Current design purpose |
|---|---|---|
| Hero XP/level | Individual hero | Broad base-stat growth and level-scaled gear |
| Gold training | Individual hero, cross-job | ATK, HP, DEF, MP; scalable rank limits |
| Job rank / SP | Individual hero × job | Arts, linked passives, paths, instincts, mastery; preserve when unequipped |
| Job crystals | Campaign | Unlock job for any hero; duplicates do not stack a trait |
| Gear | Campaign inventory; equipped per hero | Seven slots, rarity/affixes, biome sets, manual choice and automation |
| Castle blessings | Campaign | Crystal-funded party bonuses, four 40-rank tracks |
| World/biome restoration | Campaign | Permanent conquest, gold bonuses and next-world access |
| Codex | Campaign | 91 species, first discoveries, hunt milestones and region collections |
| Dominion | Campaign | Parallel resource production, workers, buildings, trades, arcana and forge |
| Appearance | Per hero / job, or browser theme | Cosmetic-only expression and achievement |

Resources: gold funds training, building and craft costs. Crystals fund blessings; discoveries and conquest earn them. SP belongs to the hero's current job. Wood, stone, iron, food and aether power the city and forge. Specialty goods (Heartwood, Moonstone, Starsteel, Sungrain, Aetherglass) gate tools/projects and high-level construction. Ingots craft gear; insight, ink and echoes fund arcana. These are distinct systems, not interchangeable currencies.

### 4. Jobs and combat

All 17 jobs use four foundational stat/range families. The current game already contains unique traits, 51 arts, 51 connected passives, 153 path nodes, 17 instincts and permanent cross-job mastery bonuses. This provides mechanical variety, but two player playthroughs indicated identities need more development. Preserve the roster while reviewing differences systematically.

| Job | Family | Current identity / design focus for review |
|---|---|---|
| Vanguard | Tank | Guard, taunt, ally protection; proactive protector |
| Arcanist | Caster | Cluster burst, chill and focused magic |
| Wayfarer | Ranged | Weak-target attacks, mark and volley |
| Luminary | Support | Direct emergency/group healing and ward |
| Grovekeeper | Support | Regrowth, nature restoration and roots |
| Moonstalker | Ranged | Marked-target precision and blind |
| Grave Knight | Tank | Life drain, guard and silence |
| Pyromancer | Caster | Burn, exposure and burning finishers |
| Starseer | Support | Mana restoration, inspiration and healing |
| Nightblade | Ranged | Execution, blind and mobility |
| Mire Witch | Caster | Poison, chill, roots and silence |
| Dune Sentinel | Tank | Persistent guard, exposure, root and blind |
| Frostweaver | Caster | Chill, shatter and control |
| Tidecaller | Support | Healing, ward and recovery/control |
| Spore Archer | Ranged | Poison, mark, root and multi-target pressure |
| Prism Knight | Tank | Party wards and ward-scaling offense |
| Void Scholar | Caster | Silence, decay, exposure and piercing burst |

The exact art text, MP, cooldowns, passive and branch effects are exported in the balance database. `dist/engine.js` owns foundational arts, combat pipeline, stat formulas and job progression; `dist/jobs.js` owns advanced job kit data and execution; `dist/paths.js` owns path/instinct effects. A listed kit order is not a guarantee of actual AI priority: inspect the execution code and test conditions.

**Rank and SP system:** ranks 1–32 require six battle wins per increment (186 total for rank 32). Rank 32 onward counts successful dungeon bosses, including farm clears. For rank 32 + n, additional threshold is 2n + round(538(n/67)^2); rank 99 needs 672 additional clears, no restored-world gate. Internal completion marker is 859. Arts can be learned in any order at ranks 1, 12, 32 for 1/3/5 SP; upgrade to rank 2 at rank 4 costs 2 SP, reducing cooldown by one (minimum one). Path gates 2/14/42, max ranks 3/3/1, costs 1/2/4 SP per rank, requiring two ranks in previous node. Instincts check every fifth combat round; gates 8/22/52/75, costs 2/3/4/5 SP. Art-linked passive effect caps at 10 ranks, its corresponding core-stat investment continues. Mastery adds permanent +4% HP/ATK or +6% DEF per job depending on job, plus a cosmetic companion. All 17 mastered unlock Rainbow Crystal Knight appearance per hero.

**Rules that should be preserved unless we explicitly approve a redesign:**
- Skill settings and investments belong to the hero/job, not the party.
- No universal best job at every stage; distinct trade-offs should emerge through mana, uptime, roles, encounters and synergies. This is a target, not a proven current property.
- Status effects include guard, ward, taunt, chill, mark, burn, poison, decay, root, silence, blind, expose, Regrowth and inspiration; inspect status interactions before tuning. Non-stacking DoTs must not become accidental infinite damage loops.
- Contextual auto-use must have meaningful fallback actions; changing toggles must not reset running cooldowns.
- Combat and offline simulation share the same engine. Preserve deterministic test fixtures and save migration.
- World 1 dungeon 4 is an intentional early investment check, not a permanent bottleneck. Default uninvested parties are expected to stop there and safely recover.

### 5. World, enemies and collection

13 geographic biomes and 232 authored World 1 dungeon destinations; later worlds generated on demand with 69 recommended levels per world. Each dungeon has 1–3 floors, 5–24 rooms in branching layouts; normal, elite, cache, sanctuary, guarded stairs and final boss rooms. The atlas and exploration reveal visited spaces without showing future floor/room totals. Distinct enemy roles: Guardian, Shaman, Assassin, Hexer, Artillery, Devourer, Nullifier, Berserker. Four boss behaviors (Sweep, Pulse, Pounce, Cleave) vary targeting. Species are shared across world instances: four recurring bosses + three ordinary creatures per biome, 91 species total / 52 bosses. Discovery and hunt rewards are automatic, idempotent and permanently tracked.

Biome liberation should feel like restoring a region, not acquiring a separate universal shard. World restoration is the actual shard milestone. Generated worlds are practically open-ended within number, save-size and browser limits; later content relies on reusable biome assets.

### 6. Armory, rarity and forging

ATK/DEF/HP/MP and percent stats are affected by equipment and related systems. Current ordinary bag cap is 700 with separate reserved T0 storage. All heroes may equip any stored item or exchange slots with a teammate; hero tags guide automation. Rarities Common, Uncommon, Rare, Epic, Legendary have 0, 1–2, 3–4, 5, 6 affixes respectively. Natural affixes are ordinarily T1–T3; T0 can occur only on natural drops, begins with 2% probability and continues with 50% chances until first miss. Conditional on six available affixes, six T0 rolls = 1/1,600; it is not a per-kill probability. T0 is locked to forge editing, protected, does not scale and requires sale confirmation. Ordinary items may be tempered or have affixes replaced. Gear never scales automatically with hero level.

13 biome sets, seven slots per set, two- and four-piece bonuses. Matching drops reflect terrain; boss rewards have a dedicated set roll. Automatic upgrades preserve set thresholds and equipped T0; manual control remains essential for synergy. Default auto-sale sells obsolete Common/Uncommon only. Hero switching never deletes equipment. Gear score is a heuristic, not a perfect build optimizer.

### 7. Dominion and parallel systems

Skybound Dominion's three districts have nine plots total, eight initially available. Hearthstead provides population capacity; five resource production buildings support five guilds; three unique Arcana facilities complete the city. Preserve all six basic building types when converting duplicates. Build, move, upgrade and assign workers. Production every 15 seconds; residents may arrive each minute for ten food if capacity allows. Production guild crew XP accrues each minute across all assigned workers. Crew rate per worker = 1 + floor(building level/5) + floor(tool rank/5); every 80 crew XP produces one specialty good, even after cap.

Building cap 30; levels above 10 require appropriate tools and specialty materials. Guild cap 99; active minigame tiers at 1/12/35/65. Tools/projects cap 15 with recipes spanning professions; projects grant expedition bonuses and milestones at 6/10/15. Castle blessings cap 40; Smithing cap 50, with refining minigame and resource costs; rune, study and circuit progress persist. Arcana research has 20 ranks per effect; rune engraving ten per rune (global engraving, individual binding); Echo Belfry circuit size 4×4, 5×5 at building level 10, 6×6 at 20. Pets are cosmetic: three initial plus one per biome. Offline city growth shares the clock and should complement, not replace, dungeon progression.

### 8. UI, art and experience constraints

Original pixel JRPG art and articulated battle sprites; blue/silver classic theme with optional job themes. Current navigation covers Adventure, Atlas/Dungeons, Party, Customize, Camp/Dominion, Codex and Settings. Preserve mobile readability, tappable controls, automatic follow-view, optional browsing, meaningful notifications and a comprehensible offline report. Keep information close to the system it describes. Job revamps must update descriptions, contextual triggers, icons and previews, not only engine code. Save import/export must remain clear and independent per slot.

### 9. Design guardrails and open questions

**Current constraints:** static buildless web game; browser-local saves; no paid currency/ads, forced prestige, accounts or cloud sync; limited authored world variety; no verified native app. Large numbers and save validation matter. Do not claim all systems are balanced merely because they pass functional tests.

**Next design decisions (not approved implementation):** Define each job's unique combat loop, core resource/status relationship, strengths, weaknesses, progression payoff, allies and counterplay. Should advanced jobs remain sidegrades instead of direct upgrades? How strong should specialization be versus flexible solo roles? Should active play gain new strategic choices without becoming mandatory? What are target time-to-unlock and mastery pacing at multiple account stages? What amount of world variation should be authored before scaling?

**Change control:** The user owns design approval. Keep implemented baseline separate from proposals. Each accepted redesign updates this Bible, runtime data, balance export, roadmap, tests and release notes together. See `DEVELOPMENT-ROADMAP.md` for procedure.

## INT-001 private candidate (2026-12-31)
TAL-004 constellation interface integrated atop CBT-003G; 17 jobs, 320 nodes, 252 links. Combat, SP, saves, and balance unchanged; see INT-001-QA.md. Not published to the live game.

## INT-001 Rest after battle (private)
Player-initiated expedition hold after current battle (or immediately outside combat), preserving phase/timer, routes, rewards, and job restrictions. No free healing or expedition gains while held; Dominion continues; manually resume even after reload. See INT-001-REST-QA.md.

## TRN-013A — private Ascension foundation (inactive)

Owner approved TRN-012A–G and authorized only private TRN-013A. Against verified v0.50 `74949bea`, an inert catalog/validation module adds all 24 provisional Gift descriptors, canonical deed/Attunement/slot derivation, per-hero/per-job fixture contracts, tentative v2 discriminator and separately versioned encounter shape. Legacy v1 saves, all blessings and Attunement, economy, simulation, jobs, UI, and implemented numerical balance remain native and unchanged. No purchases, active conversion, Gift effects or UI; no B–F work or publication. 19 targeted foundation groups plus 17 existing native QA groups, three exact matched 8h legacy controls, all preexisting runtime assets identical except inert loader, regenerated 48 tables/2,260 rows byte-identical. See [TRN-013A QA](TRN-013A-QA.md). Proposed metadata is not implemented balance. Candidate is awaiting owner acceptance.
