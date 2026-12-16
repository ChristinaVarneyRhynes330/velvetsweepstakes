# Aurum House — independent development foundation

Scope: private adult entertainment-only prototype, no purchases, deposits, transfers, redeemable prizes or prize currency. Do not deploy this branch to the existing Base44 app. Main is preserved.

## Run the independent foundation locally
Install Node 22.13+ (prefer a maintained LTS release). The new local storage code uses Node's built-in SQLite and requires no Base44 credentials, cloud project, or npm package installation.
```powershell
git fetch origin
git switch development/independent-foundation
node --version
npm run test:independent
npm run dev:independent
```
The latter initializes a synthetic local account and prints its nonredeemable balance and reconciliation status; it is not a web server. Data resides in ignored .independent-data/. Never commit actual user records or secrets.

## Transitional Base44 safeguards
- All gameplay mutations and bonus claims require an explicit operator-approved AdultTester record plus existing valid controls. An operator must independently verify the tester is 21+ before marking approval; no automated age verification is claimed.
- Direct entity writes to wallet/ledger/hand/control records denied, with server-only service role retained. The service role bypasses RLS; this is not database-level immutability.
- Self-exclusion cannot be shortened by a sequential request, malformed or absent controls deny play, and support no longer assigns fictional staff.
- Blackjack double restricted to initial two cards; dealer natural ends the hand; straight roulette bets require a number.
- Existing Base44 transactions are still separate operations. Do not claim these are atomic or deploy for public play. A pause may race an already-started request; the independent store serializes changes. New schema and code have not been applied to the live service.

## Migration acceptance gates
1. Verify local tests, including duplicate requests, rollback, account separation, and controls.
2. Port game rules into pure modules and independently validate correctness. Add exhaustive deterministic game tests. No certification is claimed.
3. Implement independent authentication, sessions, role authorization, operator adult-approval workflow, and request validation. Never trust caller-supplied player IDs, outcomes or ledger deltas. Preserve player support and controls.
4. Add transactional game-round operations with request fingerprints, persisted results and atomic blackjack state; implement a guarded API and connect existing React screens through a provider adapter. The current UI remains Base44-dependent until this step passes. Keep original visual design.
5. Export only authorized data with a backup and explicit mapping; reconcile counts and balances. Existing test data is not automatically migrated. Do not export authentication secrets; use a secure account migration or password reset process.
6. Select a production-grade transactional database and deployment architecture after testing. SQLite is only a zero-cost local foundation, not a production security or compliance certification. Add independent database roles, immutable external audit retention, backups, restore drills, monitoring, and concurrency tests.
7. Keep real-value functionality absent. A future legal/business-model decision requires independent counsel and approvals; this migration does not authorize it.

No paid services or deployments are required for this foundation. No live environment has been changed.
