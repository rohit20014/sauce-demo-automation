import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from "@playwright/test/reporter";
import fs from "fs";
import path from "path";

/**
 * Custom reporter. At the end of a run it writes:
 *   • summary.json            — a compact, machine-readable summary.
 *   • custom-report/index.html — a self-contained, styled HTML report (no external
 *     assets) suitable for hosting on S3 + CloudFront.
 */
interface SpecRow {
  title: string;
  outcome: "passed" | "failed" | "flaky" | "skipped";
  status: TestResult["status"];
  durationMs: number;
  error?: string;
}

interface RunSummary {
  project: string;
  env: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  status: FullResult["status"];
  tests: SpecRow[];
}

// Strip ANSI colour codes. Built via RegExp(fromCharCode) so no control
// character appears in a regex literal (keeps eslint's no-control-regex happy).
const ANSI = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fmtDuration(ms: number): string {
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${Math.round(s % 60)}s`;
}

class SummaryReporter implements Reporter {
  private rows: SpecRow[] = [];
  private startedAt = Date.now();

  onBegin(_config: FullConfig, _suite: Suite): void {
    this.startedAt = Date.now();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const outcome = test.outcome();
    const mapped: SpecRow["outcome"] =
      outcome === "expected" ? "passed" : outcome === "flaky" ? "flaky" : outcome === "skipped" ? "skipped" : "failed";
    this.rows.push({
      title: test.titlePath().filter(Boolean).join(" › "),
      outcome: mapped,
      status: result.status,
      durationMs: result.duration,
      error: result.error?.message?.replace(ANSI, "").split("\n")[0],
    });
  }

  onEnd(result: FullResult): void {
    const finished = Date.now();
    const count = (o: SpecRow["outcome"]): number => this.rows.filter((r) => r.outcome === o).length;

    const summary: RunSummary = {
      project: process.env.PROJECT_NAME || path.basename(process.cwd()),
      env: process.env.ENV_NAME || process.env.ENV || "qa",
      startedAt: new Date(this.startedAt).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      durationMs: finished - this.startedAt,
      total: this.rows.length,
      passed: count("passed"),
      failed: count("failed"),
      flaky: count("flaky"),
      skipped: count("skipped"),
      status: result.status,
      tests: this.rows,
    };

    fs.writeFileSync(path.resolve(process.cwd(), "summary.json"), JSON.stringify(summary, null, 2), "utf8");

    const outDir = path.resolve(process.cwd(), "custom-report");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "index.html"), this.renderHtml(summary), "utf8");

    console.log(
      `\n[report] ${summary.passed}/${summary.total} passed · ${summary.failed} failed · ` +
        `wrote summary.json and custom-report/index.html`
    );
  }

  private renderHtml(s: RunSummary): string {
    const statusColor = s.status === "passed" ? "#16a34a" : s.status === "failed" ? "#dc2626" : "#d97706";
    const badge = (o: SpecRow["outcome"]): string => {
      const map = {
        passed: ["PASSED", "#16a34a"],
        failed: ["FAILED", "#dc2626"],
        flaky: ["FLAKY", "#d97706"],
        skipped: ["SKIPPED", "#6b7280"],
      } as const;
      const [label, color] = map[o];
      return `<span class="badge" style="background:${color}">${label}</span>`;
    };

    const rows = s.tests
      .map(
        (t, i) => `
        <tr class="row-${t.outcome}">
          <td class="num">${i + 1}</td>
          <td class="title">${esc(t.title)}${t.error ? `<div class="err">${esc(t.error)}</div>` : ""}</td>
          <td>${badge(t.outcome)}</td>
          <td class="dur">${fmtDuration(t.durationMs)}</td>
        </tr>`
      )
      .join("");

    const card = (label: string, value: number | string, color: string): string =>
      `<div class="card"><div class="card-val" style="color:${color}">${value}</div><div class="card-lbl">${label}</div></div>`;

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(s.project)} — Test Report</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; background: #0f172a; color: #e2e8f0; }
  .wrap { max-width: 1000px; margin: 0 auto; padding: 32px 20px 64px; }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; border-bottom: 1px solid #1e293b; padding-bottom: 20px; }
  h1 { font-size: 22px; margin: 0; }
  .status { font-weight: 700; padding: 6px 14px; border-radius: 999px; color: #fff; background: ${statusColor}; }
  .meta { color: #94a3b8; font-size: 13px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin: 24px 0; }
  .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 16px; text-align: center; }
  .card-val { font-size: 28px; font-weight: 700; }
  .card-lbl { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: #94a3b8; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; background: #1e293b; border-radius: 12px; overflow: hidden; }
  th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid #334155; font-size: 14px; vertical-align: top; }
  th { background: #0b1220; color: #94a3b8; text-transform: uppercase; font-size: 11px; letter-spacing: .05em; }
  td.num { color: #64748b; width: 36px; }
  td.dur { color: #94a3b8; white-space: nowrap; width: 90px; }
  .title { font-weight: 500; }
  .err { color: #fca5a5; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; margin-top: 6px; white-space: pre-wrap; }
  .badge { color: #fff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
  .row-failed { background: rgba(220,38,38,.08); }
  footer { margin-top: 24px; color: #64748b; font-size: 13px; }
  a { color: #60a5fa; }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>${esc(s.project)}</h1>
      <span class="status">${s.status.toUpperCase()}</span>
      <span class="meta">env: <b>${esc(s.env)}</b> · ${fmtDuration(s.durationMs)} · ${esc(new Date(s.finishedAt).toLocaleString())}</span>
    </header>

    <div class="cards">
      ${card("Total", s.total, "#e2e8f0")}
      ${card("Passed", s.passed, "#16a34a")}
      ${card("Failed", s.failed, "#dc2626")}
      ${card("Flaky", s.flaky, "#d97706")}
      ${card("Skipped", s.skipped, "#6b7280")}
    </div>

    <table>
      <thead><tr><th>#</th><th>Test</th><th>Status</th><th>Duration</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <footer>
      Generated by the custom Playwright reporter.
      The full interactive Playwright report is at <a href="./playwright/index.html">./playwright/index.html</a>.
    </footer>
  </div>
</body>
</html>`;
  }
}

export default SummaryReporter;
