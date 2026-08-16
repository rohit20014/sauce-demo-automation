import { test, expect } from "@fixture/test";
import { authFile } from "@fixture/login";
import { InventoryPage } from "@pages/inventoryPage";
import { CartPage } from "@pages/cartPage";
import { CheckoutPage } from "@pages/checkoutPage";
import { TAGS } from "@fixture/testTags";

/**
 * Cart + checkout flows. These reuse the STANDARD_USER session captured by
 * globalSetup (test.use storageState), so they start already logged in.
 */
const PRODUCT_A = "Sauce Labs Backpack";
const PRODUCT_B = "Sauce Labs Bike Light";

test.describe(`Cart & checkout ${TAGS.regression}`, () => {
  test.use({ storageState: authFile("STANDARD_USER") });

  test("adds two products to the cart", async ({ page }) => {
    const inventory = new InventoryPage(page);
    await inventory.open();

    await inventory.addToCart(PRODUCT_A);
    await inventory.addToCart(PRODUCT_B);
    expect(await inventory.cartCount()).toBe(2);

    await inventory.openCart();
    const cart = new CartPage(page);
    expect(await cart.itemCount()).toBe(2);
    expect(await cart.itemNamesList()).toEqual(expect.arrayContaining([PRODUCT_A, PRODUCT_B]));
  });

  test("completes an end-to-end checkout", async ({ page }) => {
    const inventory = new InventoryPage(page);
    await inventory.open();
    await inventory.addToCart(PRODUCT_A);
    await inventory.openCart();

    const cart = new CartPage(page);
    await cart.checkout();

    const checkout = new CheckoutPage(page);
    await checkout.fillInformation("Ada", "Lovelace", "30301");
    await checkout.finish();

    expect(await checkout.completeHeaderText()).toMatch(/thank you for your order/i);
  });
});
