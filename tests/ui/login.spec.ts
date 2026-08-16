import { test, expect } from "@fixture/test";
import { LoginPage } from "@pages/loginPage";
import { InventoryPage } from "@pages/inventoryPage";
import { TAGS } from "@fixture/testTags";

/**
 * Authentication scenarios — driven through the real login UI (no saved
 * session), so they exercise the login flow itself.
 */
test.describe(`Login ${TAGS.login}`, () => {
  test(`standard user can log in ${TAGS.smoke}`, async ({ page, role }) => {
    const login = new LoginPage(page);
    await login.submitCredentials(role.credentials.username, role.credentials.password);

    const inventory = new InventoryPage(page);
    await expect(page).toHaveURL(/inventory\.html/);
    expect(await inventory.isLoaded()).toBeTruthy();
  });

  test(`locked-out user sees an error ${TAGS.regression}`, async ({ page }) => {
    const login = new LoginPage(page);
    await login.submitCredentials(
      process.env.LOCKED_OUT_USER_USERNAME || "locked_out_user",
      process.env.LOCKED_OUT_USER_PASSWORD || "secret_sauce"
    );

    await expect(page).not.toHaveURL(/inventory\.html/);
    expect((await login.errorText()).toLowerCase()).toContain("locked out");
  });
});
