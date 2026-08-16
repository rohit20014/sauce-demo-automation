# SauceDemo UI Automation

End-to-end UI automation for [saucedemo.com](https://www.saucedemo.com/) built
with **Playwright + TypeScript**, using a config-driven page-object architecture.

Scaffolded with [`create-pw-automation`](https://github.com/rohit20014/create-pw-automation)
and adapted to SauceDemo (single-step username/password login, product/cart/checkout
page objects, and role-based session reuse).

**📊 Live report:** https://d35if8jz9dq0x1.cloudfront.net/ — the latest run's
custom HTML report, published automatically to AWS S3 + CloudFront by the
`Publish Report to S3 + CloudFront` workflow.

## Quick start

```bash
npm run setup            # install dependencies + the Chromium browser
npm test                 # run the whole suite (headless)
```

> `env/qa.env` is already committed with SauceDemo's **public** demo credentials
> (`standard_user` / `secret_sauce`), so the suite runs out of the box — no setup
> required. For a real app, keep `env/*.env` out of git and use CI secrets.

## What's covered

| Spec                         | Scenario                                            | Tag           |
| ---------------------------- | --------------------------------------------------- | ------------- |
| `tests/ui/login.spec.ts`     | Standard user logs in and lands on inventory        | `@smoke`      |
| `tests/ui/login.spec.ts`     | Locked-out user is blocked with an error message    | `@regression` |
| `tests/ui/cart.spec.ts`      | Add two products → cart badge count + cart contents | `@regression` |
| `tests/ui/cart.spec.ts`      | Full end-to-end checkout → order confirmation       | `@regression` |
| `tests/ui/inventory.spec.ts` | Sort products by price (low → high)                 | `@regression` |
| `tests/ui/inventory.spec.ts` | Sort product names (Z → A)                          | `@regression` |
| `tests/ui/logout.spec.ts`    | Log out and return to the login page                | `@regression` |

The `@smoke`/`@regression` login tests drive the real login UI; the cart, sort,
and logout tests reuse a session captured once by `globalSetup` (see below), so
they start already authenticated.

## Run commands

```bash
npm test                      # run every test (headless)
```

```bash
npm run test:smoke            # only @smoke tests
```

```bash
npm run test:regression       # only @regression tests
```

```bash
npm run test:headed           # run with a visible browser window
```

```bash
npm run test:headed -- --workers=1   # watch tests run one at a time
```

```bash
npm run test:qa               # run against the qa env (ENV=qa, the default)
```

```bash
npx playwright test tests/ui/cart.spec.ts   # run a single spec file
```

```bash
npx playwright test -g "checkout"           # run tests matching a title
```

```bash
npm run report                # open the last HTML report
```

### Quality gates

```bash
npm run type-check            # tsc --noEmit
```

```bash
npm run lint                  # eslint
```

```bash
npm run format                # prettier --write
```

```bash
npm run format:check          # prettier --check (used in CI)
```

### Reports

Every run produces:

- **`custom-report/index.html`** — a self-contained, styled HTML report (the one
  published to S3/CloudFront).
- **`summary.json`** — a machine-readable summary.
- **`playwright-report/`** — the full interactive Playwright report (`npm run report`).

## Project layout

```
config/     roles.json (STANDARD_USER) + role resolution
env/        qa.env (public SauceDemo creds) + example
fixture/    globalSetup (logs in + saves session), extended test, tags
pages/      basePage, loginPage, inventoryPage, cartPage, checkoutPage
reporters/  summaryReporter → summary.json + custom-report/index.html
tests/ui/   login, cart, inventory, logout specs
utilities/  env, session, otp, screenshots, errors
infra/      AWS: Lambda scheduler + CloudFormation (S3/CloudFront, Lambda/EventBridge)
.github/    CI, AWS deploy (S3/CloudFront), AI PR review workflows
```

See `AGENTS.md` for the architecture and `CLAUDE.md` / `constitution.md` for the
working principles.

## How it authenticates

- **Login mode** is `basic` (username/password) — configured in `config/roles.json`
  and `env/qa.env`. The scaffold also supports MFA/TOTP (`authMode: mfa`) for apps
  that need it.
- `fixture/globalSetup.ts` logs `STANDARD_USER` in once at the start of a run and
  saves the session to `storageState/`. Authenticated specs reuse it via
  `test.use({ storageState: authFile("STANDARD_USER") })`.

## CI

GitHub Actions workflows are included and documented in `doc/ci-setup.md`
(CI checks, AWS Lambda/EventBridge scheduling, S3/CloudFront report hosting, and
AI-assisted PR review). They activate once you add the corresponding repository
secrets/variables.
