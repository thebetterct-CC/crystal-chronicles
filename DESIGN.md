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
