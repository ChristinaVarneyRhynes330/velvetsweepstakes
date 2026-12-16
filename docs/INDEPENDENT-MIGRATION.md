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

## Phase 2: transactional game domain
The independent store now exposes trusted local methods for the three existing simulated games. No HTTP or browser access is implemented. The rules live in game-rules.mjs; production randomness uses Node crypto.randomInt. The optional draw argument exists only for deterministic local tests.

- A game command commits its validated stake, any return, stored result and hand state together or rolls back completely.
- Request IDs are scoped per account, bound to canonical command parameters, and replay historical receipts without generating a second outcome. Use currentBalance after a replay.
- Blackjack has persisted private state, one active hand per player, ownership checks and versioned moves. Only the public hand view may leave the trusted domain. A pause or exclusion blocks further actions; an unfinished simulated hand remains saved until play is permitted again. A no-pressure cancellation policy is still to be designed.
- This migration keeps existing game parameters, including the first-nonwild slot convention and whole-coin natural-blackjack rounding. These are explicit review items, not certified payout claims. No new reward mechanics or monetization were added.
- The independent ledger uses the existing simulation entry kind for separate stake and return rows; immutable command receipts retain game-specific details. The legacy synthetic fixture is internal-only. The eventual authenticated API must not expose fixture deltas, raw database access, injected randomness or approval setters to ordinary users.
- Run npm run test:independent for the accounting, rules and persisted-command suites. No runtime test result is asserted merely by committing the tests.
- Remaining: independent authentication/role/session layer, browser API adapter, support and controls UI integration, migration of any authorized data, independent operational testing and removal of Base44 dependencies.

## Phase 3: local authentication and HTTP boundary
This is a loopback-only, private developer API, not public hosting or a finished authentication service. Host-only account provisioning generates a random password; there is no public signup. Passwords are salted and hashed with scrypt; random session tokens are stored only as hashes. Browser cookies are HttpOnly and SameSite=Strict, and state changes require the exact loopback origin. HTTP is used only for local development; production requires HTTPS, MFA, recovery, stronger abuse controls, operational hardening and independent security review.

```powershell
npm run provision:independent -- localtester player
npm run provision:independent -- localoperator operator
npm run serve:independent
```

Use newly generated local credentials, never actual Base44 passwords. Do not share the generated passwords. Do not expose the port, tunnel it, or deploy this server. The local operator may record adult approval only after independent age verification. There is no self-approval endpoint and ordinary players cannot choose roles. Existing Base44 accounts are not imported. The API derives identity from sessions and rejects caller-supplied player identifiers. The existing React frontend has not been connected yet. Run npm run test:independent for the new auth and HTTP suites in addition to previous tests. No test execution is asserted merely by adding them.

## Phase 4: independent browser vertical slice
The alternate Vite build reuses the original branded game components, theme, symbol art and card UI. It does not use Base44 plugins, auth SDK, server functions or the original TanStack route tree. The same-origin local HTTP service serves the built static UI. The independent lobby uses local glyphs rather than remote Base44-hosted game artwork; original artwork migration and the full legacy route layout remain pending. The interface supports local login, wallet history, three simulated rooms, pause/exclusion, operator adult approval and interrupted command recovery. No bonus mechanics or real-value functions were added.

From the repository root with Node 22.13+ (and a Node version supported by the installed Vite):
```powershell
npm ci
npm run test:independent
npm run provision:independent -- localtester player
npm run provision:independent -- localoperator operator
npm run start:independent
```
Open http://127.0.0.1:4317/ (not localhost). Provision each account only once. Sign in as the operator, record approval after independently verifying adult eligibility, sign out, and sign in as the player. Do not expose this server externally. The old Base44 scripts remain available, but are not used by the alternate build. Build and browser smoke tests must be executed locally; no execution is claimed by committing the code. Pending: full support and admin workflows, MFA/recovery, asset localization, original route parity, dependency pruning, integration testing and production review.

## Phase 5: independent package and account operations
Use the standalone package below rather than installing the legacy root dependency tree. The standalone package contains no Base44, Cloudflare Worker, Stripe or TanStack dependencies. The root package and original source remain as a compatibility reference, not an independent runtime requirement.

```powershell
cd independent-web
npm install
npm test
npm run provision -- localtester player
npm run provision -- localoperator operator
npm start
```
Only provision accounts that do not already exist. Existing local SQLite records are preserved. Open http://127.0.0.1:4317/. Local host-only password recovery: npm run reset -- USERNAME; this generates a new password and revokes sessions. Do not share credentials or expose the service. The initial standalone dependency lock must be generated by npm install on a machine with registry access; commit it after validating the resolved dependencies.

New independent operations: player support/feedback case creation and reply history; operator support queue and local summary; approval audit records; wallet activity export and historical return arithmetic; persistent reminder/opt-out settings; host-only password reset; read-only receipt recovery. No real-value features or marketing automation are implemented. The local role gate is not automated age verification. The support history is not a production compliance record. Session reminders operate while the game view is open and reset on leaving the view. Existing artwork is not localized; default local glyphs remain. The prior Base44 app, public launch, production MFA, recovery for public users and runtime verification are separate acceptance boundaries. Tests are authored, not executed by committing them.


Validation: run `npm run verify` from `independent-web` to run the Node test suites and build the standalone UI. The repository includes a read-only GitHub Actions verification workflow for the development branch (standard public repository runner, no deployment or secrets). Check its actual run result before treating the application as validated. The standalone lockfile is still outstanding.


## Phase 6: authenticator enrollment and original art
Optional local TOTP is implemented for both roles. Enrolling revokes existing sessions and blocks password-only login until the host confirms the authenticator. Codes are single-use within a time step. Re-enrollment is host-only and revokes sessions; password resets do not remove the factor. Existing accounts remain password-only until enrolled. Enroll operator accounts before private playtesting. This is not a production MFA service: secrets are stored in the local SQLite file and the host/OS permissions are the trust boundary. Do not publish the service or share its database.

From independent-web:
```powershell
npm run mfa-enroll -- localoperator
npm run mfa-confirm -- localoperator
npm run import-art
npm run verify
```
Add the displayed secret manually to an authenticator app (SHA1, 6 digits, 30 seconds), then confirm. Wait for a fresh code before logging in. Do not post secrets or codes in chat. The art import explicitly downloads the three original fixed Base44 CDN images into local public/assets; no remote images are loaded by the independent UI, and the original glyphs are the fallback if files are missing. Verify ownership/usage rights before redistributing artwork. This is an importer, not a claim that images have already been downloaded.

CI evidence: the first run for e81ac79 reported failure, with no recorded job steps and no accessible job log. A full test/build pass is not established. Run verify locally and retain the output. No deployment, real-value features or additional paid services.


## Local release handoff
The owner reported successful local verification for the prior revision. The latest revision adds an offline maintenance lock, private backups (sessions stripped from copies), a smoke check for the compiled application, and a consolidated startup guide. Run npm run verify again on this revision. The README and docs/LOCAL-RELEASE.md are now the primary local startup and acceptance instructions. Legacy root code is retained for comparison only. No public deployment, real-value functionality, or destructive data migration is authorized.
