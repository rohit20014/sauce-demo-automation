/**
 * Scheduler Lambda — triggered by Amazon EventBridge on a cron schedule.
 *
 * It does NOT run Playwright itself (browsers are too heavy for a plain Lambda);
 * instead it dispatches this repo's GitHub Actions workflow (workflow_dispatch),
 * which runs the suite on a proper runner and publishes the report. This keeps the
 * scheduler cheap and the test execution where the browsers already live.
 *
 * Runtime: nodejs20.x (global fetch, ESM). No external dependencies.
 *
 * Required environment variables (wired by the CloudFormation template):
 *   GH_API_BASE   - e.g. https://api.github.com  (or GitHub Enterprise: https://github.example.com/api/v3)
 *   GH_REPO       - "owner/repo"
 *   GH_WORKFLOW   - workflow file name, e.g. "deploy-report-s3-cloudfront.yml"
 *   GH_REF        - git ref to run on, e.g. "main"
 *   GH_TOKEN      - a PAT/token with "actions: write" (store in Secrets Manager; injected as env)
 *   TARGET_ENV    - optional workflow input, e.g. "qa"
 *   TEST_GREP     - optional workflow input tag filter, e.g. "@regression"
 */
export const handler = async (event) => {
  const {
    GH_API_BASE = "https://api.github.com",
    GH_REPO,
    GH_WORKFLOW = "deploy-report-s3-cloudfront.yml",
    GH_REF = "main",
    GH_TOKEN,
    TARGET_ENV = "qa",
    TEST_GREP = "@regression",
  } = process.env;

  if (!GH_REPO || !GH_TOKEN) {
    throw new Error("GH_REPO and GH_TOKEN environment variables are required.");
  }

  const url = `${GH_API_BASE}/repos/${GH_REPO}/actions/workflows/${GH_WORKFLOW}/dispatches`;
  const body = {
    ref: GH_REF,
    inputs: { env: TARGET_ENV, grep: TEST_GREP },
  };

  console.log(`Dispatching ${GH_WORKFLOW} on ${GH_REPO}@${GH_REF}`, { event: event?.["detail-type"] });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GH_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`workflow_dispatch failed: ${res.status} ${res.statusText} :: ${text}`);
  }

  console.log("Workflow dispatched successfully.");
  return { statusCode: 204, dispatched: `${GH_REPO}/${GH_WORKFLOW}` };
};
