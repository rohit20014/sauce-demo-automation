import type { Locator, Page } from "@playwright/test";
import { BasePage } from "@pages/basePage";
import * as env from "@utilities/env";

/** SauceDemo products/inventory page (/inventory.html). */
export class InventoryPage extends BasePage {
  private readonly title: Locator;
  private readonly items: Locator;
  private readonly cartBadge: Locator;
  private readonly cartLink: Locator;
  private readonly sortDropdown: Locator;
  private readonly itemNames: Locator;
  private readonly itemPrices: Locator;
  private readonly menuButton: Locator;
  private readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.locator('.title, [data-test="title"]');
    this.items = page.locator(".inventory_item");
    this.cartBadge = page.locator(".shopping_cart_badge");
    this.cartLink = page.locator(".shopping_cart_link");
    this.sortDropdown = page.locator('[data-test="product-sort-container"]');
    this.itemNames = page.locator(".inventory_item_name");
    this.itemPrices = page.locator(".inventory_item_price");
    this.menuButton = page.locator("#react-burger-menu-btn");
    this.logoutLink = page.locator("#logout_sidebar_link");
  }

  public async open(): Promise<void> {
    await this.goto(env.afterLoginUrl());
    await this.waitForVisible(this.title);
  }

  public async isLoaded(): Promise<boolean> {
    return (await this.isVisible(this.title)) && this.page.url().includes("inventory.html");
  }

  /** Add a product to the cart by its visible name. */
  public async addToCart(productName: string): Promise<void> {
    const item = this.items.filter({ hasText: productName });
    await this.click(item.getByRole("button", { name: /add to cart/i }));
  }

  /** The number shown on the cart badge (0 when the badge is absent). */
  public async cartCount(): Promise<number> {
    if (!(await this.isVisible(this.cartBadge))) return 0;
    return Number((await this.cartBadge.textContent())?.trim() || "0");
  }

  public async openCart(): Promise<void> {
    await this.click(this.cartLink);
  }

  /** Sort the grid. Value: "az" | "za" | "lohi" | "hilo". */
  public async sortBy(value: "az" | "za" | "lohi" | "hilo"): Promise<void> {
    await this.waitForVisible(this.sortDropdown);
    await this.sortDropdown.selectOption(value);
  }

  public async productNames(): Promise<string[]> {
    return (await this.itemNames.allTextContents()).map((s) => s.trim());
  }

  /** Prices as numbers, in display order (strips the leading "$"). */
  public async productPrices(): Promise<number[]> {
    const raw = await this.itemPrices.allTextContents();
    return raw.map((p) => Number(p.replace(/[^0-9.]/g, "")));
  }

  public async logout(): Promise<void> {
    await this.click(this.menuButton);
    await this.click(this.logoutLink);
  }
}
