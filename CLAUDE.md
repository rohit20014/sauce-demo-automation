# CLAUDE.md

Golden rules for AI assistants (and humans) working in this repository. Read
`constitution.md` for the non-negotiable principles and `AGENTS.md` for the
architecture. Where they conflict, `constitution.md` wins.

## What this project is

A config-driven **Playwright + TypeScript** UI-automation suite. It logs in as
one or more **roles** (username/password or MFA/TOTP), runs tests, and reports
results (Slack, HTML report published to S3/CloudFront). CI runs on GitHub
Actions; a Lambda on an EventBridge schedule triggers scheduled runs.

## Golden rules

1. **Never commit secrets.** Credentials, passwords, TOTP seeds, tokens, and PII
   come from env only. `storageState/` and `artifacts/` are gitignored — keep it
   that way.
2. **Selectors live in page objects**, never inline in tests. Every page object
   extends `BasePage`.
3. **Config over hard-coding.** URLs, roles, and credentials come from
   `config/roles.json` + `env/*.env`. Do not hard-code environment values.
4. **Deterministic waits only.** Use web-first assertions and `waitFor`; never
   `page.waitForTimeout()` to "fix" flakiness.
5. **Use the path aliases** (`@pages`, `@utilities`, `@config`, `@fixture`,
   `@reporters`) — not deep relative paths.
6. **Keep the example green.** `tests/example.spec.ts` must pass with no config.

## Before you claim something works

Run the free checks — they're fast and safe:

```bash
npm run type-check
npm run lint
npm run format:check
npx playwright test --list
```

**Do NOT run a full suite** to verify a change unless explicitly asked: real runs
perform real logins against real users and are slow/rate-limited.

## Where things live

| Concern                  | Location                                        |
| ------------------------ | ----------------------------------------------- |
| Login (basic + MFA)      | `pages/loginPage.ts`, `utilities/otpService.ts` |
| Session persistence      | `fixture/login.ts`, `utilities/session.ts`      |
| Roles & credentials      | `config/roles.json`, `utilities/env.ts`         |
| Custom summary reporter  | `reporters/summaryReporter.ts`                  |
| Slack reporting          | `.github/scripts/postSlackResults.ts`           |
| AWS infra (Lambda/S3/CF) | `infra/`                                        |
| CI / workflows           | `.github/workflows/`                            |

## Adding a new role

1. Add an entry to `config/roles.json` (`key`, `name`, `authMode`).
2. Add its `<KEY>_USERNAME` / `<KEY>_PASSWORD` (+ `<KEY>_TOTP_SEED` for MFA) to
   your env file and to CI secrets.
3. Reference it in a test with `test.use({ storageState: authFile("<KEY>") })`.

## Adding a new page/test

- Page object → `pages/`, extend `BasePage`, expose intent-named methods.
- Test → `tests/…`, tag it (`@smoke` / `@regression`) using `fixture/testTags.ts`.
