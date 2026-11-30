import { expect, test } from "@playwright/test";

const userInfo = {
  code: 200,
  data: {
    id: "admin",
    username: "admin",
    displayName: "Admin",
    permissions: ["agent:writing:use", "product:spu:create"],
  },
};

test.beforeEach(async ({ page }) => {
  await page.context().addCookies([
    {
      name: "access_token",
      value: "browser-e2e-token",
      url: "http://localhost:3000",
    },
  ]);
  await page.route("**/auth/api/auth/userinfo", (route) =>
    route.fulfill({ json: userInfo }),
  );
  await page.route("**/scm-notify/sys-user-notification/unread-count", (route) =>
    route.fulfill({ json: { code: 200, data: 0 } }),
  );
  await page.route("**/scm-product/api/v1/prod-category*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          records: [{ id: "cat-1", name: "箱包", parentId: null, sortOrder: 1, status: 1 }],
          total: 1,
          current: 1,
          size: 1000,
        },
      },
    }),
  );
  await page.route("**/scm-product/api/v1/prod-brand*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          records: [{ id: "brand-1", name: "Aura", status: 1 }],
          total: 1,
          current: 1,
          size: 1000,
        },
      },
    }),
  );
});

test("generates a product description and requires explicit adoption", async ({ page }) => {
  let writingRequest: Record<string, unknown> | undefined;
  await page.route("**/platform-agent/api/v1/agent/writing-assistant", async (route) => {
    writingRequest = route.request().postDataJSON();
    await route.fulfill({
      json: {
        code: 200,
        data: {
          text: "轻便耐用，适合日常通勤与旅行。",
          scene: "PRODUCT_DESCRIPTION",
          action: writingRequest?.action,
          model: "deepseek-chat",
          usage: { total_tokens: 128 },
        },
      },
    });
  });

  await page.goto("/zh-CN/product/create");
  await page.getByLabel("商品名称").fill("城市通勤双肩包");

  const generate = page.getByRole("button", { name: "AI 生成" });
  await expect(generate).toBeEnabled();
  await generate.click();

  const suggestion = page.getByRole("region", { name: "AI 生成建议" });
  await expect(suggestion).toContainText("轻便耐用，适合日常通勤与旅行。");
  await expect(page.getByLabel("商品描述")).toHaveValue("");
  expect(writingRequest).toMatchObject({
    scene: "PRODUCT_DESCRIPTION",
    action: "GENERATE",
    context: { title: "城市通勤双肩包" },
    maxLength: 500,
  });

  await page.getByRole("button", { name: "采用建议" }).click();
  await expect(page.getByLabel("商品描述")).toHaveValue("轻便耐用，适合日常通勤与旅行。");
  await expect(suggestion).not.toBeVisible();

  await page.getByRole("button", { name: "AI 润色" }).click();
  await expect(suggestion).toBeVisible();
  expect(writingRequest).toMatchObject({
    action: "POLISH",
    content: "轻便耐用，适合日常通勤与旅行。",
  });
});

test("shows a safe error when AI generation is unavailable", async ({ page }) => {
  await page.route("**/platform-agent/api/v1/agent/writing-assistant", (route) =>
    route.fulfill({ status: 503, json: { code: 503, message: "provider-secret" } }),
  );

  await page.goto("/zh-CN/product/create");
  await page.getByLabel("商品名称").fill("城市通勤双肩包");
  await page.getByRole("button", { name: "AI 生成" }).click();

  await expect(page.getByText("AI 生成失败，请稍后重试", { exact: true })).toBeVisible();
  await expect(page.getByText(/provider-secret/)).not.toBeVisible();
});
