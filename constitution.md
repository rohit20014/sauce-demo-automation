# Project Constitution

The non-negotiable principles for this automation project. Everything else
(`CLAUDE.md`, `AGENTS.md`, code review) defers to this document when there is a
conflict. Keep it short; change it deliberately.

## Article I — Security first

1. Secrets (credentials, passwords, TOTP seeds, API tokens) and PII **never**
   enter the repository, logs, screenshots committed to git, or test titles.
2. Secrets are supplied only via environment variables locally and via the CI
   secret store in automation.
3. Session artifacts (`storageState/`) and run artifacts (`artifacts/`) are
   treated as sensitive and stay gitignored.

## Article II — Determinism

1. Tests are deterministic. No reliance on arbitrary sleeps; use web-first
   assertions and explicit waits.
2. A failing test means a real defect or a real environment problem — not noise.
   Flakiness is a bug and is fixed, not retried into submission.
3. Tests are independent and can run in any order and in parallel.

## Article III — Configuration over code

1. Environment-specific values (URLs, credentials, roles) live in config/env,
   never hard-coded in tests or page objects.
2. Adding a role or an environment is a config change, not a code change.

## Article IV — Structure

1. UI interaction is encapsulated in page objects that extend the shared base;
   tests express intent, not selectors.
2. Shared behaviour is factored into `utilities/` or the base page — not copied.
3. Path aliases are used for imports across the top-level modules.

## Article V — Readability & review

1. Code is written to be read: clear names, small functions, comments that
   explain _why_.
2. Every change passes type-check, lint, and format before merge.
3. Pull requests are reviewed (humans decide; AI assists). AI never merges,
   approves, or closes PRs.

## Article VI — Reporting is a feature

1. Every automated run produces a machine-readable summary and a human-readable
   report.
2. The report is published to a durable, shareable location (S3 + CloudFront) so
   anyone can view the latest results.
