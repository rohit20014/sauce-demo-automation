import { test as base, expect } from "@playwright/test";
import { resolveRole } from "@config/roles";
import { loadLandingUrl } from "@utilities/session";
import type { ResolvedRole } from "@config/types";

/**
 * Extended test fixtures. Use these instead of importing from @playwright/test
 * directly when a test needs role metadata or the role's saved landing URL.
 *
 * To run a describe block as a specific role, point Playwright at that role's
 * saved session:
 *
 *   import { authFile } from "@fixture/login";
 *   test.use({ storageState: authFile("ADMIN") });
 */
type Fixtures = {
  /** The role for the current worker, selected via ROLE env (default STANDARD_USER). */
  role: ResolvedRole;
  /** The role's captured post-login landing URL, if one was saved. */
  landingUrl: string | null;
};

export const test = base.extend<Fixtures>({
  role: async ({}, use) => {
    const key = process.env.ROLE || "STANDARD_USER";
    await use(resolveRole(key));
  },
  landingUrl: async ({ role }, use) => {
    await use(loadLandingUrl(role.key));
  },
});

export { expect };
