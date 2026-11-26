const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const origin = "http://127.0.0.1:28080";
const output = process.env.TEST_OUTPUT_DIR || __dirname + "/round2";
const session = output + "/vm-session.json";
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH,
    headless: true,
  });
  const result = {};
  try {
    const context = await browser.newContext({
      storageState: session,
      viewport: { width: 1440, height: 900 },
    });
    let scripts = 0,
      slowStatus = false;
    const errors = [];
    await context.route("**/*", async (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== "127.0.0.1") return route.abort();
      if (u.searchParams.get("f") === "config_edit") {
        scripts++;
        await new Promise((r) => setTimeout(r, 2600));
      }
      if (slowStatus && u.pathname.endsWith("/openclash/status")) {
        slowStatus = false;
        await new Promise((r) => setTimeout(r, 5600));
      }
      return route.continue().catch(() => {});
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.stack));
    await page.goto(origin + "/cgi-bin/luci/admin/services/openclash/client", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForFunction(() =>
      document
        .getElementById("current-config-name")
        ?.textContent.includes("outline-regression"),
    );
    await page.click("#edit_config");
    await page.waitForFunction(() => window.ConfigEditor?.editorInstance);
    await page.evaluate(() => (window.__controller = ConfigEditor));
    await page.waitForTimeout(3000);
    assert.equal(scripts, 1);
    assert.equal(
      await page.evaluate(() => ConfigEditor === window.__controller),
      true,
    );
    assert(await page.evaluate(() => !!ConfigEditor.editorInstance));
    await page.click("#config-editor-close");
    result.slowLazyScript = "passed: one execution after a 2.6s delay";
    slowStatus = true;
    await page.waitForSelector('[data-indicator="outline-poll-delay"]', {
      timeout: 25000,
    });
    await page.waitForSelector('[data-indicator="outline-poll-delay"]', {
      state: "detached",
      timeout: 25000,
    });
    assert.deepEqual(errors, []);
    result.pollTimeout =
      "passed: visible retry status then automatic recovery, no unhandled rejection";
    await context.close();
    const retry = await browser.newContext({
      storageState: session,
      viewport: { width: 1440, height: 900 },
    });
    let attempts = 0;
    await retry.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") return route.abort();
      if (url.searchParams.get("f") === "config_edit" && ++attempts === 1)
        return route.fulfill({ status: 503, body: "Injected script failure" });
      return route.continue();
    });
    const retryPage = await retry.newPage();
    await retryPage.goto(
      origin + "/cgi-bin/luci/admin/services/openclash/client",
      { waitUntil: "domcontentloaded" },
    );
    await retryPage.waitForFunction(() =>
      document
        .getElementById("current-config-name")
        ?.textContent.includes("outline-regression"),
    );
    await retryPage.click("#edit_config");
    await retryPage.waitForFunction(() => window.ConfigEditor?.editorInstance);
    assert.equal(attempts, 2);
    await retryPage.click("#config-editor-close");
    await retry.close();
    result.failedScriptRetry = "passed: real 503 failure retried successfully";
    const chinese = await browser.newContext({
      locale: "zh-CN",
      viewport: { width: 1440, height: 900 },
    });
    const zhPage = await chinese.newPage();
    const loginErrors = [],
      rpc = [];
    await chinese.route("**/*", (r) =>
      new URL(r.request().url()).hostname === "127.0.0.1"
        ? r.continue()
        : r.abort(),
    );
    zhPage.on("pageerror", (e) => loginErrors.push(e.message));
    zhPage.on("request", (r) => {
      if (r.url().includes("/ubus")) rpc.push(r.url());
    });
    await zhPage.goto(origin + "/cgi-bin/luci/", {
      waitUntil: "domcontentloaded",
    });
    await zhPage.waitForSelector("#auth-form");
    await zhPage.waitForTimeout(600);
    assert(
      (await zhPage.locator("#auth-title").textContent()).includes("欢迎使用"),
    );
    assert.equal(await zhPage.evaluate(() => typeof window.L), "undefined");
    assert.deepEqual(rpc, []);
    assert.deepEqual(loginErrors, []);
    await zhPage.locator("button[type=submit]").click();
    await zhPage.waitForSelector("#maincontent");
    await zhPage.goto(origin + "/cgi-bin/luci/admin/system/system", {
      waitUntil: "domcontentloaded",
    });
    await zhPage.waitForFunction(
      () => L.loaded && !!document.querySelector('#view [data-tab="language"]'),
    );
    await zhPage.locator('.cbi-tabmenu li[data-tab="language"] a').click();
    await zhPage.waitForSelector(".ot-embed", { state: "visible" });
    const settings = await zhPage.locator(".ot-embed").innerText();
    for (const label of [
      "视觉样式",
      "顶部导航",
      "侧边栏",
      "品牌外观",
      "请手动安装经过核验的本地安装包。",
    ])
      assert(settings.includes(label), label);
    assert(
      !/Check for updates|Automatic updates|检查更新|自动更新/.test(settings),
    );
    result.chinese =
      "passed: native LuCI catalog, Chinese login and theme settings";
    result.login = "passed: no unauthenticated RPC preloads";
    await zhPage.screenshot({ path: output + "/chinese-settings.png" });
    await chinese.close();
  } finally {
    fs.writeFileSync(
      output + "/faults-i18n-results.json",
      JSON.stringify(result, null, 2),
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
