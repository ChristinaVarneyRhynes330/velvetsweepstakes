# Independent local release checklist

Scope: private adult, non-redeemable entertainment prototype, not a commercial sweepstakes service. No production or legal certification.

## Acceptance
- Install standalone dependencies from independent-web with `npm ci`; use the reviewed, committed standalone lockfile. See [consolidated baseline evidence](INDEPENDENT-BASELINE-2026-12-17.md) for the successful reproducibility, build, smoke and lint checks.
- Run npm run verify. This runs domain tests, builds the frontend, and checks the actual static build and local authenticated service with disposable synthetic accounts. It is not a full graphical browser or penetration test.
- Start the app, confirm login/logout and optional MFA, verify adult approval, player controls, wallet and support operations. Check the original art only after importing it locally. Check keyboard and reduced-motion behavior.
- Preserve the old application and main branch until a separate cutover is explicitly authorized.
- Keep the service bound to 127.0.0.1. Do not tunnel, share the port, or publicly deploy.

## Backup and recovery
Stop Aurum House and any old app processes first. Use npm run backup from independent-web. The maintenance lock prevents concurrent updated CLI/server instances, and snapshots are checked for SQLite integrity. The backup manifest records SHA-256 hashes. Session records are removed from the copied auth database so restoring a snapshot does not revive old login sessions. Credentials and authenticator secrets remain sensitive; keep copies on encrypted storage. Do not commit or upload any database, backup, or secret.

Restore is intentionally a manual, offline operation: stop every local instance, preserve the entire current .independent-data directory in a separate private location, verify the chosen backup hashes, then copy both database files as a matched pair into a clean local data directory. Do not overwrite an open database or mix snapshots. Re-run local validation and verify that account, wallet and support records are correct. A previous backup may restore older approvals and exclusions; do not resume play for real testers until protections are independently reconciled. No automated destructive restore is provided.

## Known boundaries
No real-value features. No public registration, production hosting, independent fairness certification, or automatic age verification. MFA secrets rely on local OS protection. Original artwork requires an explicit authorized import; external fonts may fall back to local fonts. Legacy Base44 accounts are not automatically migrated. The local verification previously succeeded according to the project owner; subsequent changes require a new verification run. GitHub Actions failures were observed without usable job logs; do not treat CI as passed until confirmed.


## Visual experience update
Independent floor includes image-led room cards, original local artwork when imported, deterministic decorative CSS fallbacks, search and category filters, responsive navigation, immersive room headers and a separate Sapphire Reef target-practice arcade. The arcade has no coin stake, returns or wallet integration. Existing slot/table game mathematics and server-side protection checks are unchanged. Only one slot title is playable; additional slots and a casino-style fish table are not implemented. The actual built app was rendered and browser-tested with synthetic accounts on 2026-12-17; see the 36/36 G0-02 results and documented roulette correction in the baseline evidence. Original owner-local artwork, physical-device/touch and operational acceptance are not verified; see G0-03.

## Optional repeatable graphical regression check

After a fresh independent build, from the repository root, use an existing separate Python environment with Playwright installed and its Chromium browser available:

```powershell
python scripts/browser-acceptance.py
```

If using a compatible existing Chromium binary instead of Playwright-managed Chromium, optionally set `AURUM_CHROMIUM_EXECUTABLE` to its full path. No Python/browser dependency is necessary to run the app itself. The harness starts its own loopback-only service on an ephemeral port, provisions only synthetic in-memory records, and writes screenshots plus JSON evidence to a temporary directory (or a directory specified with `--report-dir`). Do not point it at a live installation or commit/export private or generated data. A failed check exits nonzero. This is not a full physical-device, accessibility, security or fairness certification. Owner-local G0-03 acceptance remains open; do not downgrade that gate merely because the synthetic checks passed.
