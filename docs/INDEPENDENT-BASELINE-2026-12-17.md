# Independent baseline verification — 2026-12-17

Parent: `4919f543a8a8439af63d7edcc71761acc93d152a`. Private local simulation only.

## Evidence
- Retrieved the independent source/test files and the shared play-policy module at the pinned parent via GitHub. Node v24.24.0: existing `npm test` passed 36/36. Synthetic fixtures only.
- Static frontend import review (26 reached local source/config files): no unresolved literal imports or Base44 SDK imports found. Found legacy remote Google Fonts import and three Base44 image URLs in shared catalog. The existing floor already constructed local image paths from those URLs' presence.
- This patch gives the standalone entry its own theme without remote font imports, a local-only room catalog preserving existing metadata, and the original local asset paths. Static response CSP removes external font/style origins. Three new tests cover catalog parity and paths, local source references, and actual loopback CSP headers. Candidate `npm test`: 39/39. Shared legacy files, game rules, wallets, account data and existing auth/eligibility logic unchanged.
- System serif/sans fallbacks are intentional until approved local type assets are available. No artwork is downloaded automatically. Explicit legacy `import-art` remains a separate optional migration utility (rights must be verified).
- Direct Git checkout unavailable (TLS certificate failure); pinned files retrieved through connector instead. Offline install failed because npm packages were not cached. Latest prior CI run 50128644845 failed; its job logs were unavailable. Frontend build, compiled smoke test, runtime network trace, lint and reproducible independent lockfile remain unverified. No real owner backup was created in this environment.

## Release gate
Do not treat passing domain tests as a complete application verification. In the owner's existing checkout, preserve local changes, stop the service, run the offline backup command, then run a clean independent dependency install and `npm run verify`. Record exact output and review any generated lockfile. Confirm browser network requests remain same-origin and check font fallback and optional artwork handling. Do not proceed with integrated persona UI or public deployment until the baseline gate is closed.

No payments, redemption, purchases or prizes are authorized.

## Consolidated baseline acceptance — 2026-12-17

Pinned source: `c059dca6f284d6ceae535a46e79cad81c14744cb` (canonical `development/independent-foundation`), fetched through GitHub and checked against each Git blob SHA in an isolated scratch snapshot. Retrieved all tracked independent and shared source needed for the build, and root JS config for lint; no user databases, credentials, private artwork or legacy dependency installation. No change to runtime behavior.

- Node v24.24.0, npm 11.21.3. `npm test` from independent-web: **43/43 passed, 0 failed, 0 skipped**. Initial snapshot omitted the shared games catalog; it was retrieved from the same pinned revision, not patched, before the valid test run.
- Online standalone `npm install --no-audit --no-fund --fetch-retries=0 --fetch-timeout=8000` succeeded (97 packages). The first offline install reported ENOTCACHED before online fetch; subsequent `npm ci --offline --no-audit --no-fund` succeeded. Lockfile v3 has 129 non-root package records; reviewed resolved URLs/integrity and found no unexpected origins or missing integrity among resolved entries. SHA-256: `8dd3d7205a7eba7d36b287a70fff444ca9dbd7c321f6ce719908483366e75425`. No new runtime dependencies or package manifest changes. CI now installs via npm ci.
- `npm run verify` after the scoped changes: 43/43 tests, Vite 8.2.6 build (1,600 modules; JS 303.11 kB / CSS 87.42 kB), compiled loopback smoke checks for static assets, session login/logout, wallet and safety flags, all passed. The smoke uses synthetic credentials and in-memory DBs, not actual player records.
- Original root `npm run lint` had 101 errors: 98 runtime-global declaration false positives in .mjs, two unused imports and an intentional control-character rejection regex. Corrected lint configuration with narrowly scoped Node/browser globals, removed unused imports from smoke/test code, and documented the intentional regex exception on that single line (no change to validation). Existing root `npm run lint` (--quiet) passed after corrections with all tracked source/JS configs materialized; this is not a claim that non-error warnings are absent. Re-ran npm run verify successfully after the corrections. No application implementation was duplicated.
- GitHub Action run [50190281512](https://github.com/ChristinaVarneyRhynes330/velvetsweepstakes/actions/runs/50190281512) on the pinned parent failed; job had no steps/logs available (404). Local results are not a CI pass. Check later CI explicitly.

G0-01 verified for the local baseline with the scoped changes and committed lockfile. G0-02 remains pending: graphical app/browser checks, actual network trace, owner-local artwork and operational acceptance. Persona preview browser checks and art approval remain separate. Do not publicly deploy or integrate the Persona Studio until the stated gates are met. No tests against owner data were performed.
