# G1/G2 — Persona studio isolated preview

Feature candidate, not integrated into the standalone application or released publicly. Parent: f117407098caa4c20ccaea84d3a08cd06292b11a. No dependency or paid service added. Final visual art, type, names, motion and sound remain open.

## Experience and states
- Entry: five optional fields (fictional name, persona description, era, attire, caption). Live editorial preview uses normalized plain text. No portrait generation.
- Continue: valid empty or partial form goes to a creative salon placeholder; edit retains the private in-memory draft.
- Skip: clears even an invalid draft, goes to the creative salon without an identity. Create later remains available.
- Invalid continue: stays on form, announces error and focuses first invalid input; skip remains available.
- Reset: clears draft and preview, focuses name field. Exit or reload discards it. No account identifier, persistence, transmission, sharing or reward linkage.
- Future host integration after G0 gate: mount/unmount in a player-only creative view, destroy on logout/account change, preserve operator and game navigation. This preview establishes no account role enforcement.

## Local preview without installing npm dependencies
From feature checkout root, Node 22.13+:

```powershell
node independent/persona-preview-server.mjs
```

Open http://127.0.0.1:4318/. Ctrl+C stops it. Separate server is restricted to loopback, explicitly allowed preview resources and the optional local art/font routes below; cannot serve databases, other source or casino APIs. Do not expose the preview externally.

### Optional private artwork and font boundary (S04-02)

Use the existing master artwork and private source registry; no new generation is required. Only place reviewed, rights-cleared production derivatives in the repository-root directory `.aurum-private-art/persona/` (ignored by Git, outside the Vite public directory). Do not copy the entire master archive, include owner data, or commit the artwork/font files.

The preview server maps a fixed set of route slots to exact file names:

| Local name | Preview URL | Intended use |
|---|---|---|
| logo.webp | /persona-art/logo.webp | Approved identity lockup |
| arrival.webp | /persona-art/arrival.webp | Vessel/arrival scene |
| gateway.webp | /persona-art/gateway.webp | Arrival gateway |
| atelier.webp | /persona-art/atelier.webp | Persona atelier |
| salon.webp | /persona-art/salon.webp | Creative salon |
| ocean-gallery.webp | /persona-art/ocean-gallery.webp | Ocean gallery |
| editorial-gown.webp | /persona-art/editorial-gown.webp | Optional editorial reference |
| display.woff2 | /persona-art/display.woff2 | Approved display type |
| body.woff2 | /persona-art/body.woff2 | Approved body type |

These are reserved slots, not claims that the derivatives or chosen fonts have been approved or placed. WebP files must be at most 12 MiB; WOFF2 files at most 2 MiB. Missing, wrong-format, oversized, unlisted and redirected/symlinked files return 404 without exposing the filesystem. The code checks format headers, not full image/font validity or licensing. External origins, connections, form submissions and framing remain blocked; images and fonts may only load from the same loopback origin. No directory browsing, arbitrary URL mapping or external asset fetching.

The current provisional persona UI still runs without any art files; S04-02 establishes serving support only. Selecting, preparing and rendering actual art, optional font loading/fallback, visual and accessibility acceptance are separate existing S04-03–07 work. Do not bypass the owner-local release/integration gates.

## Verification
Node v24.24.0: 43/43 tests passed; 39 existing, 3 studio state cases, 1 preview server case. Server test covers allowlisted assets, blocked database/source/API paths, method, origin and CSP. Syntax checks passed on standalone entry, studio and server. Actual browser attempt failed because the Chromium and Playwright browser binaries were absent. Full app Vite build, compiled smoke, npm reproducibility and lint remain open from G0.

2026-12-18 — S04-02: pinned canonical parent b7ad81c3d5c77199c31d73eed9c7ebf38493549a; Node v24.24.0 on disposable source snapshot. Original baseline 43/43; modified preview server suite 4/4; all independent domain tests 46/46, including the existing game and auth tests. Syntax checks passed for both changed modules. Exercised exact route bytes, missing files, wrong formats, file size, URL traversal, foreign host/origin, method, no-store and CSP boundaries, and symlink/redirect rejection. Tests use a synthetic tiny image and a synthetic WOFF2 header (not a renderable font). Full visual/font/browser acceptance and current CI remain separate; no source artwork was published.

## Browser acceptance checklist (pending)
- [ ] Open locally; no console errors.
- [ ] Keyboard focus enters labeled input; all actions reachable and focus visible.
- [ ] Edit all five fields; preview updates; HTML-like text shows literally.
- [ ] Invalid text length/newline blocks continue, focuses invalid input; skip works.
- [ ] Empty/partial continue, edit, reset, skip, exit, reload follow state specification.
- [ ] Inspect 360, 768 and 1440 px; no horizontal overflow, touch controls readable.
- [ ] Screen-reader label/error/navigation checks; reduced motion.
- [ ] Network inspector confirms no draft requests, cookies or browser storage.
- [ ] Founder approves language and creative direction before final original art production.

No real-value activity, payment, prize, redemption or public deployment is included.

## Implemented private cinematic journey (2026-12-18)

The earlier low-fidelity experience description above is historical. The isolated entry now opens the vessel arrival scene, proceeds through the Crystal Gateway or directly to the existing Persona Atelier, and offers immediate skip to the Grand Salon. The original optional five-field validated form and live editorial remain. Valid nonempty continue opens the distinct editorial reveal; empty continue goes to the salon. Edit retains the in-memory draft, skip clears it (even invalid), clear resets, exit clears, return to arrival starts fresh. Grand Salon and Oceanic Gallery are connected non-wagering scenes. No account, sign-in simulation, game route, database, paid service, external request, publishing, audio or host integration was added. Any actual host navigation remains gated.

Seven original registered PNG masters were hash-verified, and the corresponding WebP runtime files were derived without changing the masters. The private ZIP contains the exact relative .aurum-private-art/persona/ paths, private provenance and install notes; obtain it from the owner's existing private image folder. Extract into the repository root after comparing any existing files. Git ignores the folder; do not commit the pack. All seven files total 1,746,928 bytes; arrival and identity alone total 291,366 bytes, below the initial-image budget. The artwork is for private preview only. Final commercial/public-use rights, chosen licensed fonts, owner-local acceptance and visual signoff are open. The studio uses system typography until a font is explicitly reviewed; the illustration is a labeled couture reference, never an invented persona portrait.

**S04 implementation evidence:** 46/46 pre-change Node tests; 50/50 after change including four new DOM-event contract tests. Actual loopback HTTP checks matched every WebP derivative byte-for-byte; private manifest, directories, unknown routes and unrelated API denied. Node syntax and Python compile checks passed. DOM-event tests do not establish browser layout, contrast, or assistive-technology acceptance.

**Next acceptance:** with the private pack installed and an available existing Playwright/Chromium environment, run the additional isolated graphical harness:

```powershell
python scripts/persona-preview-acceptance.py
```

Optional AURUM_CHROMIUM_EXECUTABLE points to an existing Chromium executable. The harness launches a temporary loopback preview and stores synthetic-only screenshots in ignored .aurum-private-art/qa/. Inspect all scenes at 360/768/1440 px, high contrast, reduced motion, keyboard and physical touch, screen reader and owner art approval; do not infer visual acceptance from DOM-event tests. Browser launch was attempted in the development workspace but neither system Chromium wrapper target nor Playwright browser binary was installed; S04-07 remains pending. No new runtime dependencies.
