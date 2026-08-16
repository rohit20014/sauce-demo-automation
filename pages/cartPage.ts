import type { Locator, Page } from "@playwright/test";
import { BasePage } from "@pages/basePage";

/** SauceDemo cart page (/cart.html). */
export class CartPage extends BasePage {
  private readonly cartItems: Locator;
  private readonly itemNames: Locator;
  private readonly checkoutButton: Locator;

  constructor(page: Page) {
    super(page);
    this.cartItems = page.locator(".cart_item");
    this.itemNames = page.locator(".cart_item .inventory_item_name");
    this.checkoutButton = page.locator('[data-test="checkout"]');
  }

  public async itemCount(): Promise<number> {
    return this.cartItems.count();
  }

  public async itemNamesList(): Promise<string[]> {
    return (await this.itemNames.allTextContents()).map((s) => s.trim());
  }

  public async checkout(): Promise<void> {
    await this.click(this.checkoutButton);
  }
}
