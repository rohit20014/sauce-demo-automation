import { type Locator, type Page } from "@playwright/test";

/** Default wait used across all page objects. Individual calls may override it. */
export const DEFAULT_TIMEOUT = 30_000;

/**
 * BasePage holds behaviour shared by every page object: navigation, waiting, and
 * the wait-then-act helpers (click/fill). Every page object should extend this.
 */
export class BasePage {
  public page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  // --- Navigation ---------------------------------------------------------

  public async goto(url: string, options: Parameters<Page["goto"]>[1] = {}): Promise<void> {
    await this.page.goto(url, { waitUntil: "domcontentloaded", ...options });
  }

  public async waitForNetworkIdle(timeout = 10_000): Promise<void> {
    // Best-effort and BOUNDED — some SPAs never reach networkidle.
    await this.page.waitForLoadState("networkidle", { timeout }).catch(() => {});
  }

  // --- Waiting ------------------------------------------------------------

  public async waitForVisible(locator: Locator, timeout = DEFAULT_TIMEOUT): Promise<Locator> {
    await locator.waitFor({ state: "visible", timeout });
    return locator;
  }

  public async isVisible(locator: Locator): Promise<boolean> {
    return locator.isVisible().catch(() => false);
  }

  // --- Wait-then-act ------------------------------------------------------

  public async click(locator: Locator, timeout = DEFAULT_TIMEOUT): Promise<void> {
    await this.waitForVisible(locator, timeout);
    await locator.click();
  }

  public async fill(locator: Locator, value: string, timeout = DEFAULT_TIMEOUT): Promise<void> {
    await this.waitForVisible(locator, timeout);
    await locator.fill(value);
  }

  /**
   * Click a locator only if it becomes visible within `timeout`. Returns true if
   * clicked. Useful for optional overlays / consent dialogs that may not render.
   */
  public async clickIfPresent(locator: Locator, timeout = 5_000): Promise<boolean> {
    try {
      await locator.waitFor({ state: "visible", timeout });
      await locator.click();
      return true;
    } catch {
      return false;
    }
  }
}
