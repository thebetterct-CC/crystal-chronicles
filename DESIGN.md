# Emberveil — The Shattered Dawn
## Prototype v0.1 design
**Genre:** original idle dungeon JRPG. **Platform:** mobile-first browser prototype; native Android/desktop packaging is a future decision. **Audience:** fans of idle systems, long-term mastery, and party-building.
### Design pillars
1. Permanent growth: no required resets. A defeat triggers a brief recovery, not a loss of levels, items or mastery.
2. Expedition-first: the party battles automatically; meaningful check-ins are choosing destinations, improving individual builds, and allocating scarce currencies.
3. Collection rewards: bestiary milestones earn permanent Ember; future gear catalogue and job mastery add horizontal goals.
4. JRPG identity: named heroes, an original fantasy narrative, differentiated jobs, pixel art and cinematic dungeon progression.
### v0.1
- Four jobs: Vanguard (tank), Arcanist (burst), Wayfarer (damage), Luminary (healer). Each has three rankable mastery attributes and a periodic signature skill.
- Six dungeons, each with four normal fights and a boss. Clear to unlock next; repeat to farm. Difficulty increases by region.
- Gold buys training (mastery points); XP levels heroes and earns mastery. Equipment is loot with class-specific weapons and armor, three rarities; optional auto-equip. Ember from first clears and bestiary milestones buys party blessings.
- Local autosave and offline simulation of up to eight hours; exports/imports as JSON.
- Original procedural pixel artwork, no audio in this build.
### Future roadmap
v0.2: job selection and advanced jobs, configurable skill priorities, equipment affixes and rare named drops.
v0.3: broader dungeon encounters, a town hub, crafting, quest contracts, collectible relics.
v0.4: permanent mastery bonuses, branching party tactics, bosses with distinct mechanics, optional challenge towers.
v0.5: polished sprites, sound, Android/PC packaging, save migration and synchronization design.
### Test questions
- Does the party look alive and feel like a JRPG?
- Are upgrades meaningful enough, and does the early loop move at a good pace?
- Which should be deeper first: job trees, equipment, monster variety, exploration?
- Is offline progress useful without making active check-ins pointless?
### Known limitations
Prototype balancing is deliberately quick. No cloud sync, native app, manual encounter commands, selectable jobs, detailed narrative events, or final endgame. Offline speed always uses 1x simulation. Loot overflow auto-sells at 60 items. The browser saves to local storage, so exports are recommended.

## v0.2 — Living overworld
The game now uses a simulation-driven expedition loop: Lantern Refuge → road travel → dungeon entrance → exploration → combat → looting → next room → exit → return → rest. Auto-routing selects the highest unlocked dungeon within a level threshold and falls back following a defeat. Manual farm routes take effect at the next departure, preserving current expedition progress. Existing v0.1 saves migrate without resetting heroes, gear, XP, gold or dungeon unlocks. Pixel artwork uses original overhead maps with roads, town, six landmarks and connected dungeon rooms. Current layouts are compact and reusable; future versions can add procedural floor generation, enemy packs, genuine pathfinding and expanded towns.

## v0.3 — Shifting Labyrinths
- 18 locations across three regional world maps, 13 visual biome styles. Stable original dungeon IDs and unlocks.
- Each fresh expedition rolls a seeded layout: 1–3 floors, 5–8 rooms per floor, 5–24 rooms overall. Size ranges are authored by location. The first site is always one floor/five rooms but its layout changes; endgame locations can roll 24 rooms.
- Floors are randomly generated connected orthogonal branching trees. A randomized depth-first route visits each unique room, backtracks through its connected corridors, and visits a guarded staircase or boss last. On return, the party backtracks through each floor toward the exit. The seed, floor layout, progress and encounter state are stored in the save.
- Room types: normal encounters, elite encounters, treasure caches (item and gold), sanctuaries (heal), guarded stairs, final boss. A dungeon only counts as cleared on the final boss.
- Original pixel biome palettes and props, a browsable three-region map, floor meters and expedition-wide room progress. Additional named enemies and bosses are in the bestiary.
- Old saves migrate to a compatible original five-room expedition; generation applies on the next departure without deleting earned progress.
- Limitations: procedural floor graphs are tree-based, not arbitrary maze loops; art and combat are still prototypes, and enemies share base combat formulas.

## v0.4 — Company of the Dawn
- The world atlas and dungeon expedition are independent screens. A default-on follow-party view switches between them during travel and dungeon entry; manual browsing disables the follow mode until reenabled. Successful dungeon clears add a persistent green check above the matching landmark, derived from the campaign clear record. No forced resets.
- Encounters contain one to three individually positioned enemies, with bosses gaining adds in later areas. A separate combat view animates the actual movement, attacks, skill effects, healing and health of each unit. The floor map remains accessible while fighting.
- Kael (Vanguard) approaches the closest enemy, taunts nearby foes with Guard Break, and reduces incoming damage. Lyra (Arcanist) targets groups and uses Starfire for area damage. Finn (Wayfarer) targets weakened enemies with Twin Shot. Mira (Luminary) heals the lowest-health living ally with Dawnlight when needed, otherwise attacks. Range, movement, cooldown, guard and taunt affect simulated outcomes; enemy targets and movement are individual.
- Enemy kills reward XP, gold and bestiary progress once per individual; the room is cleared only after the whole enemy group falls. Pack rewards are weighted to preserve the previous room economy. Existing saves preserve characters, campaigns, layout and an in-progress encounter; a legacy single-enemy encounter migrates to a single combatant and future rooms use packs.
- Prototype combat balance, sprites and fixed role policies are initial values; richer skills, enemy AI, formations and tactical customization remain future work.

## v0.5 — Crystal Chronicles: Armory
- Rename the game Crystal Chronicles — The Shattered Dawn. Keep the original storage key and established hosted URL for save continuity.
- Original nostalgic blue/silver menu treatment, readable sans-serif typography and existing original pixel characters; not a reproduction of an existing game's UI or assets.
- Party lists portraits, level, health, mastery points, equipment status and available upgrades. Selecting a character opens an individual equipment paper doll with the existing weapon and armor slots, compatible bag items, slot filtering, exact stat comparisons, safe swap/unequip and selling. Mastery and AI are in a separate detail tab.
- Character-specific auto-equip override inherits the shared bag setting by default. Manual unequip refuses when the bag is full rather than automatically selling equipped gear. No new equipment types or economy rebalance at this stage.

## v0.6 — Chronicles of Steel
- Title menu opens on every launch. New Adventure leads to a slot and four-character creator; Continue lists up to three independent browser-local campaigns with party names, level, location, conquest and last-save time. The previous single-slot save migrates to Save 1 while retaining the legacy key as a backup; original timestamps and progress remain intact.
- Every character has an independent name, stable party ID and selected class. The four original classes (Vanguard, Arcanist, Wayfarer, Luminary) can be assigned in any combination, including duplicates. Classes determine base attributes, AI, skills, sprites and weapon/off-hand loot; equipment ownership still uses the stable party ID to keep identical classes separate.
- Seven equipment slots: weapon, armor, helmet, gloves, boots, accessory and off-hand. Existing equipment and bonuses remain unchanged; added slots drop with complementary attack, defense and HP bonuses. Off-hand gear is class-specific. Shared bag holds 200 items; gear filters by owning character/type and can sort upgrades first.
- Save and return from Settings. Active slot saves automatically, while inactive slots only simulate their offline progress when continued. Close Game exits the active game to a safe closed screen; script-opened windows may close automatically, otherwise the browser prevents forced tab closure.

## v0.7 — Merchant’s Oath
- Remove the redundant Bag screen. The Party roster now shows the party-wide auto-equip and auto-sell settings, storage usage (still 200 items), and lifetime automatic-sale totals. Spares remain accessible in their owner's paper doll, including stat comparisons and manual sale.
- Auto-sell defaults on, using the same gear score as auto-equip. Weaker or equal-score drops and replaced items are sold at normal value; with auto-equip disabled, only the strongest unequipped upgrade for each owner and slot is retained (rather than duplicates). No equipment is reassigned between heroes. Manual unequips are protected until manually sold or re-equipped; a manual downgrade does not automatically destroy the stronger item.
- Turning auto-equip on applies available unprotected upgrades; individual overrides remain. Turning auto-sell off allows all ordinary drops to accumulate up to the same capacity, with the existing overflow sale behavior. Turning it back on cleans up obsolete spares. Pre-v0.7 saves migrate once, selling obsolete stock and applying upgrades to auto-equip-enabled characters. Auto-sale counts and gold are tracked in the journal, Party, Camp and offline summary.

## v0.8 — Paths of Valor
- Keep the four starting classes and give each three active abilities, all unlocked and enabled from level 1. The new Abilities tab in each character profile shows the priority order, description, contextual trigger, independent auto-use toggle, live cooldown and number of casts since this update. Equipment and permanent Mastery remain separate.
- Vanguard: Iron Aegis (emergency guard and nearby ally wards), Guard Break (melee strike, taunt and guard), Crescent Slash (nearby area attack). Arcanist: Starfire (clustered area damage), Frostbind (chills durable/elite/boss enemies, reducing attack and movement), Rift Bolt (focused single-target damage). Wayfarer: Twin Shot, Hunter’s Mark (teamwide damage amplification), Volley (bow-range area damage). Luminary: Sanctuary (nearby multi-target heal), Dawnlight (single-target heal), Radiant Ward (protect a wounded ally).
- Each combat tick gives each living hero one skill, normal attack, or movement action. Enabled and ready skills use contextual conditions and fixed per-class priorities. Cooldowns are independent, counted in simulated combat rounds, and reset on room entry; disabling/re-enabling does not reset them. No MP cost, manual casting, ability ranks, level locks, or configurable ability order yet. Guard and ward use the strongest mitigation rather than stacking; chill and marks do not stack.
- Journal logs each ability cast once, the combat view shows guard, ward, chill and mark, and visual effects distinguish healing, protection and magic. All ability settings, use counts, current cooldowns and combat statuses persist independently per character/slot. Legacy campaigns retain current gear, stats, expedition and existing signature ability cooldown; new abilities default on. Live combat and offline simulation use the same logic. Ability effects and cooldowns are initial balance values.

## v0.9 — Battlefield Reborn
- Original 16-bit/HD-2D-inspired battle artwork: 13 painted pixel-art biome backgrounds, four distinct class sprites with idle and action poses, nine original enemy archetypes (reused across biomes), depth-sorted characters, atmospheric lighting, class-specific weapon and spell effects, readable individual HP bars, enemy action cues, floating damage/healing numbers, and a three-round victory view. The world/floor maps keep their existing compact navigational style. All art is original; no external game's assets are used.
- Regular rooms spawn 4–6 monsters, elite/guarded-stair encounters 6–8, bosses 3–5 minions in addition to the boss (4–6 total). Each gets independently allocated HP, AI, targeting, attack cooldowns, defeat rewards and visual status. Boss retains 72% of encounter HP. Soft separation reduces same-side sprite pileup. Normal monsters strike every other round; bosses every third round plus occasional sweeps.
- Early HP scaling and rewards are adjusted so battles have time for multiple ability rotations. Sample of 40 fresh standard-roster campaigns across the first six dungeons: regular rooms averaged 13–16 combat rounds, elite rooms 20–26, bosses 37–42; first dungeon cleared in approximately 84–138 seconds including travel, with all 40 completing without retreat. These are tuning observations, not guarantees. Faster modes still accelerate the simulation, but each combat round is now presented separately during normal live play. Early HP scaling tapers off with dungeon level so progress can still feel powerful.
- Existing saves keep all progress, including ongoing fights and ability toggles; new encounters receive updated pack generation. Most of the new visual detail is confined to combat and class portraits; world/floor-map exploration remains functional and visually compact.

## v0.10 — Paths of the Sunheart
- Each of the four base classes has a branching skill tree. Each character begins with 1 SP, optionally spent during creation on an explicitly selected starting ability (a class-recommended choice is preselected), and gains 1 SP per level. The three class abilities are independent 1-SP unlocks; each branch unlocks one thematic repeatable passive stat rank (1 SP per rank) and a level-4 Quickcast technique (2 SP, reduces actual cooldown by one round, minimum two). Only learned abilities can be auto-used; their individual toggles and live cooldown readouts remain. Gold-to-SP training removed to keep level-ups meaningful. Existing campaigns preserve previously available abilities as rank 1, their toggles, stat ranks, and unspent mastery points as SP; no respec yet.
- Normalize base XP to a clear budget, approximately 60% through individual kills and the rest from the boss room's victory. Room count and pack size cannot inflate the full-clear base reward. Early XP thresholds and budgets line up to one level per clear for the first six dungeons; thresholds rise to about 3–4 clears per level at the end. Wisdom blessings and retreat/farm XP can accelerate actual progress. Existing character levels remain intact, with fractional progress through the current level preserved. New enemy recommended levels follow the intended XP curve; early enemy damage and boss health were reduced to compensate for fewer starting abilities and fewer mid-dungeon full heals.
- 54 distinct dungeon destinations with unique named bosses and enemy groups, up from 18. Each of the 13 biomes has exactly three times its original number (3 locations in eight biomes, 6 in five biomes). The original names, bosses, enemy identities and clears remain; new locations are interleaved into biome progression. Legacy numeric IDs are migrated once; all previously accessible locations remain accessible and newly inserted dungeons are unlocked if before the old frontier, but not falsely marked cleared. Auto-route prioritizes the earliest eligible unconquered location. All layouts retain 5–8 rooms per floor, 1–3 floors.
- Thirteen original illustrated region maps with a selectable biome list, map marker buttons linking to destination cards, gold-highlighted expedition route, moving detailed character sprites, separate cleared/locked/current markers, and a biome-filtered bestiary. The route is a stylized representation within each biome rather than a continuous seamless world. New enemies use the existing shared sprite archetypes; new environments use newly painted maps.
- Sixteen seeded full-campaign simulations with the recommended starter abilities, no further skill purchases, no Wisdom blessing, cleared all 54 dungeons with zero retreats. Each reached Lv. 2 after the first clear, Lv. 7 after six clears and Lv. 26 after the final clear; late level milestones occurred at four-clear intervals. Playtest time at 1× was about 4.9–5.4 hours without active optimization, and composition/gear/blessing/skill choices affect combat speed.

## v0.11 — Rise of the Citadel
- Sunheart Castle replaces the former retreat screen. Four upgrade facilities retain the existing permanent party bonuses and rank caps (20 each). Total purchased ranks unlock six original painted architectural stages at 0, 1, 6, 16, 31 and 51, with individual rank meters and next-stage progress. Artwork is a shared depiction of the same keep expanding into a crystal citadel. All prior Ember balances are automatically transferred one-for-one into Crystals; existing upgrades remain.
- One farming choice per biome, unlocked only after all its dungeons have been conquered. The next departure selects a randomized location in that biome (avoiding the immediately previous location when possible) and snapshots the minimum party level as the base scaled level, never under the original location level. Existing floor/room enemy offsets, level-based equipment and gold drop tables remain; farming XP is normalized to a level-appropriate budget tapering from one to four expeditions per level. First-clear crystals remain one-time rewards. Automatic progression prioritizes unconquered unlocked locations, falling back to randomized final-biome farming once the campaign is complete. Existing pinned routes convert only when the biome is eligible; the ongoing expedition is preserved.
- Zero HP stuns a character for four combat seconds; they cannot act or be targeted by enemy attacks while stunned. Healing spells can target them, prioritizing the lowest HP ratios. On recovery they retain healing received, with a 20% minimum HP recovery so even a party without a healer will not permanently stall from a full-party knockout. No retreat or room reset occurs. Historic retreat statistics are retained for save compatibility.
- After 60 simulated combat seconds in the same room, a manual Crystal Rally action becomes available once per battle. It grants +60% attack and +35% defense for the remainder of that encounter, with visual indicators and persisted activation state. It is never automatically spent during offline simulation. Balance values are initial tuning targets.

## v0.12 — Wanderers of the Veil
- Campaign grows from 54 to 232 distinct named dungeon destinations, preserving all 54 original encounters and bosses and adding 178 locations and unique named bosses. Biome counts: 14/15/16/17/18/18/18/18/19/19/20/20/20. New locations share each biome's enemy families, original painted art and varied randomized layouts, retaining 1–3 floors with 5–8 rooms each. Large late expeditions tend toward three floors. The atlas displays the full biome (14–20 destinations) together; all individual clear marks and whole-biome farming remain.
- Pacing measured at 1× simulated time with the standard recommended starter skills, auto-equipping gear and no subsequent skill/upgrade purchases or manual rally use: seeded runs 1234 and 4321 took 30.73 and 30.58 hours overall; enchanted woodland 69–71 minutes, crystal labyrinth 3.29–3.36h, void archive 3.42–3.60h. These are reference tuning measurements, not wall-clock guarantees; speed, composition, skills, gear, castle upgrades, offline time and random layouts change elapsed time. XP budgets dynamically align with the original one-level-per-clear for the first six, gradually tapering toward one level per four clears near the end. First-clear crystal rewards now grow by biome instead of raw zone index to avoid explosive rewards when the campaign has more locations. Old in-flight expeditions retain their previous XP budget, layout, enemy state and recommended level; old IDs/clears/unlocks map onto the expanded atlas. New locations are not falsely marked conquered, so previously conquered biomes need their new locations before whole-biome farming can resume.
- All 12 active abilities expend MP (10–22 per cast). Class starting MP: Vanguard 36, Arcanist 60, Wayfarer 44 and Luminary 68; +1 maximum MP per two levels, capped at +20. Basic attacks restore 2 MP. Every three combat seconds and every three noncombat seconds restore 1 MP; sanctuaries restore 35% maximum MP and castle rest restores all MP. Mana persists across rooms and saves; old heroes initialize at full mana once. A cooldown-ready ability must have sufficient MP. The Luminary keeps a Dawnlight reserve when contemplating Radiant Ward; basic attacks remain the fallback. MP bars appear in battlefield, party and character profiles; skill tree displays MP cost and insufficient-MP status.
- The Explore navigation entry stays on a single large live viewport: the region map during travel/return/rest, mapped procedural floor during movement, and battle artwork during combat. Floor-map inspection remains available during battle. The World Atlas is an inspection subview accessed from Explore, and returns to the live viewport. Floor layouts use the original painted biome scene as subdued backdrop with readable procedural corridors and room icons. Scene uses the same 16:9 pixel-art treatment and detailed sprite system; travel traverses a full-biome route, with unlocked and locked numbered markers and check marks for each conquest.

## Full-biome conquest atlas (v0.13)
- Every destination in the selected biome is shown simultaneously, on its original painted landscape. Green check marks and conquered trail sections show territorial progress, the party follows the full route, and the current expedition is highlighted gold. Select a pin for dungeon name, difficulty, layout, boss, and status. The optional compact destination list remains available.
- World conquest overview displays all 13 biomes and all 232 unique dungeon markers at once, with per-biome completion meters and world total. Tap any biome to zoom into its entire map.
- The view changes only: progression pace, dungeon unlocks, saves, combat, skill trees, gear and farming remain unchanged.

## Radiant Sunheart and meaningful progression (v0.14)
- The fourth dungeon is the first meaningful build check. Normal early rooms teach combat and supply gold; its guardian is deliberately much more demanding. The later frontier scales fixed campaign difficulty (not capped by the party's level), while scaled biome farming remains unlocked only by liberation. The new opening was calibrated across eight seeded uninvested default parties: all clear exactly three dungeons and stall at the fourth boss.
- A room that lasts 130 simulated seconds without victory triggers safe retreat. Crystal Rally becomes available at 60 seconds, increases attack and defense, and extends the limit by 40 seconds. Stuns and healing remain intact. Failed parties keep loot, XP, and completed dungeons; they automatically farm previously conquered safe locations (or a non-conquering practice run if none exist) until the player explicitly resumes progression.
- Gold now funds individual permanent training (ATK, HP, DEF, MP) from the Castle or character's Training tab, with escalating rank costs and bonuses growing with level. Skill points remain independent, and crystals still fund castle facilities.
- Five rarity bands: Common 0 affixes; Uncommon 1–2; Rare 3–4; Epic 5; Legendary 6. Items roll unique actual stat affixes with strength tiers and appropriate level-scaled magnitude, including critical chance/damage, MP, MP regeneration, healing, penetration, mitigation, ATK, DEF, HP. Old equipment keeps base stats and gains deterministic affixes once on migration; gear auto-score is a heuristic and manual builds can override it.
- Independent rarity auto-sale toggles sell obsolete items only, preserving stronger upgrades and individually protected gear. Defaults: Common/Uncommon sell, Rare/Epic/Legendary keep. A full 200-slot store warns when new items cannot fit; never silently sell items of protected rarities.
- Completing every dungeon liberates a biome, adds its unique named, themed Sunheart shard, a one-time gold/crystal reward, and +3% permanent gold from combat and caches. Existing previously complete biomes recognize their shard/passive boon without retroactive currency payouts. Local crystal growth follows individual clear marks, with greater radiance, unique matching palette and shard silhouettes upon full liberation. World conquest shows the assembled 13-facet Sunheart.

## v0.15 — Worlds of the Crystal
**Canonical correction:** The Crystal is material reality/the universe, not a finite artifact. Every individual world is one shard. Biomes are regions within that world. Local crystal outcrops still radiate in the color of their biome as the corruption recedes; only the full restoration of an entire world makes it a restored shard.

- World 1 (working name Elyndra) keeps its original 232 dungeons, 13 biomes, rooms, gear and initial difficulty gate. Clear all 232 to discover the next world automatically; no prestige, character resets or endpoint.
- New worlds are deterministic on-demand from a numbered seed: shuffled biome itinerary, new location and boss names, distinct bestiary IDs, varied routes and per-expedition branching layouts. Art uses the existing 13 biome paintings with orientation and route variation; more authored biomes/enemy variants can expand this generation pool later.
- Global dungeon IDs partition by world. The atlas has sequential and direct world navigation, preserves all previous conquests, supports cross-world scaled farming, and depicts one world-shard restored progressively by its biomes. Older completed biomes retain credit and already-paid rewards. Fully cleared legacy worlds migrate to one restored world and unlock world 2 (no duplicate currency).
- Subsequent worlds add 69 recommended levels per world; late-game attack/HP/DEF and enemy/economy magnitude grow with character/encounter level. Training limits expand as heroes gain world tiers. World restoration adds 10% additive battle gold and a world-scaled one-time gold/crystal award; existing biome rewards remain as regional incentives.
- This is an open-ended procedural foundation within browser number/storage limits, not an assertion of literally infinite data. Later worlds reuse biome art and enemy models for now. Further balancing and content expansion will be important across long runs.
- Regression: eight uninvested seeded parties stall at World 1 dungeon 4 boss, as before. Managed live simulation cleared the first 464 dungeons in 204,719 game seconds (56.87 hours), reached level 134, unlocked World 3, 15.7M gold, no retreats (active investment).

## v0.16 — The Open Road

- Adventure presentation now prioritizes discovery over completion counters. Current floor and room are shown without a total; unvisited rooms, floors, contents, and bosses are not previewed. Floor plans reveal only traversed passages and discovered chambers.
- The world atlas retains all landmarks, liberation checkmarks, radiant terrain, and restored world-shard art, without biome or dungeon completion fractions. World-shard restoration remains visual. Bestiary alone retains explicit aggregate discovery and hunting-milestone completion bars and individual hunting rewards.
- Travel uses physical atlas coordinates and the shortest direct straight-line journey in the current biome. Crossing regions/worlds uses map-edge transitions; terrain artwork does not yet impose collision or pathfinding constraints. The party rests for four game seconds at the entrance of the dungeon it just cleared, fully restores HP/MP, and directly departs for the next objective without returning to the castle. Castle remains available for management and upgrades. Unlock order, farming and balance gates are retained. Mid-travel position persists; older saves migrate their former travel/rest state.
- QA: full engine regression passed including 69,600 generated layouts, 232 conquests, eight-seed fourth-dungeon stall, infinite worlds, direct travel, saved journey position, legacy travel migration, field camps, and hidden room discovery. Browser preview verified adventure, floor map, world atlas, and bestiary.

## v0.17 — The Living World
- Continuous fixed 1× simulation: one in-game second per real second. Removed the pause/resume and speed controls from both the adventure and world atlas. Progression/farming controls remain, since they choose the expedition rather than alter time.
- Older saves using accelerated speeds or pause are normalized to 1× and active time. Previously paused saves do not retroactively receive offline rewards for paused time; subsequent offline catch-up remains one simulated second per elapsed second, capped at eight hours.
- Independent development milestone archive includes all tracked source, original art, regression tests, design history and local play/backup instructions.

## v0.18 — A Worthy Adversary
Customize lets a player preview and equip a shared job crystal on any hero. The four founding jobs are available immediately. Each of 13 biomes grants its themed job once per world on liberation. Repeat worlds yield additional copies of the same job with no stacking bonus. Older saves receive crystals for existing liberation records. Biome jobs inherit the sprite and active tree of a founding job, adding a special trait. Changing jobs remaps ability ranks and cooldowns by slot, keeps personal equipment, level, training and passive ranks, and scales current HP and MP to the new maximums with integer rounding.
Three formations set opening positions. Six target priorities guide offensive targeting. Eight enemy roles appear after dungeon four outside recovery. Biome guardians have stronger stats, with root renewal, moonveil and grave toll for the first three biome types. Retreat reports retain metrics while recovery continues. All encounters use the same fixed-speed and offline simulation.

## v0.19 — Crystal Mastery

Each hero trains each job separately. Switching restores that hero’s SP, talents, skills and auto-use choices for the selected job. Older saves keep learned abilities and SP on the equipped job. Victory tracking starts with this update.

Each job begins with 1 SP. Pick any of its three arts first. Six battle victories advance one job rank. The second and third arts require ranks 5 and 16, with 3 and 5 SP granted at those milestones to cover their costs. Eight talents add 66 incremental ranks. The four founding sprites and thirteen biome sprites follow the equipped job.

## v0.20 — Echoes of the Crystal

Each of the 17 jobs has a signature art and two specialization talents. Signature talents require the art to be learned and open at rank 8, with higher ranks every six job ranks. Heritage talents open at rank 12. Both cost SP and remain saved with each hero's job. The 13 biome jobs modify one art from their founding family; the original ability IDs remain stable for saves, cooldowns and auto-use settings.

All 232 destinations in Elyndra have individually named landmarks, retaining the original hand-authored locations. Biomes now have proper geographic names. Later worlds use deterministic world names, biome-specific region names, and diverse site name structures, preserving dungeon IDs, order, terrain, level, layout mechanics and bestiary keys.

## v0.21 — Crystal Vocations

All 17 jobs now have independent kits of three active arts and three connected passives (51 unique arts and 51 named art-specific passives). The four founding jobs retain their first-world abilities. The 13 biome jobs have independent art IDs, costs, triggers, effects, themed mastery and status behavior. Burn, poison and decay are non-stacking damage-over-time types, root prevents movement, silence suppresses normal enemy role support, blind reduces enemy attack damage, exposure increases armor penetration, Regrowth heals over time and inspiration increases damage and healing. New statuses persist within saved battles and appear in combat readouts. Job victory rank gates for learning arts are unchanged.

The generic job talent and shared specialization sections are removed. Every connected passive improves a specific art through its first ten ranks and continues granting the corresponding core stat indefinitely. Existing passive ranks transfer without changing their core-stat investment. Migration maps the three old art slots to the new job kit, preserving learned rank, auto-use and live cooldown; advanced art use counters begin anew. Retired talent expenditures are refunded at the exact original SP cost to the original equipped or inactive job. Job rank, gear, global training, and all world progress are preserved.

## v0.22 — Heirlooms
Every dungeon boss victory grants a separate roll from that terrain's set pool. Each set covers seven slots. Rolls prefer missing slots for the recipient and use a dedicated random stream. The Codex lists both bonuses and lets the player direct future pieces globally or rotate recipients per biome.

A character can mix sets, with bonuses at two and four pieces. Target conditions such as Mark can come from any party member. Spell modifiers such as longer Blind check the caster. Neither jobs nor gear swap automatically in response to a set drop.

Set items occupy a separate 500-piece vault shared by the company. The regular bag retains 200 slots. Auto-sale compares only unprotected spare copies of the same set, character and slot, subject to rarity filters. Set swaps between full containers are refused before moving anything. Existing saves create the vault on their first drop.

The Dawn stylesheet pairs Lora headings with DM Sans readouts. Original fonts and their SIL Open Font Licenses are included under dist/fonts.

## v0.23 — Skybound Dominion

The Dominion starts with three districts on a single island. Eight plots are open and a ninth can be purchased. Relocation is free and swaps preserve workers and levels. District bonuses reward local specialization. The plaza cycles among three decorations.

Production ticks every 15 seconds, including offline simulation. Every minute one resident may arrive for ten food if a home is available. No population is lost. Supplies restore a quarter of maximum HP to conscious heroes and a quarter of MP to all heroes with a two-minute cooldown. The Castle tab retains legacy facilities and training.

Mining scores orthogonally connected veins by squared size. A shaft ends after ten picks. Each completed shaft adds two percentage points of yield up to double base yield. All resources, buildings and unfinished boards are stored in each campaign.

## v0.24 — Guilds

Forestry, Stonecraft, Mining, Farming and Aethercraft each have 50 levels shared across a campaign's Dominion. Each level above one adds two percentage points to yield. The first five crew members per profession earn one XP per minute each, including offline, and make a specialty material every 80 combined crew XP. Passive materials continue at level 50. Active rounds award 50 to 80 XP and one to three materials on success. Prior mine shafts grant 50 XP each on migration.

The workshop trades raw and specialty resources for five permanent tool ranks per profession and five ranks of each expedition project. Tool upgrades increase yield by ten percentage points per rank. Trade projects require materials from two different professions and affect gold drops, defense, attack, maximum HP or critical chance. Critical chance remains subject to its existing cap.

## v0.25 — Royal Forge

This revision supersedes the earlier art gates. Each hero chooses arts in any order at job ranks 1, 12 and 32 (0, 66 and 186 battle victories). Prior purchases persist. Ranks 12 and 32 grant 3 and 5 SP. Other ranks through 60 grant one SP each, then one every fourth rank. The original linked stat and cooldown upgrades remain.

Every art adds two three-rank effects and a finisher. The effects resolve after casting and require job ranks 2, 14 and 42. A later node requires two ranks in the preceding node. A fully enhanced branch costs 13 additional SP. Each job also has an independent instinct that checks its battlefield conditions every fifth combat round while conscious. Its ranks unlock at 8, 22, 52 and 75 for 2, 3, 4 and 5 SP. Investments belong to each hero and persist across job changes.

Dominion → Forge refines wood, stone, iron and aether. Quick refining pays the base yield. The anvil gives three heat adjustments per strike and five strikes per batch. Exact strikes improve XP and yield. A batch persists between sessions. Smithing caps at 20 and unlocks rare, epic and legendary equipment at 2, 4 and 7. Gear matches the selected hero's level and enters the bag protected. Epic and legendary items require Starsteel. Set pieces still come from bosses.

Tempering increases an affix tier if its value will improve. Replacing an affix costs Aetherglass and retains its tier. The player can inspect the result before committing. These operations preserve other rolls and set membership.

## Radiance · v0.26

Job ranks 3, 8, 16, 32, 50 and 75 grant gold trim, aura, starfall, diadem, halo and a unique mantle. Rank comes from the equipped job or the hero’s stored job record. Each hero saves independent visual choices by job in appearance. Previewing future unlocks is temporary. The simulation emits cast event ranges and target IDs so one timeline handles each cast with smaller impacts for secondary targets. Cosmetic choices never affect combat calculations.

## Mastery · v0.27

Each job caps at 588 victories. Active and stored jobs contribute once per hero. Bonuses add within each stat before rounding. Older saves keep SP and investments when capped. The companion is a cosmetic choice shared across the hero’s jobs.

## Prismatic Dawn · v0.28

Training uses six battle victories per rank through 32. After that each successful dungeon, including farming, gives one point to each equipped job. Reaching rank 32 + n requires 2n + round(538 × (n/67)²) dungeon points. The final 672-point threshold and three restored worlds are both required. A job awaiting the world milestone banks its progress even when unequipped. Worlds count across the adventure. Prior ranks carry over once, including mastery.

All-job mastery automatically equips the Rainbow Crystal Knight appearance for that hero. The Customize switch restores the usual sprites without changing abilities. The theme setting is local to the browser and shared by the three save slots.

## Battle Dance · v0.29

The simulation still ticks once per second. The arena interpolates travel and poses on each animation frame. The renderer prepares reusable layers from the trimmed atlas frames, including separate feet, hands, weapons, jaws and wings. Attackers plant early, release at mid-round and recover before the next tick. Periodic damage and regeneration do not trigger fresh swings. Art previews share the combat poses. The renderer caches the lit battlefield, and gold trim follows the animated silhouette.

## Treasures of the Realms · v0.30

Rank 99 now needs only the training curve. The 672 successful dungeon clears after rank 32 approximate three worlds. Farm clears count. Existing jobs that finished training under the old world gate are promoted on load.

All drops take their set from the encounter terrain. Forging uses the current biome and normal tiers. Existing pieces retain their set, and unrecorded legacy origins use Dewfall. The old bag and set vault provide 700 shared spaces. The hero field is a default for automation. Any character can equip stored gear or exchange equipped pieces. Automatic upgrades preserve active set thresholds and never replace a worn T0 item.

Only naturally dropped items with affixes roll a 2% initial T0 chance, then 50% per additional affix until a miss. Six T0 rolls have probability 1/1600 given a Legendary drop. The first successful modifiers in the shuffled pool receive the bonus. T0 uses 2.4 times the stat formula before rounding, or 2 MP regeneration. Gear never scales with time or hero level. T0 modifiers are locked, while ordinary modifiers remain eligible for smithing. T0 gear uses reserved storage and requires confirmation to sell.


## Foundation · v0.35

The v0.34 runtime is preserved. The canonical design starting point is now `docs/GAME-DESIGN-BIBLE.md`; the current balance snapshot and development roadmap live in `docs/`. This historical chronology is retained for context and does not supersede the latest runtime.
