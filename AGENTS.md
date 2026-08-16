# AGENTS.md

Architecture, conventions, and the "how it fits together" for this Playwright +
TypeScript UI-automation project. Pair this with `CLAUDE.md` (rules) and
`constitution.md` (principles).

---

## 1. Directory layout

```
.
├── config/            # roles.json + types + role resolution (no secrets here)
├── env/               # per-environment .env files (qa.env, prod.env) — gitignored
├── fixture/           # globalSetup, login helper, extended test, tags
├── pages/             # page objects (BasePage + LoginPage + HomePage + yours)
├── reporters/         # custom Playwright reporters (summaryReporter)
├── tests/             # specs (tests/ui/… by area)
├── utilities/         # env, session, otp, screenshots, errors
├── infra/             # AWS: lambda/ (scheduler) + cloudformation/ (S3+CF, Lambda+EB)
├── .github/
│   └── workflows/     # ci, aws-lambda-eventbridge, deploy-report-s3-cloudfront, ai-pr-review
├── playwright.config.ts
├── tsconfig.json      # path aliases live here
└── CLAUDE.md / AGENTS.md / constitution.md
```

## 2. The config model

- **Roles** are declared in `config/roles.json` — metadata only (`key`, `name`,
  `authMode`, `description`). **Secrets never go here.**
- **Secrets** are read from env by prefix in `utilities/env.ts`:
  `<KEY>_USERNAME`, `<KEY>_PASSWORD`, and (for MFA) `<KEY>_TOTP_SEED`.
- **Environments** are selected by `ENV` (default `qa`). `playwright.config.ts`
  loads `env/<ENV>.env` then `.env`.
- `config/roles.ts` exposes `allRoles()`, `getRole()`, `resolveRole()`, and
  `activeRoleKeys()` (filter a run with the `ROLES` env var).

## 3. Authentication flow

`LoginPage.login(role)` branches on `role.authMode`:

- **basic** — fill username → advance → fill password → submit.
- **mfa** — as above, then a TOTP step. `utilities/otpService.ts` produces the
  code **locally** from the role's seed via `otplib`, or **remotely** by POSTing
  the seed to `OTP_ENDPOINT` when that is set.

`fixture/login.ts#loginRoleAndSaveSession` launches a **clean, un-instrumented**
browser (`playwright-core`, not `@playwright/test`) so the login context is
genuinely unauthenticated, logs in, waits for the app's landing host, and saves:

- `storageState/<env>-<KEY>.json` — the session, reused via `test.use({ storageState })`.
- `storageState/<env>-<KEY>.url` — the actual landing URL (apps redirect per user).

`fixture/globalSetup.ts` authenticates every active role once at the start of a
run. It **skips** entirely when `LOGIN_URL` is unset, so the no-auth example test
runs without configuration.

## 4. Conventions

- **Page objects** extend `BasePage` and use its wait-then-act helpers
  (`click`, `fill`, `waitForVisible`, `clickIfPresent`). Selectors are declared
  in the constructor.
- **Path aliases**: `@pages/*`, `@utilities/*`, `@config/*`, `@fixture/*`,
  `@reporters/*` (see `tsconfig.json`). Playwright and `tsx` both honour them.
- **Tags** come from `fixture/testTags.ts`; filter with `--grep @smoke`.
- **Assertions** are web-first (`await expect(locator).toBeVisible()`), never
  manual sleeps.

## 5. Reporting & CI

- `reporters/summaryReporter.ts` writes `summary.json` (counts + per-test rows)
  and a self-contained `custom-report/index.html` styled HTML report.
- `deploy-report-s3-cloudfront.yml` runs the suite, assembles the custom report
  (with the full Playwright report under `/playwright/`), and publishes it to S3
  behind CloudFront.
- `aws-lambda-eventbridge.yml` deploys `infra/lambda/index.mjs` + an EventBridge
  cron rule that dispatches `deploy-report-s3-cloudfront.yml` on a schedule.
- `ai-pr-review.yml` runs AI-assisted PR review (`ai-pr-review.prompt.md`) via
  the public `anthropics/claude-code-action`.

## 6. Local commands

```bash
npm run setup            # install deps + browsers
npm test                 # run everything
npm run test:smoke       # @smoke only
npm run test:qa          # ENV=qa
npm run test:headed      # watch the browser
npm run report           # open the last Playwright HTML report
```

## 7. Extending to a real app (checklist)

1. Fill `env/qa.env` (copy from `env/qa.env.example`): URLs + role credentials.
2. Adjust the selectors in `pages/loginPage.ts` to match your login screens.
3. Set `AUTH_MODE` (and per-role `authMode` in `roles.json`) to `basic` or `mfa`.
4. Replace `pages/homePage.ts` + `tests/ui/login.spec.ts` with your real pages.
5. Add CI secrets/variables (see each workflow's header comment).
