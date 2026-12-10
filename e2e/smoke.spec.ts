import { expect, test } from "@playwright/test";

test("첫 화면에 마을 캔버스가 바로 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("클로이드밸리");
  await expect(page.getByRole("img", { name: /클로이드밸리 마을/ })).toBeVisible();
});
