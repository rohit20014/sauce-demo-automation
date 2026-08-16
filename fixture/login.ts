// Import chromium from playwright-core (NOT @playwright/test): the test build
// instruments contexts so they inherit the test's `use` options (including
// storageState), which would make the login context open already-authenticated.
// playwright-core's browser is un-instrumented, so the login context is clean.
import { chromium } from "playwright-core";
import path from "path";
import fs from "fs";
import { LoginPage } from "@pages/loginPage";
import { STORAGE_DIR, storageStatePath, saveLandingUrl } from "@utilities/session";
import { loginFailureShotPath, loginFailureErrorPath } from "@utilities/screenshots";
import { errMessage } from "@utilities/errors";
import * as env from "@utilities/env";
import type { ResolvedRole } from "@config/types";

/**
 * Resolve headless mode for the login browser: mirror the run (headless by
 * default, headed when --headed), force with HEADED=1 / HEADLESS=1.
 */
export function loginHeadless(useHeadless: boolean | undefined): boolean {
  if (process.env.HEADED === "1" || process.env.HEADLESS === "0") return false;
  if (process.env.HEADLESS === "1" || process.env.HEADED === "0") return true;
  return typeof useHeadless === "boolean" ? useHeadless : true;
}

/**
 * Log a role in with a FRESH, ISOLATED browser and persist its session
 * (storageState) + landing URL. `REUSE_SESSION=1` skips login when a saved
 * session already exists.
 */
export async function loginRoleAndSaveSession(role: ResolvedRole, headless: boolean): Promise<void> {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });

  if (process.env.REUSE_SESSION && fs.existsSync(storageStatePath(role.key))) {
    console.log(`[login] Reusing existing session for role: ${role.key}`);
    return;
  }

  const browser = await chromium.launch({
    channel: "chrome",
    headless,
    args: ["--start-maximized"],
    slowMo: headless ? 0 : 120,
  });
  // storageState: undefined guarantees a clean, unauthenticated context.
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();

  try {
    await new LoginPage(page).login(role);

    // Wait until the app reaches an authenticated landing page. Apps may redirect
    // through an OAuth code before settling, so wait for the expected host.
    const appHost = new URL(env.afterLoginUrl()).host;
    await page.waitForURL((url) => url.host.includes(appHost), { timeout: 120_000 });
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});

    saveLandingUrl(role.key, page.url());
    await context.storageState({ path: storageStatePath(role.key) });
    console.log(`[login] Saved fresh session for role: ${role.key}`);
  } catch (e) {
    const msg = `Login failed for role ${role.key}: ${errMessage(e)}`;
    await page.screenshot({ path: loginFailureShotPath(role.key), fullPage: true }).catch(() => {});
    try {
      fs.writeFileSync(loginFailureErrorPath(role.key), msg, "utf8");
    } catch {
      /* best-effort */
    }
    throw new Error(msg);
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

/** Absolute path to a role's storageState file — pass to test.use({ storageState }). */
export function authFile(roleKey: string): string {
  return path.resolve(STORAGE_DIR, storageStatePath(roleKey));
}
