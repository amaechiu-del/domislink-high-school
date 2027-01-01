const { test, expect } = require("@playwright/test");

test("hosted preview release gates", async ({ page, context, baseURL }) => {
  test.skip(!baseURL || !/^https:\/\//.test(baseURL), "Blocked: provide an authorized HTTPS preview URL via BASE_URL.");
  const consoleErrors = [];
  const failedRequests = [];
  const mixedContent = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("favicon")) consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    if (!request.url().includes("/api/llm")) failedRequests.push(request.url());
  });
  page.on("request", (request) => {
    if (request.url().startsWith("http://")) mixedContent.push(request.url());
  });

  await page.goto("/index.html", { waitUntil: "networkidle" });
  await expect(page.locator("#home-view")).toBeVisible();
  await expect(page.locator("#subject-search")).toBeVisible();
  await expect(page.locator("#sso-entry")).toBeDisabled();

  const serviceWorker = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return { supported: false };
    const registration = await navigator.serviceWorker.ready;
    const cacheNames = await caches.keys();
    return { supported: true, scope: registration.scope, cacheNames };
  });
  expect(serviceWorker.supported).toBe(true);
  expect(serviceWorker.scope).toContain(new URL(baseURL).origin);
  expect(serviceWorker.cacheNames.length).toBeGreaterThan(0);

  for (const asset of ["/index.html", "/style.css", "/app.js", "/manifest.json", "/syllabuses.json", "/quizzes.json", "/videos.json", "/icon.svg", "/service-worker.js"]) {
    const response = await page.request.get(new URL(asset, baseURL).toString());
    expect(response.status(), asset).toBe(200);
  }

  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("#home-view")).toBeVisible();
  await expect(page.locator("#subject-search")).toBeVisible();
  await context.setOffline(false);

  expect(mixedContent, mixedContent.join("\n")).toEqual([]);
  expect(failedRequests, failedRequests.join("\n")).toEqual([]);
  expect(consoleErrors, consoleErrors.join("\n")).toEqual([]);
});
