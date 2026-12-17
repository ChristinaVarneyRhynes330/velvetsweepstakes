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

Open http://127.0.0.1:4318/. Ctrl+C stops it. Separate server is restricted to loopback and six explicitly allowed preview resources; cannot serve databases, other source or casino APIs. Do not expose the preview externally.

## Verification
Node v24.24.0: 43/43 tests passed; 39 existing, 3 studio state cases, 1 preview server case. Server test covers allowlisted assets, blocked database/source/API paths, method, origin and CSP. Syntax checks passed on standalone entry, studio and server. Actual browser attempt failed because the Chromium and Playwright browser binaries were absent. Full app Vite build, compiled smoke, npm reproducibility and lint remain open from G0.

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
