import { test, expect } from "@fixture/test";
import { authFile } from "@fixture/login";
import { InventoryPage } from "@pages/inventoryPage";
import { TAGS } from "@fixture/testTags";

test.describe(`Inventory sorting ${TAGS.regression}`, () => {
  test.use({ storageState: authFile("STANDARD_USER") });

  test("sorts products by price low to high", async ({ page }) => {
    const inventory = new InventoryPage(page);
    await inventory.open();

    await inventory.sortBy("lohi");

    const prices = await inventory.productPrices();
    expect(prices.length).toBeGreaterThan(1);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  test("sorts product names Z to A", async ({ page }) => {
    const inventory = new InventoryPage(page);
    await inventory.open();

    await inventory.sortBy("za");

    const names = await inventory.productNames();
    const sorted = [...names].sort().reverse();
    expect(names).toEqual(sorted);
  });
});
