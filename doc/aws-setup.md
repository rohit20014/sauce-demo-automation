# AWS setup

The project ships two CloudFormation templates in `infra/cloudformation/`.

## 1. Report hosting — S3 + CloudFront

`s3-cloudfront.yaml` creates a **private** S3 bucket and a CloudFront
distribution with Origin Access Control (the bucket is never public).

Deploy once per environment:

```bash
aws cloudformation deploy \
  --stack-name pw-report-hosting \
  --template-file infra/cloudformation/s3-cloudfront.yaml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides BucketName=my-org-pw-reports
```

Grab the outputs:

```bash
aws cloudformation describe-stacks --stack-name pw-report-hosting \
  --query "Stacks[0].Outputs" --output table
```

Put `BucketName` into the `REPORT_BUCKET` variable and `DistributionId` into
`CLOUDFRONT_DISTRIBUTION_ID`. The `deploy-report-s3-cloudfront.yml` workflow then
runs the suite, assembles the custom report (`custom-report/` at the root, the
full Playwright report under `/playwright/`), syncs it to S3, and invalidates the
CloudFront cache after each run.

> **Using your own bucket?** You don't have to deploy this template. Create (or
> reuse) your personal S3 bucket, set up a CloudFront distribution in front of it,
> then just set the `REPORT_BUCKET` and `CLOUDFRONT_DISTRIBUTION_ID` repository
> variables (and the `AWS_DEPLOY_ROLE_ARN` secret) — the workflow does the rest.

## 2. Scheduler — Lambda + EventBridge

`lambda-eventbridge.yaml` creates a small Node.js 20 Lambda
(`infra/lambda/index.mjs`) and an EventBridge cron rule. On schedule, the Lambda
calls the GitHub API to `workflow_dispatch` the `deploy-report-s3-cloudfront.yml`
workflow — so the heavy Playwright run happens on a GitHub runner, not in Lambda.

Deployment is automated by `.github/workflows/aws-lambda-eventbridge.yml`
(packages the Lambda, uploads to `LAMBDA_CODE_BUCKET`, deploys the stack). To
deploy manually:

```bash
zip -j lambda.zip infra/lambda/index.mjs
aws s3 cp lambda.zip s3://$LAMBDA_CODE_BUCKET/lambda/manual.zip
aws cloudformation deploy \
  --stack-name pw-automation-scheduler \
  --template-file infra/cloudformation/lambda-eventbridge.yaml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
    CodeBucket=$LAMBDA_CODE_BUCKET CodeKey=lambda/manual.zip \
    GitHubRepo=owner/repo GitHubToken=*** \
    ScheduleExpression="cron(0 7 ? * MON-FRI *)"
```

> Store the GitHub dispatch token in AWS Secrets Manager and inject it at deploy
> time rather than committing it. `NoEcho` keeps it out of stack events.
