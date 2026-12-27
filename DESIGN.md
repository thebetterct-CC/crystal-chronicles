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
