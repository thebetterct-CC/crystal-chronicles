# Crystal Chronicles project operating guide

This repository is the authoritative current source for Crystal Chronicles — The Shattered Dawn. Before planning edits or advising on an existing mechanic:
1. Read VERSION and docs/GAME-DESIGN-BIBLE.md (implemented baseline + design guardrails).
2. Read docs/DEVELOPMENT-ROADMAP.md (priorities, decisions, approval and release workflow).
3. Consult docs/BALANCE-README.md and query docs/BALANCE.sqlite or read docs/BALANCE.json for relevant current values; inspect runtime code for actual effects.
4. Treat DESIGN.md as chronological history, not a guarantee that old values still apply.

For a design-only chat, make proposals clearly, do not quietly implement or publish them. For an implementation request, keep changes in scope, preserve existing saves and stable IDs, add targeted tests, run the full regression suite, regenerate balance data, update docs and release notes together. Keep site identity and existing access policy unchanged. Never commit credentials or user saves.

Next priority after v0.35 Foundation: individual job identity review, starting with Vanguard (job ID sword). Refer to the job-review template in the roadmap. Distinguish proposed balance from measured results and implemented values.
