import type { FullConfig } from "@playwright/test";
import { activeRoleKeys, resolveRole } from "@config/roles";
import { loginRoleAndSaveSession, loginHeadless } from "@fixture/login";

/**
 * Global setup: authenticate every active role once and persist each session so
 * the tests can reuse them via test.use({ storageState }).
 *
 * Skips entirely when LOGIN_URL is not configured (e.g. running only the
 * no-auth example test out of the box).
 */
async function globalSetup(config: FullConfig): Promise<void> {
  if (!process.env.LOGIN_URL) {
    console.log("[globalSetup] LOGIN_URL not set — skipping role authentication.");
    return;
  }

  const useHeadless = config.projects[0]?.use?.headless;
  const headless = loginHeadless(typeof useHeadless === "boolean" ? useHeadless : undefined);

  for (const key of activeRoleKeys()) {
    const role = resolveRole(key);
    console.log(`[globalSetup] Authenticating role: ${role.key} (${role.authMode})`);
    await loginRoleAndSaveSession(role, headless);
  }
}

export default globalSetup;
