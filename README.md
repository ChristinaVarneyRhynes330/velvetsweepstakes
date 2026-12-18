# Aurum House / Velvet Sweepstakes

Independent local development application for adults. All currency is simulated; no purchases, transfers, prizes, cash value or redemption. Do not deploy publicly.

## Development controls

Before resuming, read [Development control](docs/DEVELOPMENT-CONTROL.md) and the [task register](docs/DEVELOPMENT-REGISTER.json). They are the single continuation checkpoint for active independent development. Fetch and inspect the current canonical branch, then use `node scripts/development-preflight.mjs --list` and the task-specific preflight. The Persona Studio/Sprint 04 snapshot branches are retained for history only.

## Start the independent application
From the repository root, use the `development/independent-foundation` branch and Node.js 22 LTS (22.13+; use a release compatible with Vite).
```powershell
git switch development/independent-foundation
cd independent-web
npm install
npm run verify
npm run provision -- localtester player
npm run provision -- localoperator operator
npm start
```
Provision each account only once. Save the generated passwords privately. Open http://127.0.0.1:4317/. Use an operator account to record independently verified adult eligibility, then use a player account. This is the standalone package, not the legacy Base44 root package. Stop the service before host maintenance commands.

## Local operations
- `npm run import-art`: explicitly copy the original artwork into local assets, subject to usage rights.
- `npm run reset -- USERNAME`: host-only password recovery, revoking old sessions.
- `npm run mfa-enroll -- USERNAME` and `npm run mfa-confirm -- USERNAME`: configure optional authenticator MFA.
- `npm run backup`: offline snapshot of both databases with integrity checks and checksums. Backup contains sensitive data; never commit or share it.
- `npm run verify`: domain tests, independent browser build, built-service smoke checks.

Local records are in the ignored `.independent-data` directory. Keep that directory private and preserve it when updating the application. If the maintenance lock remains after an unexpected crash, verify all local app and maintenance processes are stopped before removing the lock. Do not delete databases.

The original Base44 implementation and its root dependencies remain as a legacy reference; no live environment or main branch has been replaced. See [migration notes](docs/INDEPENDENT-MIGRATION.md) and [local release checklist](docs/LOCAL-RELEASE.md).
