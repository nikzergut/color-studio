import path from "node:path";
import { expect, test } from "@playwright/test";

test.describe("Color Studio smoke", () => {
  test("loads main UI and switches modes", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Color Studio/);
    await expect(
      page.getByRole("heading", { name: "Color Studio" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Save|Сохранить/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Export CSS|CSS/i }),
    ).toBeVisible();

    // Harmony mode default: random button visible
    const randomButton = page.getByRole("button", { name: /Random|Рандом/i });
    await expect(randomButton).toBeVisible();

    // Switch to photo mode
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();
    await expect(
      page.getByRole("tabpanel", { name: /Photo|Фото|Из фото|From photo/i }),
    ).toBeVisible();
    await expect(randomButton).toBeHidden();

    // Switch back to harmony
    await page.getByRole("tab", { name: /Harmoni|Гармонии/i }).click();
    await expect(randomButton).toBeVisible();
  });

  test("randomizes palette and saves", async ({ page }) => {
    await page.goto("/");

    const randomButton = page.getByRole("button", { name: /Random|Рандом/i });
    await randomButton.click();

    await page.getByRole("button", { name: /Save|Сохранить/i }).click();
    await expect(
      page.getByText(/Saved palettes|Сохранённые палитры/i),
    ).toBeVisible();
  });

  test("photo upload extracts palette", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(path.resolve("e2e/fixtures/sample.png"));

    await expect(page.locator(".photo-row")).toHaveCount(4, { timeout: 10000 });
    await expect(page.locator(".photo-row__hex").first()).toBeVisible();
  });

  test("keyboard R randomizes in harmony mode", async ({ page }) => {
    await page.goto("/");
    const firstHex = await page
      .locator(".swatch__info strong")
      .first()
      .textContent();
    await page.keyboard.press("r");
    await expect(async () => {
      const nextHex = await page
        .locator(".swatch__info strong")
        .first()
        .textContent();
      expect(nextHex).not.toBe(firstHex);
    }).toPass({ timeout: 3000 });
  });

  test("copies first swatch and shows toast", async ({ page }) => {
    await page.goto("/");
    await page.locator(".swatch__copy").first().click();
    await expect(page.getByRole("status")).toContainText(/copied|скопирован/i);
  });

  test("save, load, delete a saved palette", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Save|Сохранить/i }).click();
    const savedItem = page.locator(".saved-item").first();
    await expect(savedItem).toBeVisible();
    await savedItem
      .getByRole("button", { name: /Load palette|Загрузить палитру/i })
      .click();
    await expect(page.locator(".saved-item")).toHaveCount(1);
    await savedItem
      .getByRole("button", { name: /Delete palette|Удалить палитру/i })
      .click();
    await expect(page.locator(".saved-item")).toHaveCount(0);
  });
});
