# Crystal Chronicles v0.40 • Founding Jobs

## v0.50 Combat & Progression — owner-authorized release candidate (2026-12-31)

Promote verified INT-001 Rest checkpoint ecfe531d376cd4004b3534440d9077e4eab49b85 (tree 3c15f723631ee668220acabbbe8d102db7544800) on the existing published v0.46 source e1e0dab80dd6e534cad9d80d5775241821650884. The cumulative Rest patch applied to the exact live baseline and reconstructed that tree. Only release labels, generated balance version metadata and documentation changed; 48 gameplay tables, 2,260 rows and runtime hashes identical to the private candidate. Scope CBT-003A–G, TAL-001–004, INT-001 and Rest. Owner explicitly approved live promotion after positive mobile/playtest feedback; remaining detailed G visual/physical lifecycle and early pacing QA are follow-up items, not claimed passed. COS/Ascension and CBT-004 excluded. Preserve same origin, access policy and save slots; export/import supported for separate private-site saves. Publication status is authoritative in verified deployment and HQ Release History. Next milestone design-only workshop follows release.


## v0.45 Refined Horizons — release authorization (DEC-037)

Owner authorized publication to the existing owner-only site. DEC-032–036 implement the desktop, mobile, Armory and title/visual updates. Gameplay balance, engine and save schema unchanged from v0.40; regenerate balance from this source. The following private candidate sections preserve their historical status. Remaining QA gates are not closed by release authorization; Development HQ records verified deployment.

## v0.45-dev Refined Horizons — private integration candidate (unpublished)

DEC-032–035 approved, DEC-036 integration on published v0.40 parent 4ca850da8a2c9cc6d6f5c32e37618060bb2f0ec8. Desktop shell/sidebar, mobile navigation and context, shared Armory, gold/crystal visual polish and animated 17-job title implemented. All gameplay tables and runtime hashes identical to v0.40. See [private QA record](docs/REFINED-HORIZONS-QA.md). Physical mobile, exhaustive visual/accessibility and existing founding job balance gates remain open; no publish authorization.


## v0.40 release authorization

The owner approved the combined Founding Jobs playtest for the existing owner-only site. The Development HQ Release History records deployment status and source revision. Earlier private candidate notes describe pre-release checks. Early farming and mobile validation remain open.
Extract the whole archive. Open dist/index.html in a desktop browser. If local file storage is restricted, serve dist with python -m http.server 8000 --directory dist and open http://localhost:8000 in the same browser. Browser storage depends on the origin. Export a backup before migrating a save. Use a spare slot for imports.

Choose Try Founding Jobs, then select one specialization per job. The trial uses a simulated mid-campaign party with job ranks raised to 99, fully upgraded branches, all arts and instincts. Hero levels and equipment are from the simulated campaign. Settings → End trial returns to the picker via the title screen. Trials never save. New Adventure uses ordinary progression. A normal save with legacy paths receives validated refunds once for each job.

## Combined playtest results
DEC-029. Private build based on 2f7f4c6. Combat coefficients remain at the four candidate values. The trial uses the same engine. All five inherited game/job suites passed. The uninvested dungeon 4 stall holds. Migration of a generated v0.35 save refunded 39 points on each of four fully invested heroes once. All 81 trial selections ran for 60 ticks. Desktop Chrome title, picker, trial and exit checked. Mobile layout and long-term pacing remain unverified.

The 486 synthetic tests cover every combination with one hero per founding job, two enemy groups and three seeds. Each ran 60 rounds with a midfight reload comparison. Across all four-enemy tests, Seraph parties averaged 0.15 stuns, Aegis 5.74 and Inquisitor 16.10. Aegis teams lost the least HP. Stunned targets can take less damage, so total damage alone can mislead.

Nine teams cover every pair of branches between different jobs. In three 90-minute new-game runs per team, 11 of 27 entered first-biome farming, versus 3 of 3 for the Foundation reference team. The 11 averaged 898 kills/hour during farming against 1,072 for Foundation. The other 16 never started farming. Automated investment and different opening arts limit attribution. Retaliator, Spellweaver, Pathfinder and Seraph reached farming on all three seeds. Test this combination against the Bastion, Astralist, Deadeye and Seraph party, which missed farming on all three. Investigate first-biome boss timing and spending order before changing coefficients or publishing.

## Reproduction
Run node test-founding.cjs for the synthetic matrix. For test-founding-save.cjs and balance-founding.cjs pass an absolute path to the v0.35 dist/engine.js from commit 5a7e4529ffe8e9c398c7cd508573a66e75aaffa8 as the first argument. The campaign script prints JSON. Set REGENERATE_TRIAL=1 only to rebuild the synthetic trial fixture. Raw combined results are in docs/FOUNDING-COMBAT.json and docs/FOUNDING-CAMPAIGN.json. Historical notes below the v0.40 sections describe earlier versions.

## Private CBT-003G continuation
This candidate is not published or release-approved. See docs/CBT-003G-QA.md for the integrated evidence, browser/device blockers and remaining acceptance-only checklist.
