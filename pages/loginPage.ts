import type { Locator, Page } from "@playwright/test";
import { BasePage } from "@pages/basePage";
import * as env from "@utilities/env";
import type { ResolvedRole } from "@config/types";

/**
 * SauceDemo login page — a single-step username/password form
 * (https://www.saucedemo.com/).
 */
export class LoginPage extends BasePage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.locator("#user-name");
    this.passwordInput = page.locator("#password");
    this.loginButton = page.locator("#login-button");
    this.errorMessage = page.locator('[data-test="error"]');
  }

  public async gotoLogin(): Promise<void> {
    await this.goto(env.loginUrl());
  }

  /** Fill the form and submit — does NOT assert the outcome. */
  public async submitCredentials(username: string, password: string): Promise<void> {
    await this.gotoLogin();
    await this.fill(this.usernameInput, username);
    await this.fill(this.passwordInput, password);
    await this.click(this.loginButton);
  }

  /**
   * Log in as a role and wait for the authenticated inventory page. Used by
   * globalSetup to persist a reusable session.
   */
  public async login(role: ResolvedRole): Promise<void> {
    await this.submitCredentials(role.credentials.username, role.credentials.password);
    await this.page.waitForURL(/inventory\.html/, { timeout: 15_000 });
  }

  /** The inline error banner text (empty string if none is shown). */
  public async errorText(): Promise<string> {
    if (!(await this.isVisible(this.errorMessage))) return "";
    return (await this.errorMessage.textContent())?.trim() ?? "";
  }
}
