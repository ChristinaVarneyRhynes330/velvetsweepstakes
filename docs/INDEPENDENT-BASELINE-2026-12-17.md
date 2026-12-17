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
