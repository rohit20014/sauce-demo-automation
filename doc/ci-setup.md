# CI setup

How to configure the GitHub Actions workflows shipped in `.github/workflows/`.

## Secrets & variables at a glance

Set these under **Settings → Secrets and variables → Actions**.

### Application / role credentials

SauceDemo uses public demo credentials that are committed in `env/qa.env`, so
**no application secrets are needed** for CI. (For a real app, provide these as
secrets instead and keep `env/*.env` out of git — see `.env.example`.)

### AWS (Secrets + Variables)

- Secret: `AWS_DEPLOY_ROLE_ARN` — IAM role assumed via OIDC.
- Secret: `GH_DISPATCH_TOKEN` — token with `actions: write` (used by the Lambda to dispatch runs).
- Variables: `AWS_REGION`, `REPORT_BUCKET`, `CLOUDFRONT_DISTRIBUTION_ID`, `LAMBDA_CODE_BUCKET` (only for the scheduler stack).

### AI PR review (Secret)

- Secret: `ANTHROPIC_API_KEY` — from https://console.anthropic.com/. Used by the
  public [`anthropics/claude-code-action`](https://github.com/anthropics/claude-code-action).

## Workflows

| File                              | Trigger                       | Purpose                                           |
| --------------------------------- | ----------------------------- | ------------------------------------------------- |
| `ci.yml`                          | push / PR to `main`           | type-check, lint, format, smoke                   |
| `aws-lambda-eventbridge.yml`      | push to infra / manual        | deploy scheduler Lambda + EventBridge rule        |
| `deploy-report-s3-cloudfront.yml` | schedule / manual             | run suite, publish custom report to S3+CloudFront |
| `ai-pr-review.yml`                | PR events / `@claude` mention | AI-assisted PR review                             |

## OIDC for AWS

Create an IAM role trusting GitHub's OIDC provider (`token.actions.githubusercontent.com`),
scoped to this repo, with permissions for CloudFormation, Lambda, EventBridge, IAM
(pass role), S3, and CloudFront invalidation. Put its ARN in `AWS_DEPLOY_ROLE_ARN`.
