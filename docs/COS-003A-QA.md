# COS-003A / COS-002C — Solar Ascension founding palettes (private v0.46-dev)

Parent: d495c4c35cb9a446c6225f9e66c64a4ff9a7da5f (private COS-002AB). Published v0.45 remains c0568f2ee032d6d2bb63c5dfb408ad6bc3169ad8. No publication, remote push or image generation.

## Implemented
- Vanguard, Arcanist, Wayfarer and Luminary Solar Ascension palettes use the existing hero atlas. Deterministic material-specific gold, ivory and warm accent recoloring, with facial/weapon masks; both idle and action frames, unchanged original pixels on disk, exact alpha and dark outline preservation. Luminary deliberately has a subtler change because the original is already gold/white.
- Reusable recolor/resolution module, one-time canvas recolor and stable frame cache before original articulated motion rig. Uses the selected hero/job palette only; unowned/unsupported/pending/missing visuals fall back. Existing mastery regalia overlays and Rainbow Crystal Knight override remain intact. No gameplay attributes, save schema, IDs, prices or other art changed.
- Responsive Emporium comparison canvases show original and Solar sprites, with readiness/load guards for review purchase/equip. Four palette entries ready at one World-Shard each; nine other entries (including Phoenix) remain pending and unavailable. Existing quote, purchase, ownership, equipment, import and migration paths unchanged.

## Verified
- test-solar-palettes.cjs: 8 source frame regions, deterministic output, exact alpha, dark/transparent pixel protection and sampled facial pixels; changed opaque pixel percentages 24/33/28/33/24/37/27/36. Rendered and visually reviewed 24 original/variant articulated walk/action/hit renders including gold trim; resolver fallback and Knight priority checked. Test requires pngjs and @napi-rs/canvas (QA environment).
- test-solar-transactions.cjs: actual four ready purchases and per-hero/job equip, duplicate/insufficient rejection, no auto-equip, free removal, incorrect target/trial rejection, preservation of all nine pending gates, stats unchanged and save export/import round trip.
- test-emporium.cjs: all three targeted groups passed with updated real and synthetic-ready fixtures; prior seven COS-001 groups and eight inherited Node suites passed, including 486 founding combat trials, 81 trial launches, Armory stress and deterministic progression parity.
- Managed desktop Chrome unsaved trial: live title, Customize → Emporium, original vs Solar canvas visibly rendered, no-shard purchase disabled, existing three saved adventures retained. No user save modified. Updated local browser harness remains unexecuted (Chromium executable unavailable). Full positive browser flow with a disposable saved slot, physical mobile, and cross-tab/storage/browser variants remain release gates; Node tests cover positive transactions without altering user slots.
- Candidate balance export: only four cosmetic_pilot asset_ready values and provenance changed; all prices and other gameplay values unchanged. Live published balance and release history remain v0.45.

Next: remaining Solar collection assets and visuals (nine pending), positive browser and mobile release QA, explicit release approval. COS-005 and COS-006 remain separate.
