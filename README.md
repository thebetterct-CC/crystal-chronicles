# Crystal Chronicles — The Shattered Dawn

## v0.46 — Biome Jobs Playtest

Owner approved a combined milestone playtest on v0.45.1: Grave Knight (Bloodreaver, Dreadwarden, Soulreaper), Pyromancer (Wildfire, Hellforger, Phoenix), Moonstalker and Grovekeeper, three exclusive branches each. Retains founding jobs, audio, existing save slots and ordinary progression. Blood and Heat replace MP in their respective branches. The title's Try Biome Jobs option creates an unsaved party across 81 possible branch combinations. Combined safety/functional gate passed; numerical balance, campaign and physical-device gates remain open. No Emporium, training or unrelated private branches. See BIOME-JOBS-PLAYTEST-QA.md for evidence; Development HQ records verified deployment.


## v0.45.1 — Audio foundations (AUDIO-001)

Owner approved publication of the audio-only update from the current published v0.45 baseline. Crystal Sanctuary and Shardbound March loop according to the current screen; five menu/reward effects, separate music/effects volume and mute, local preference storage, gesture-based playback and hidden-page suspension. No engine, balance, existing saves or unpublished branch changes. Physical-device and listening QA remain open.

## v0.45 Refined Horizons — release authorization (DEC-037)

Owner authorized publication to the existing owner-only site. DEC-032–036 implement the desktop, mobile, Armory and title/visual updates. Gameplay balance, engine and save schema unchanged from v0.40; regenerate balance from this source. The following private candidate sections preserve their historical status. Remaining QA gates are not closed by release authorization; Development HQ records verified deployment.

## v0.45-dev Refined Horizons — private integration candidate (unpublished)

DEC-032–035 approved, DEC-036 integration on published v0.40 parent 4ca850da8a2c9cc6d6f5c32e37618060bb2f0ec8. Desktop shell/sidebar, mobile navigation and context, shared Armory, gold/crystal visual polish and animated 17-job title implemented. All gameplay tables and runtime hashes identical to v0.40. See [private QA record](docs/REFINED-HORIZONS-QA.md). Physical mobile, exhaustive visual/accessibility and existing founding job balance gates remain open; no publish authorization.


## v0.40 release authorization

The owner approved the combined Founding Jobs playtest for the existing owner-only site. The Development HQ Release History records deployment status and source revision. Earlier private candidate notes describe pre-release checks. Early farming and mobile validation remain open.

## v0.40 Founding Jobs • private integration playtest

DEC-029 combines 12 branches and 84 nodes with an unsaved trial picker. Early farming access regressed in the automated team sample. Review boss pacing, support AI, gear and mobile layout before publication. See [playtest results](PLAYTEST.md).
## v0.39-rc1 — Luminary private playtest candidate

DEC-027 implementation; 21 exclusive healer nodes, Radiance, Miracle, Barrier, Judgment, migration and functional tests. Balance and UI gates remain open; see [Luminary brief](docs/jobs/healer.md), [combat results](docs/LUMINARY-BALANCE-v0.39-rc1.json), [campaign](docs/LUMINARY-CAMPAIGN-v0.39-rc1.json). Not published.

## v0.38-rc1 — Wayfarer private playtest candidate

Three exclusive ranger specializations implemented on combined RC1; all functional regression suites passed. Deadeye boss target met, Pathfinder narrowly misses personal/ally targets, Windrunner pack overshoot/identity and native farm gates open. See [Wayfarer brief](docs/jobs/ranger.md), [combat results](docs/WAYFARER-BALANCE-v0.38-rc1.json), [campaign](docs/WAYFARER-CAMPAIGN-v0.38-rc1.json). Not published.

## v0.37-rc1 — Arcanist private playtest candidate

First balance iteration adjusts Astralist splash and Spellweaver empowerment; Chronomancer unchanged. Main synthetic targets met; marked-Quiver, farm throughput, late-world and responsive UI gates open. 780 seeded combat probes, 12 native campaign trials, extended save/offline checks and full regression passed. See [Arcanist brief](docs/jobs/mage.md), [combat results](docs/ARCANIST-BALANCE-v0.37-rc1.json) and [campaign results](docs/ARCANIST-CAMPAIGN-v0.37-rc1.json). Not published.

## v0.37-dev — Arcanist implementation candidate (unpublished)

DEC-017 approved; three exclusive mage branches, Resonance, migration, role-specific AI and skill UI implemented. Functional regression passes; initial comparative results require tuning, deeper campaign/gear/offline and mobile validation. See [Arcanist brief](docs/jobs/mage.md) and [benchmark](docs/ARCANIST-BALANCE-v0.37-dev.json). No publication.

## v0.36-rc1 — Vanguard playtest candidate (unpublished)

DEC-013 balance iteration. Commander meets boss party-damage target, Retaliator respects dedicated DPS guardrail (incompatible Foundation-relative target documented), Bastion improves conscious uptime but protection target remains open. Native campaign probe and expanded rank/gear/save/markup tests pass; real browser UI smoke remains blocked. See [job brief](docs/jobs/sword.md), [combat benchmark](docs/VANGUARD-BALANCE-v0.36-rc1.json), [campaign probe](docs/VANGUARD-CAMPAIGN-v0.36-rc1.json). No release.

## v0.36-dev — Vanguard preview (unpublished)

DEC-011 approved and implemented as a local candidate: Bastion, Commander and Retaliator, exclusive per-hero specialization with free reset, encounter Resolve, new AI and Foundation save migration. Full mechanical regression passed; balance targets and browser QA remain open. See [the job brief](docs/jobs/sword.md), [seeded comparison](docs/VANGUARD-BALANCE-v0.36-dev.json) and [regression record](docs/REGRESSION-v0.36-dev.txt). No publication or release history entry.

## v0.35 — Foundation (2026-12-29)

Formal development milestone. No gameplay or save-format changes from v0.34; the release updates the version label and establishes the project references below. All existing gameplay regression tests passed. The established private deployment and local saves are retained.

**Start here for future development:** [Game Design Bible](docs/GAME-DESIGN-BIBLE.md) · [Development Roadmap](docs/DEVELOPMENT-ROADMAP.md) · [Balance database guide](docs/BALANCE-README.md) · [Agent operating guide](AGENTS.md). The generated database is in `docs/BALANCE.json` and `docs/BALANCE.sqlite`; test and Dominion benchmark output are in `docs/`. See `VERSION` for current game version. Earlier design history is preserved in `DESIGN.md`.

## v0.34 — Crown and Craft

Dominion buildings now reach level 30. After level 10, their upgrade cards show a required tool and the specialty material consumed. Assign citizens to keep guilds progressing offline. Each five levels of a production building and every five ranks of its tool add one XP per worker per minute. All workers contribute. Every 80 crew XP produces one specialty material, including at profession level 99.

Each guild has harder rounds at levels 12, 35 and 65. Existing rounds retain their rules until finished. Tool and project recipes run through rank 15. Projects add another benefit at ranks 6, 10 and 15. Check the workshop for the effect and the next recipe.

Castle blessings reach rank 40. Smithing reaches 50 and reduces ingot costs at 25, 35 and 45. The Archive has 20 ranks per study. The Atelier can engrave each of its three runes ten times for all wearers. Existing gear and T0 rules stay unchanged. The next Belfry puzzle grows to 5 by 5 at level 10 and 6 by 6 at 20.

## v0.33 — The Grand Hunt

Each biome has four recurring bosses and three creatures. The Codex tracks each species once across all worlds. Hunt rewards and discovery bonuses are automatic. Existing saves combine older aliases and credit outstanding milestones on load.

## v0.32 — Kindred Spirits

The expedition report lists offline rewards, hero progression and Dominion changes by line. Open Customize and select a hero to expand Job crystals or Pets. Three pets are available immediately. Each of the thirteen biome crystals unlocks a shared cosmetic pet. Each hero keeps their pet through job changes.

## v0.31 — The Resonant City

Select a vacant Dominion plot or convert a duplicate building to add the Crystal Archive, Rune Atelier or Echo Belfry. The last ridge plot requires expansion. Open Dominion → Arcana to spend insight on research, bind runes to individual heroes and rotate crystal circuits for echoes. The floor map reveals illustrated chambers as the party explores.

## v0.30 — Treasures of the Realms

All heroes share equipment. Select a slot in Party to swap with a teammate, or use the T0 filter to see protected dungeon finds. Rank 99 comes from training alone.

## v0.29 — Battle Dance

Combat follows the display refresh cycle. Walking, strikes and casting use articulated parts for heroes and monsters. Replay an art in Customize to see the new motions.

## v0.28 — Prismatic Dawn

Choose Classic or a job theme in Settings. Master all 17 jobs on one hero to wear Rainbow Crystal Knight armor on any job. Toggle the appearance in Customize.

## v0.27 — Mastery

At rank 99 each job grants a permanent bonus to its hero and a floating companion crystal. Choose one or hide it under Customize. All bonuses remain active.

## v0.26 — Radiance (2026-12-28)

Select a hero and job under Customize to preview regalia and replay each art. Battle effect switches leave auto-casting unchanged. Existing job ranks count immediately.

## v0.25 — Royal Forge (2026-12-28)

This is the complete, buildless browser-game source for the milestone release. The game uses original artwork and JavaScript, with no external dependencies.

### Play locally (Windows, macOS or Linux)
1. Extract the entire ZIP to a folder.
2. Install Python 3 if it is not already installed.
3. Open a terminal or PowerShell in the extracted project folder.
4. Run `python -m http.server 8080 --directory dist` (use `python3` on macOS/Linux or `py` on Windows if needed).
5. Open http://localhost:8080/ in your browser. Leave the terminal open while playing. Press Ctrl+C to stop the local server.

The local browser origin has its own save slots, separate from the published game. Do not directly open individual HTML files; use the local web server. No package installation or build is needed.

### Protect your characters
Open your adventure in the published game, select Settings (gear icon), then Export save. Back up each occupied slot's JSON in a safe place. To resume on another browser or on a locally hosted copy, create an adventure in the target slot, open Settings, select Import save, choose the exported JSON and confirm replacement of that intended slot. Browser-local save data is not part of this source archive. Offline simulation remains capped at eight elapsed hours per catch-up. The game runs at fixed real-time 1× speed.

### Develop and test
- `dist/index.html`: layout and menus.
- `dist/style.css`: visual theme and responsive styles.
- `dist/game.js`: UI, rendering, real-time clock, and browser interactions.
- `dist/engine.js`: simulation, party AI, loot, skills, progression and save migrations.
- `dist/atlas.js`: world-map geometry and art helpers.
- `dist/saves.js`: three independent local save slots.
- `dist/art/`: original art assets.
- `DESIGN.md`: chronological design history and milestone features.
- `test.cjs`: regression tests. Install Node.js (v18 or newer) and run `node test.cjs` in the project folder.

The original private Site is https://emberveil-idle-jrpg.wanderingstarfish33.chatgpt.site. The hosting manifest identifies this existing Site; keep it unchanged when maintaining that deployment. For an independent new hosting target, use the contents of `dist/` on a static web server and configure that target separately. No credentials, personal save files or Git metadata are included.

To make further source backups, archive the project folder at each tested milestone and keep copies outside the hosting service.
