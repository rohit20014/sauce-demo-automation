import { test, expect } from "@fixture/test";
import { authFile } from "@fixture/login";
import { InventoryPage } from "@pages/inventoryPage";
import { TAGS } from "@fixture/testTags";

test.describe(`Logout ${TAGS.regression}`, () => {
  test.use({ storageState: authFile("STANDARD_USER") });

  test("logs out and returns to the login page", async ({ page }) => {
    const inventory = new InventoryPage(page);
    await inventory.open();

    await inventory.logout();

    await expect(page).toHaveURL(/saucedemo\.com\/?$/);
    await expect(page.locator("#login-button")).toBeVisible();
  });
});
