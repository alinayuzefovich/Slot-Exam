import { test, expect } from "@playwright/test";

function contrast(a: string, b: string) {
  const luminance = (color: string) => {
    const rgb = color
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        const x = v / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

test("dark fallbacks keep text, statuses and field boundaries readable", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#page=profile");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  const pairs = await page.evaluate(() => {
    const probe = document.createElement("span");
    document.body.append(probe);
    const resolve = (name: string) => {
      probe.style.color = `var(${name})`;
      return getComputedStyle(probe).color;
    };
    const result = [
      ["--color-text-primary", "--color-bg-card"],
      ["--color-text-secondary", "--color-bg-card"],
      ["--color-button-text", "--color-accent-primary"],
      ["--color-accent-soft-text", "--color-accent-soft"],
      ["--color-success-text", "--color-success-bg"],
      ["--color-warning-text", "--color-warning-bg"],
      ["--color-error-text", "--color-error-bg"],
      ["--color-danger-button-text", "--color-danger-button"],
      ["--color-accent-colloquium-text", "--color-accent-colloquium"],
      ["--color-neutral-text", "--color-neutral-bg"],
    ].map(([fg, bg]) => ({ name: fg, fg: resolve(fg), bg: resolve(bg) }));
    const border = [
      resolve("--color-field-border"),
      resolve("--color-bg-card"),
    ];
    probe.remove();
    return { text: result, border };
  });
  for (const pair of pairs.text)
    expect(contrast(pair.fg, pair.bg), pair.name).toBeGreaterThanOrEqual(4.5);
  expect(
    contrast(...(pairs.border as [string, string])),
  ).toBeGreaterThanOrEqual(3);
  const field = page.getByLabel("Фамилия", { exact: true });
  await expect(field).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
  const icon = page.locator(".info-panel .themed-icon");
  const geometry = await icon.evaluate((e) => ({
    w: e.getBoundingClientRect().width,
    h: e.getBoundingClientRect().height,
    mask: getComputedStyle(e, "::after").visibility,
  }));
  expect(geometry.w).toBeLessThanOrEqual(24);
  expect(geometry.h).toBeLessThanOrEqual(24);
  expect(geometry.mask).toBe("visible");
  await page.goto("/#page=role");
  const radioColors = await page
    .getByRole("radio")
    .nth(1)
    .evaluate((e) => ({
      border: getComputedStyle(e).borderColor,
      surface: getComputedStyle(e.closest("label")!).backgroundColor,
    }));
  expect(
    contrast(radioColors.border, radioColors.surface),
  ).toBeGreaterThanOrEqual(3);
});

test("browser fallbacks respond to system theme changes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(page.locator("main")).toHaveCSS(
    "background-color",
    "rgb(241, 241, 244)",
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator("main")).not.toHaveCSS(
    "background-color",
    "rgb(241, 241, 244)",
  );
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("main")).toHaveCSS(
    "background-color",
    "rgb(241, 241, 244)",
  );
});

test("explicit Telegram appearance and provided colors beat OS fallbacks", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#page=profile");
  await page.evaluate(() => {
    const root = document.documentElement;
    root.dataset.theme = "light";
    root.style.setProperty("--tg-theme-secondary-bg-color", "#f4eee7");
    root.style.setProperty("--tg-theme-section-bg-color", "#fffaf3");
    root.style.setProperty("--tg-theme-text-color", "#201c19");
    root.style.setProperty("--tg-theme-button-color", "#7c3aed");
    root.style.setProperty("--tg-theme-button-text-color", "#ffffff");
  });
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(page.locator("main")).toHaveCSS(
    "background-color",
    "rgb(244, 238, 231)",
  );
  await expect(page.locator(".profile-surface")).toHaveCSS(
    "background-color",
    "rgb(255, 250, 243)",
  );
  await expect(
    page.getByRole("button", { name: "Сохранить изменения" }),
  ).toHaveCSS("background-color", "rgb(124, 58, 237)");
  await expect(page.locator("h1")).toHaveCSS("color", "rgb(32, 28, 25)");
  await page.emulateMedia({ colorScheme: "light" });
  await page.evaluate(() => {
    const root = document.documentElement;
    root.removeAttribute("style");
    root.dataset.theme = "dark";
  });
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
});

test("booking and cancellation dialogs stay usable in dark mode", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#page=slots&event=1");
  await page.getByRole("button", { name: /10:20–10:35/ }).click();
  await expect(page.getByRole("dialog")).not.toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await page.getByRole("button", { name: "Записаться", exact: true }).click();
  await page.getByRole("button", { name: "К моим записям" }).click();
  await page.getByRole("button", { name: "Отменить", exact: true }).click();
  const button = page
    .getByRole("dialog")
    .getByRole("button", { name: "Отменить запись", exact: true });
  const colors = await button.evaluate((e) => ({
    fg: getComputedStyle(e).color,
    bg: getComputedStyle(e).backgroundColor,
  }));
  expect(contrast(colors.fg, colors.bg)).toBeGreaterThanOrEqual(4.5);
  await button.click();
  await expect(page.getByText("Отменена", { exact: true })).toBeVisible();
});
