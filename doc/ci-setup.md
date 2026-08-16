# CI setup

How to configure the GitHub Actions workflows shipped in `.github/workflows/`.

## Secrets & variables at a glance

Set these under **Settings → Secrets and variables → Actions**.

### Application / role credentials (Secrets)

Mirror the keys in `.env.example`, one per role:

- `LOGIN_URL`, `AFTER_LOGIN_URL`, `AFTER_LOGOUT_URL`, `AUTH_MODE`, `OTP_ENDPOINT` (optional)
- `STANDARD_USER_USERNAME`, `STANDARD_USER_PASSWORD`
- `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_TOTP_SEED`

### Slack (Secrets) — pick one style

- Incoming webhook: `SLACK_WEBHOOK_URL`
- Bot token: `SLACK_AUTH_TOKEN` + `SLACK_CHANNEL_ID`

### AWS (Secrets + Variables)

- Secret: `AWS_DEPLOY_ROLE_ARN` — IAM role assumed via OIDC.
- Secret: `GH_DISPATCH_TOKEN` — token with `actions: write` (used by the Lambda to dispatch runs).
- Variables: `AWS_REGION`, `LAMBDA_CODE_BUCKET`, `REPORT_BUCKET`, `CLOUDFRONT_DISTRIBUTION_ID`, `TARGET_ENV` (optional).

### AI PR review (Secret)

- Secret: `ANTHROPIC_API_KEY` — from https://console.anthropic.com/. Used by the
  public [`anthropics/claude-code-action`](https://github.com/anthropics/claude-code-action).

## Workflows

| File                              | Trigger                       | Purpose                                    |
| --------------------------------- | ----------------------------- | ------------------------------------------ |
| `ci.yml`                          | push / PR to `main`           | type-check, lint, format, smoke            |
| `slack-report.yml`                | schedule / manual             | run suite, post results to Slack           |
| `slack-pr-notify.yml`             | PR opened / review requested  | notify Slack                               |
| `aws-lambda-eventbridge.yml`      | push to infra / manual        | deploy scheduler Lambda + EventBridge rule |
| `deploy-report-s3-cloudfront.yml` | after Slack Report / manual   | publish HTML report to S3 + CloudFront     |
| `ai-pr-review.yml`                | PR events / `@claude` mention | AI-assisted PR review                      |

## OIDC for AWS

Create an IAM role trusting GitHub's OIDC provider (`token.actions.githubusercontent.com`),
scoped to this repo, with permissions for CloudFormation, Lambda, EventBridge, IAM
(pass role), S3, and CloudFront invalidation. Put its ARN in `AWS_DEPLOY_ROLE_ARN`.
