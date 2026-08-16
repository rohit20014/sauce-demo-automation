import type { Locator, Page } from "@playwright/test";
import { BasePage } from "@pages/basePage";

/** SauceDemo checkout flow: information → overview → complete. */
export class CheckoutPage extends BasePage {
  private readonly firstName: Locator;
  private readonly lastName: Locator;
  private readonly postalCode: Locator;
  private readonly continueButton: Locator;
  private readonly finishButton: Locator;
  private readonly completeHeader: Locator;

  constructor(page: Page) {
    super(page);
    this.firstName = page.locator("#first-name");
    this.lastName = page.locator("#last-name");
    this.postalCode = page.locator("#postal-code");
    this.continueButton = page.locator('[data-test="continue"]');
    this.finishButton = page.locator('[data-test="finish"]');
    this.completeHeader = page.locator(".complete-header");
  }

  /** Fill the "Your Information" step and continue to the overview. */
  public async fillInformation(first: string, last: string, zip: string): Promise<void> {
    await this.fill(this.firstName, first);
    await this.fill(this.lastName, last);
    await this.fill(this.postalCode, zip);
    await this.click(this.continueButton);
  }

  public async finish(): Promise<void> {
    await this.click(this.finishButton);
  }

  public async completeHeaderText(): Promise<string> {
    await this.waitForVisible(this.completeHeader);
    return (await this.completeHeader.textContent())?.trim() ?? "";
  }
}
