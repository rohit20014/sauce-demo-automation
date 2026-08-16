import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from "@playwright/test/reporter";
import fs from "fs";
import path from "path";

/**
 * Writes a compact `summary.json` at the end of the run. This is the payload the
 * Slack reporter (.github/scripts/postSlackResults.ts) reads to build its
 * message, and it's small enough to attach to a job summary or an email.
 */
interface SpecSummary {
  title: string;
  status: TestResult["status"];
  durationMs: number;
  error?: string;
}

interface RunSummary {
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
  failures: SpecSummary[];
}

class SummaryReporter implements Reporter {
  private results: { test: TestCase; result: TestResult }[] = [];
  private startedAt = Date.now();

  onBegin(_config: FullConfig, _suite: Suite): void {
    this.startedAt = Date.now();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.results.push({ test, result });
  }

  onEnd(result: FullResult): void {
    const finished = Date.now();
    const counts = { passed: 0, failed: 0, flaky: 0, skipped: 0 };
    const failures: SpecSummary[] = [];

    for (const { test, result: r } of this.results) {
      const outcome = test.outcome();
      if (outcome === "expected") counts.passed++;
      else if (outcome === "flaky") counts.flaky++;
      else if (outcome === "skipped") counts.skipped++;
      else counts.failed++;

      if (outcome === "unexpected") {
        failures.push({
          title: test.titlePath().filter(Boolean).join(" › "),
          status: r.status,
          durationMs: r.duration,
          error: r.error?.message?.split("\n")[0],
        });
      }
    }

    const summary: RunSummary = {
      env: process.env.ENV_NAME || process.env.ENV || "qa",
      startedAt: new Date(this.startedAt).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      durationMs: finished - this.startedAt,
      total: this.results.length,
      ...counts,
      status: result.status,
      failures,
    };

    const outPath = path.resolve(process.cwd(), "summary.json");
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2), "utf8");
    console.log(`\n[summary] ${summary.passed}/${summary.total} passed · ${summary.failed} failed · wrote ${outPath}`);
  }
}

export default SummaryReporter;
