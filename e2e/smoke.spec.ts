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

  test("invalid HEX shows error toast", async ({ page }) => {
    await page.goto("/");
    const hexInput = page.getByRole("textbox", { name: "HEX" });
    await hexInput.fill("#ZZZZZZ");
    await hexInput.press("Enter");
    await expect(page.getByRole("status")).toContainText(
      /Invalid HEX|Неверный HEX/i,
    );
  });

  test("duplicate save shows toast", async ({ page }) => {
    await page.goto("/");
    const saveButton = page.getByRole("button", { name: /Save|Сохранить/i });
    await saveButton.click();
    await saveButton.click();
    await expect(page.getByRole("status")).toContainText(
      /already saved|уже сохранена/i,
    );
  });

  test("photo clear returns to upload state", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.resolve("e2e/fixtures/sample.png"));
    await expect(page.locator(".photo-row")).toHaveCount(4, { timeout: 10000 });
    await page.getByRole("button", { name: /Remove|Убрать/i }).click();
    await expect(page.locator(".photo-row")).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toHaveCount(1);
  });

  test("export CSS copies variables and shows toast", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Export CSS|CSS/i }).click();
    await expect(page.getByRole("status")).toContainText(
      /CSS variables copied|CSS-переменные скопированы/i,
    );
  });

  test("photo keyboard picking works", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.resolve("e2e/fixtures/sample.png"));
    await expect(page.locator(".photo-row")).toHaveCount(4, { timeout: 10000 });

    const photoArea = page.getByRole("group", {
      name: /Click the photo|Кликните по фото/i,
    });
    await photoArea.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toContainText(/base color|выбран/i);
  });

  test("export CSS works in photo mode", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.resolve("e2e/fixtures/sample.png"));
    await expect(page.locator(".photo-row")).toHaveCount(4, { timeout: 10000 });
    await page.getByRole("button", { name: /Export CSS|CSS/i }).click();
    await expect(page.getByRole("status")).toContainText(
      /CSS variables copied|CSS-переменные скопированы/i,
    );
  });

  test("photo mode shows empty-state toasts for save/export", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();
    await page
      .getByRole("banner")
      .getByRole("button", { name: /Save|Сохранить/i })
      .click();
    await expect(page.getByRole("status")).toContainText(
      /Load a photo first|Сначала загрузите фото/i,
    );
    await page.getByRole("button", { name: /Export CSS|CSS/i }).click();
    await expect(page.getByRole("status")).toContainText(
      /Load a photo first|Сначала загрузите фото/i,
    );
  });

  test("hex input updates color on valid value", async ({ page }) => {
    await page.goto("/");
    const hexInput = page.getByRole("textbox", { name: "HEX" });
    await hexInput.fill("#FF5500");
    await hexInput.press("Enter");
    await expect(hexInput).toHaveValue("#FF5500");
  });

  test("saved palettes persist across reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Save|Сохранить/i }).click();
    await expect(page.locator(".saved-item")).toHaveCount(1);
    await page.reload();
    await expect(page.locator(".saved-item")).toHaveCount(1);
  });

  test("skip link moves focus to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", {
      name: /Skip to content|К содержимому/i,
    });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("language switch updates UI", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "EN" }).click();
    await expect(
      page.getByRole("heading", { name: "Color wheel" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "RU" }).click();
    await expect(
      page.getByRole("heading", { name: "Цветовое колесо" }),
    ).toBeVisible();
  });

  test("save and load a photo palette", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("tab", { name: /Photo|Фото|Из фото|From photo/i })
      .click();
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.resolve("e2e/fixtures/sample.png"));
    await expect(page.locator(".photo-row")).toHaveCount(4, { timeout: 10000 });

    await page
      .getByRole("banner")
      .getByRole("button", { name: /Save|Сохранить/i })
      .click();
    await expect(page.locator(".saved-item")).toHaveCount(1);

    await page.getByRole("button", { name: /Remove|Убрать/i }).click();
    await expect(page.locator(".photo-row")).toHaveCount(0);

    await page
      .locator(".saved-item")
      .first()
      .getByRole("button", { name: /Load palette|Загрузить палитру/i })
      .click();
    await expect(page.getByRole("status")).toContainText(
      /Photo palette loaded|Палитра из фото загружена/i,
    );
    await expect(page.locator(".photo-row")).toHaveCount(4);
  });
});
