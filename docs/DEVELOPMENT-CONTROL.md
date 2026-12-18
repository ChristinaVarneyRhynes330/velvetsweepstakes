# AURUM — Development control and anti-rework protocol

Effective 2026-12-17. Read before each development session, including resumed chats, automated work, and GitHub connector-only edits.

## Canonical branch and boundaries

- Repository: `ChristinaVarneyRhynes330/velvetsweepstakes`; primary development branch: `development/independent-foundation`.
- `main` is the untouched legacy reference. Do not push to, deploy from, or merge into main during independent development.
- `development/persona-studio-preview` and `development/aurum-sprint-04` are retained historical snapshots; their commits were fast-forwarded into the canonical branch. Do not continue active work there. No new branches per sprint without explicit owner approval and a documented reason.
- The independent runtime is `independent-web/` plus `independent/`; root Base44 scripts/dependencies and legacy source are retained reference material, not the current development target. Existing shared imports must be checked before editing.
- Keep all work local-only, adult, simulated non-redeemable entertainment. No paid new services, dependencies without justification, public deployment, payments, prize or redemption functionality, or production data handling.

## Start-of-session gate (mandatory)

1. Fetch origin, check branch, HEAD and working-tree status, preserve uncommitted work. Do not reset, force-push, stash or delete user changes without explicit authorization. If checkout/remote diverges, stop writes and reconcile.
2. Read this guide, [the canonical task register](DEVELOPMENT-REGISTER.json), the relevant documentation, and recent Git history. Inspect actual existing files, tests, dependencies, assets and prior commits for the requested capability. Do not use chat recaps as sole evidence.
3. Identify existing task IDs and compare requested scope with status, paths, evidence, prerequisites and next action. Search for overlapping implementations, routes, components, definitions, and art assets before adding new ones. If already implemented, verify or extend it; do not recreate it. If requested scope is not in the register, first record a new unique ID, evidence of the search, intended acceptance criteria, affected paths and dependencies.
4. Run the read-only preflight before starting each task. For a local checkout, after safely selecting the canonical branch:

```powershell
git fetch origin
git status --short --branch
git log -6 --oneline
node scripts/development-preflight.mjs --list
node scripts/development-preflight.mjs G0-01
```

Replace G0-01 with the intended task ID. The script rejects work on wrong, stale or dirty checkouts, completed/blocked tasks, missing known paths and unmet prerequisites. It compares the last fetched origin ref; it cannot guarantee freshness without fetch. Use `--review` for read-only review/verification of existing tasks; a review is not permission to change completed code. If using the GitHub connector without a checkout, perform equivalent checks directly against the current remote head, use a pinned reference to read sources, and use an expected-head/non-force write. Report if execution is unavailable; do not claim preflight or runtime tests passed when they did not.

5. Record the session entry (date, current head, task, exact files reviewed, evidence found, gaps, planned checks). A short entry in the register/task evidence or appended session notes in this guide is sufficient; no new planning document just to restart an existing task.

## Status and evidence rules

- **pending:** documented gap, no claim of completion; **in-progress:** scoped work begun; **implemented:** code exists, not necessarily accepted; **verified:** named acceptance checks executed with recorded result; **blocked:** cannot proceed until specified dependency/decision is resolved.
- `requires` means prerequisite implemented or verified; `requiresVerified` means verification required. Owner art-direction approval is a verification gate. Full host integration awaits G0 and persona preview verification.
- Previously implemented and verified tasks may not be re-entered as new implementation. To correct or improve a completed task, register a separate scoped follow-up or explicitly reopen it with the concrete defect/change, rationale, source evidence, and regression acceptance criteria. Reopening is not a blanket rewrite. Never downgrade historical evidence without a reason.
- Store evidence as dated commit SHA, path, exact command/test result or approved decision. Distinguish previous revision results from current revision. Do not use percentages or claims of completion unsupported by the register.
- Before editing, map change to existing source; preserve behavior and add only missing work. No duplicate setup, migrations, screens, validation or packages. Never destroy local databases, user assets, credentials or working functionality.
- Before committing, inspect the diff, run relevant existing tests and new regression checks, then update the same task record: status, actual paths, evidence, remaining gaps and next action. Commit source and register together when possible. Record pending verification and owner decisions explicitly. After commit confirm the new canonical head and main unchanged.
- The register is an index of known repository evidence, not a replacement for the product blueprint, source, or existing release checklists. When the owner supplies a newer governing blueprint, reconcile its requirement IDs into the same register; do not create a competing checklist.

## Existing authoritative evidence

- [README](../README.md): independent startup.
- [Independent migration history](INDEPENDENT-MIGRATION.md): phases 1–6 and handoff.
- [Baseline evidence](INDEPENDENT-BASELINE-2026-12-17.md): historical 39 tests, open build/lockfile gates.
- [Local release checklist](LOCAL-RELEASE.md): operational acceptance and backups.
- [Persona studio notes](PERSONA-STUDIO-PREVIEW.md): historical 43/43 tests, privacy constraints, open browser checks.
- Task register seeded from inspected repository sources/commits, not a new application acceptance run. The founder subsequently supplied the private master blueprint and earlier planning exports; see `sourceReconciliation` in the canonical register for the requirement-ID crosswalk, referenced asset inventory and preserved legacy proposal groups. The actual source files/boards stay private, outside the public repository.

## Session log

- 2026-12-17 — Verified branch ancestry: foundation f117407098caa4c20ccaea84d3a08cd06292b11a; persona 8d6a55d635758239b79f2dc8bb02d9229184138d; Sprint 04 4d62717fbd6e9a554be00fec80ba5c836054833a. Fast-forwarded foundation without force; legacy main e87b2f4e23fb7d32b4656d59e1474b390fdd08d7 unchanged; retained both snapshot branches. Reviewed AGENTS, README, migration, baseline, release, persona docs and package scripts. Seeded 18 task records. Read-only preflight exercised in disposable Git fixture: list, eligible task, review mode, duplicate-work rejection, prerequisite rejection, blocked-task rejection, wrong-branch rejection, dirty-tree rejection and divergent-local-head rejection. No application tests rerun and no visual approval claimed during consolidation. Next action: G0-01 verification.

- 2026-12-17 — G0-01: Canonical head checked at c059dca6f284d6ceae535a46e79cad81c14744cb; inspected AGENTS, development register/control, baseline, release, package and test files. Connector pinned source, verified blob hashes, then validated 43 tests, reproducible standalone lockfile via npm ci, Vite build, compiled smoke and quiet lint. Corrected only missing runtime-specific lint globals, two unused imports and one intentional-regex comment; all relevant checks passed. Committed lockfile, updated existing CI to npm ci, and recorded exact evidence in baseline notes. Historical CI failed without available logs; browser and owner-local acceptance remain open. Next task G0-02, not a repeat of completed work.

- 2026-12-17 — G0-02: Canonical head checked at 50b7ee13f31e0d98e0ce6f8a93093d51fc35d00e; reviewed register, release/baseline, independent host, rooms and UI, shared roulette source, storage/auth/HTTP boundaries. Real Chromium test: 34 pass/1 fail, 360px roulette overflow (568px document width). Corrected independent floor CSS only; 36/36 graphical checks, 43/43 regression tests, build/smoke/lint passed; zero attempted external calls/uncaught exceptions, only expected missing artwork/auth HTTP errors. Added optional repeatable synthetic browser harness rather than duplicate app logic; owner-local art, device, backup/restore and installation acceptance remain open as G0-03 (explicit integration prerequisite, not a new feature). CI run 50191415918 failed without accessible logs; no CI pass claimed. Next independent implementation task: S04-02.

## Prior-plan and asset reconciliation gate

Before new artwork, naming, feature or game work, consult the canonical register's `sourceReconciliation` index as well as existing code and current blueprint. Retrieve the owner-held private originals when needed, compare file hashes or source identifiers, and record concept / source available / production export / rights reviewed / integrated / approved distinctions. A recovered concept board is not a production-ready asset. Do not regenerate recovered boards or silently reinstate old candidate scope. Approve genuinely missing production artwork and first-scene brief before implementation. Historical workbook task IDs and master blueprint dotted IDs are different namespaces from this register; mappings express related work, not blanket completion. Keep private source documents, art, approval notes and commercial details out of this public repository.

- 2026-12-17 — PLAN-01: inspected six founder-supplied planning exports, private current master document through Section 12, prior project chat excerpts and canonical head 5268fbb9ebb5e6a7df01211d82783bcd218ab61c. Two tracker exports are identical; two images repeated in earlier/V2 workbooks and a third distinct concept board appears in V2. All 36 master blueprint requirement IDs mapped to existing or explicit remaining canonical tasks; earlier V2 candidate scope retained by source ID groups. Added missing integrated acceptance, private validation and conditional expansion gates; latest CI run 50194120408 failed with unavailable logs; G0-04 tracks diagnosis without negating local evidence. No new visual assets, feature code, source document rewrite or production approval. Next implementation remains S04-02; review recovered references and founder approval for S04-03.

- 2026-12-18 — S04-02: canonical head b7ad81c3d5c77199c31d73eed9c7ebf38493549a; main remained e87b2f4e23fb7d32b4656d59e1474b390fdd08d7 before edits. Read AGENTS, task register/control, pinned preview server and tests, existing local asset policy/importer, preview UI and local release docs. Actual CSP prohibited all images and fonts; exact optional local WebP/WOFF2 routes now supported without external sources or directory access. Private files remain Git-ignored. Found preflight rejected the whole register because GV-02–06 had empty paths; restored existing source/evidence references without reopening or changing any GV status. Remote equivalent preflight used current pinned head and existing paths, no user checkout accessed. Disposable source snapshot: 43/43 baseline, 4/4 target suite, 46/46 full domain tests, module syntax checks. S04-02 server boundary verified; not visual or owner-local approval, full graphical/browser run, or CI verification. Next S04-03 (reuse approved original source art; rights and derivative review) and existing GV gates; no recreation of assets or completed features.

- 2026-12-18 — S04-03 through S04-06: canonical parent c8197613a66f0dd4dcc305d4f49cda159b3f3ab6; verified existing task/register prerequisites for isolated private development, inspected preview entry, existing studio, styles, state/normalization, server, tests and private master requirements. Founder directed use of the existing art for the private experience; selected seven exact masters matched V02 SHA-256, converted to seven private WebP derivatives and verified actual local HTTP bytes. Retained source/provenance and package outside public Git; no commercial-license or release clearance claimed. Extended only existing preview routes/components: vessel arrival, gateway, atelier, reveal, Grand Salon, Oceanic Gallery, bypass and exit. Original form and normalization preserved; no host, game, account or wallet edits. 46/46 pre-change tests; 4/4 new DOM-event tests, 50/50 full independent Node tests; syntax checks; seven real derivative GETs exact, private manifest/unknown/API paths denied. No actual Chromium executable in this workspace; browser acceptance script compile passed, launch did not. S04-03 verified only for private art preparation/source gate; S04-04/05/06 implemented, S04-07 pending; owner-local art/licensing, final graphical approval, G0-03/G0-04, host integration and game work remain open. No new dependencies, branches, public deployment or artwork generation.
