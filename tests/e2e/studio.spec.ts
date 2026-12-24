import { expect, test, type Page } from "@playwright/test";

async function open(page: Page) {
  await page.goto("/studio");
  await page.locator("html[data-studio='ready']").waitFor();
}

test("generate, read the code and run everything green", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Generate tests" }).click();
  await expect(page.getByTestId("plan")).toContainText("Happy path: the story as written");
  await expect(page.getByRole("button", { name: "Test plan (6)" })).toBeVisible();

  await page.getByRole("button", { name: "Playwright code" }).click();
  await expect(page.getByTestId("code")).toContainText('await expect(page.getByTestId("cart-total")).toHaveText("$81.00");');

  await page.getByRole("button", { name: "Run all tests" }).click();
  await expect(page.getByTestId("summary")).toHaveText("All 6 tests passed", { timeout: 60_000 });
});

test("a planted discount bug is caught with a clear message", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Generate tests" }).click();
  await page.getByLabel("Inject a bug").selectOption("discount");
  await page.getByRole("button", { name: "Run all tests" }).click();
  await expect(page.getByTestId("summary")).toHaveText("1 failed, 5 passed", { timeout: 60_000 });
  const failed = page.locator("[data-status=failed]");
  await expect(failed).toHaveCount(1);
  await expect(failed).toContainText('Expected cart-total to read "$81.00" but it reads "$90.00"');
});

test("the 'any password' bug is caught by a suggested edge case, not the happy path", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Login (Given/When/Then)" }).click();
  await page.getByRole("button", { name: "Generate tests" }).click();
  await page.getByLabel("Inject a bug").selectOption("login");
  await page.getByRole("button", { name: "Run all tests" }).click();
  await expect(page.getByTestId("summary")).toHaveText("1 failed, 2 passed", { timeout: 60_000 });
  await expect(page.locator("[data-status=failed]")).toContainText("Wrong password shows an error");
});

test("untestable parts of a story are listed, and empty stories get a helpful error", async ({ page }) => {
  await open(page);
  await page.getByLabel("User story").fill("Add the Headlamp to the cart. Then I dance a little jig.");
  await page.getByRole("button", { name: "Generate tests" }).click();
  await expect(page.getByTestId("unknown")).toContainText("dance a little jig");

  await page.getByLabel("User story").fill("The website should feel modern and friendly.");
  await page.getByRole("button", { name: "Generate tests" }).click();
  await expect(page.getByTestId("generate-error")).toContainText("couldn't turn this story into steps");
});
