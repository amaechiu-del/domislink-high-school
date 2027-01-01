const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.route("**/api/llm**", (route) => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem("jss1_expiry", String(Date.now() + 60 * 60 * 1000));
  });
});

test("public learning flow, roles, Lite Mode and release gates", async ({ page }) => {
  const consoleErrors = [];
  const blockedOptionalBackend = [];
  page.on("console", (message) => {
    if (message.type() !== "error" || message.text().includes("favicon")) return;
    if (message.text().includes("501") && message.text().includes("POST")) blockedOptionalBackend.push(message.text());
    else consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.goto("/index.html", { waitUntil: "networkidle" });
  await expect(page.locator("#home-view")).toBeVisible();
  await expect(page.locator("#sso-entry")).toBeDisabled();
  const manifestResponse = await page.request.get("/public-asset-manifest.json");
  expect(manifestResponse.ok()).toBeTruthy();
  const publicManifest = await manifestResponse.json();
  expect(publicManifest.assets.length).toBeGreaterThan(10);
  for (const asset of publicManifest.assets) {
    const response = await page.request.get(asset);
    expect(response.status(), asset).toBe(200);
  }

  await page.locator(".bottom-nav .nav-item[data-view=\"syllabus-view\"]").click();
  await expect(page.locator("#syllabus-view")).toBeVisible();
  await expect(page.locator("#subject-list button").first()).toBeVisible({ timeout: 10000 });
  await expect(page.locator("#content-catalog")).toBeVisible();
  await expect(page.locator(".content-card").first()).toBeVisible({ timeout: 10000 });

  const search = page.locator("#subject-search");
  await search.fill("zzzz-no-match");
  await expect(page.locator("#subject-list button").first()).toBeHidden();
  await search.fill("");

  await page.locator("#subject-list button").first().click();
  await expect(page.locator("#topics-view")).toBeVisible();
  await expect(page.locator("#topics-list button").first()).toBeVisible({ timeout: 5000 });

  await page.locator("#topics-list button").first().click();
  await expect(page.locator("#lesson-view")).toBeVisible();
  await expect(page.locator("#quiz-btn")).toBeVisible();
  await page.locator("#quiz-btn").click();
  await expect(page.locator("#quiz-container")).toBeVisible();

  await page.locator("#back-to-topics").click();
  await expect(page.locator("#topics-view")).toBeVisible();

  await page.locator(".bottom-nav .nav-item[data-view=\"home-view\"]").click();
  await page.locator('[data-role-entry="student"]').click();
  await expect(page.locator("#workspace-view")).toBeVisible();
  await expect(page.locator("#sso-entry")).toBeDisabled();

  await page.getByRole("button", { name: /Back to home/i }).click();
  await page.locator(".bottom-nav .nav-item[data-view=\"syllabus-view\"]").click();
  await page.locator("#lite-mode-toggle").click();
  await expect(page.locator("body")).toHaveClass(/lite-mode/);

  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.locator("#public-status")).toContainText("Offline mode");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));

  expect(consoleErrors, consoleErrors.join("\n")).toEqual([]);
});
