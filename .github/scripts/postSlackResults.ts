/**
 * Post Playwright run results to Slack.
 *
 * Reads `summary.json` (written by reporters/summaryReporter.ts) and posts a
 * formatted message. Supports two auth styles — pick whichever your workspace uses:
 *   • Incoming webhook:  SLACK_WEBHOOK_URL
 *   • Bot token:         SLACK_AUTH_TOKEN + SLACK_CHANNEL_ID
 *
 * If neither is configured the script no-ops (exit 0) so CI never fails just
 * because Slack isn't set up yet.
 *
 * Run with:  npm run slack:post   (tsx .github/scripts/postSlackResults.ts)
 */
import fs from "fs";
import path from "path";

interface Failure {
  title: string;
  error?: string;
}
interface Summary {
  env: string;
  durationMs: number;
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  status: string;
  failures: Failure[];
}

function readSummary(): Summary | null {
  const p = path.resolve(process.cwd(), "summary.json");
  if (!fs.existsSync(p)) {
    console.warn(`[slack] ${p} not found — run the tests first. Skipping.`);
    return null;
  }
  return JSON.parse(fs.readFileSync(p, "utf8")) as Summary;
}

function fmtDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

function buildText(s: Summary): string {
  const icon = s.status === "passed" ? "✅" : s.status === "failed" ? "❌" : "⚠️";
  const repo = process.env.GITHUB_REPOSITORY || "local";
  const runUrl =
    process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID
      ? `${process.env.GITHUB_SERVER_URL}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`
      : undefined;
  const reportUrl = process.env.REPORT_URL; // e.g. the CloudFront URL of the published HTML report

  const lines = [
    `${icon} *Playwright ${s.env.toUpperCase()} run — ${s.status.toUpperCase()}* on \`${repo}\``,
    `• ${s.passed}/${s.total} passed · ${s.failed} failed · ${s.flaky} flaky · ${s.skipped} skipped · ${fmtDuration(s.durationMs)}`,
  ];
  if (s.failures.length) {
    lines.push("*Failures:*");
    for (const f of s.failures.slice(0, 10)) {
      lines.push(`  • ${f.title}${f.error ? ` — _${f.error}_` : ""}`);
    }
    if (s.failures.length > 10) lines.push(`  • …and ${s.failures.length - 10} more`);
  }
  if (runUrl) lines.push(`<${runUrl}|View CI run>`);
  if (reportUrl) lines.push(`<${reportUrl}|View HTML report>`);
  return lines.join("\n");
}

async function postWebhook(url: string, text: string): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`Slack webhook failed: ${res.status} ${await res.text().catch(() => "")}`);
}

async function postBotToken(token: string, channel: string, text: string): Promise<void> {
  const res = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ channel, text }),
  });
  const body = (await res.json()) as { ok: boolean; error?: string };
  if (!body.ok) throw new Error(`Slack API error: ${body.error}`);
}

async function main(): Promise<void> {
  const summary = readSummary();
  if (!summary) return;

  const text = buildText(summary);
  const webhook = process.env.SLACK_WEBHOOK_URL;
  const token = process.env.SLACK_AUTH_TOKEN;
  const channel = process.env.SLACK_CHANNEL_ID;

  if (webhook) {
    await postWebhook(webhook, text);
    console.log("[slack] Posted via incoming webhook.");
  } else if (token && channel) {
    await postBotToken(token, channel, text);
    console.log(`[slack] Posted via bot token to ${channel}.`);
  } else {
    console.log("[slack] No SLACK_WEBHOOK_URL or SLACK_AUTH_TOKEN+SLACK_CHANNEL_ID set — skipping.");
    return;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
