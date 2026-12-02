import { expect, test } from "@playwright/test";

test.describe("Color Studio smoke", () => {
  test("loads main UI and switches modes", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Color Studio/);
    await expect(page.getByRole("heading", { name: "Color Studio" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Save|Сохранить/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Export CSS|CSS/i })).toBeVisible();

    // Harmony mode default: random button visible
    const randomButton = page.getByRole("button", { name: /Random|Рандом/i });
    await expect(randomButton).toBeVisible();

    // Switch to photo mode
    await page.getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i }).click();
    await expect(page.getByRole("tabpanel", { name: /Photo|Фото|Из фото|From photo/i })).toBeVisible();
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
    await expect(page.getByText(/Saved palettes|Сохранённые палитры/i)).toBeVisible();
  });
});
