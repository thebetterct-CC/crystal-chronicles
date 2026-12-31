# Crystal Chronicles — The Shattered Dawn

## v0.46-dev Cosmetic Foundations — private COS-001 candidate (unpublished)

Owner authorized COS-001 implementation only on published v0.45 Refined Horizons c0568f2ee032d6d2bb63c5dfb408ad6bc3169ad8. One shard per verified unique world restoration; versioned cosmetic ownership, price-paid spending, safe legacy migration, immediate durable purchase/equip transaction and free collection reward; separate balance reporting. Existing rewards, combat, gear, mastery, assets and global themes unchanged. Solar catalog pricing (39 shards) is provisional private test data, not a released shop. See [COS-001 QA](COS-001-QA.md). No publication, shop interface or artwork authorized. Next COS-002 requires explicit approval. Published v0.45 remains authoritative.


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

### Private COS-002A/B development (unpublished)
The Shard Emporium is a Customize subview with collection browsing, wardrobe, informational milestones, shard counters, filters, purchase review and free compatible wardrobe changes. All 13 provisional Solar Ascension entries are preview-only until finished assets and renderer integration are individually verified; ownership and historical spending persist. See COS-002AB-QA.md. Published v0.45 remains unchanged.

### Private COS-003A / COS-002C update (unpublished)
The four founding job Solar Ascension palettes are now implemented and ready in the private candidate at one World-Shard each. Existing atlas frames are recolored/cached once; equipment applies per hero/job, with unchanged animation, mastery regalia and Rainbow Crystal Knight appearance priority. Emporium shows original and Solar previews. The other nine pilot entries remain preview-only. This supersedes only the all-pending status above; published v0.45 remains unchanged.
