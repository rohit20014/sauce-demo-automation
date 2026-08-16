import { defineConfig, devices } from "@playwright/test";
import path from "path";
import dotenv from "dotenv";

/**
 * Load environment variables.
 *
 * Priority: env/<ENV>.env (per-environment config, e.g. env/qa.env) first, then
 * a root .env as a fallback for local overrides. `ENV` defaults to "qa".
 */
function loadEnv(): string {
  const target = process.env.ENV || "qa"; // qa | prod | <your envs>
  dotenv.config({ path: path.resolve(__dirname, `env/${target}.env`) });
  dotenv.config({ path: path.resolve(__dirname, ".env") });
  return target;
}
loadEnv();

const flag = (v?: string): boolean => /^(1|true)$/i.test(v || "");

// Whole-run cap in minutes (usually set by CI to the job timeout minus publish
// headroom). Unset locally → no cap.
const globalTimeoutMin = Number(process.env.GLOBAL_TIMEOUT_MIN || 0);

/**
 * Will this run show a real browser window? A headless run has no window manager,
 * so `--start-maximized` does nothing and Chrome falls back to a tiny default
 * viewport — which ruins screenshots. Only a genuinely headed run uses the real
 * maximized window (viewport: null); every headless run gets a fixed wide viewport.
 */
const headedRun =
  !process.env.CI && !flag(process.env.HEADLESS) && (process.argv.includes("--headed") || flag(process.env.HEADED));

export default defineConfig({
  testDir: "./tests",
  timeout: 60 * 1000,
  expect: { timeout: 10 * 1000 },
  globalTimeout: globalTimeoutMin > 0 ? globalTimeoutMin * 60_000 : undefined,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,

  // Log in once per env and reuse sessions per role. See fixture/globalSetup.ts.
  globalSetup: "./fixture/globalSetup.ts",

  reporter: [
    ["html", { open: "never" }],
    ["list"],
    ["json", { outputFile: "test-results.json" }],
    ["./reporters/summaryReporter.ts"],
  ],

  use: {
    baseURL: process.env.BASE_URL || process.env.LOGIN_URL,
    headless: process.env.CI ? true : undefined,
    viewport: headedRun ? null : { width: 1920, height: 1080 },
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
        launchOptions: { args: ["--start-maximized"] },
      },
    },
  ],
});
