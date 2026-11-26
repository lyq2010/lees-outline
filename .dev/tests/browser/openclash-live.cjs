const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const origin = process.env.LUCI_URL || "http://127.0.0.1:28080";
const output = process.env.TEST_OUTPUT_DIR || __dirname;
const results = {
  matrix: [],
  pages: [],
  errors: [],
  blockedExternal: new Set(),
};
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH,
    headless: true,
  });
  try {
    const context = await browser.newContext({
      storageState: output + "/vm-session.json",
      viewport: { width: 1440, height: 900 },
    });
    await context.route("**/*", (route) => {
      const host = new URL(route.request().url()).hostname;
      if (host === new URL(origin).hostname) return route.continue();
      results.blockedExternal.add(host);
      return route.abort();
    });
    const page = await context.newPage();
    page.on("response", (r) => {
      if (r.status() >= 400 && r.url().includes("config"))
        console.log("CONFIG_HTTP", r.status(), r.url());
    });
    page.on("pageerror", (e) =>
      results.errors.push({ url: page.url(), error: e.stack }),
    );
    await page.goto(origin + "/cgi-bin/luci/admin/services/openclash/client", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForFunction(
      () =>
        document
          .getElementById("current-config-name")
          ?.textContent.includes("outline-regression.yaml"),
      { timeout: 30000 },
    );
    await page.evaluate(() => {
      window.__regressionMain = document.getElementById("maincontent");
      window.__regressionToken = Math.random();
    });
    const token = await page.evaluate(() => window.__regressionToken);
    const mainState = () =>
      page.evaluate(() => {
        const main = document.getElementById("main-wrapper"),
          r = main.getBoundingClientRect(),
          s = getComputedStyle(main);
        return {
          width: r.width,
          height: r.height,
          display: s.display,
          visibility: s.visibility,
          bodyOverflow: document.body.style.overflow,
        };
      });
    const open = async () => {
      const loaded = page.waitForResponse(
        (r) =>
          r.url().includes("/config_file_read?config_file=") &&
          r.status() === 200,
      );
      await page.click("#edit_config");
      await (await loaded).finished();
      try {
        await page.waitForFunction(
          () => window.ConfigEditor?.editorInstance?.state?.doc?.length > 0,
        );
      } catch (error) {
        console.log(
          "OPEN_FAILURE",
          await page.evaluate(() => ({
            editor: typeof ConfigEditor,
            cm6: typeof CM6,
            file: window.ConfigEditor?.currentConfigFile,
            body: document.querySelector("#config-editor-overlay")?.innerText,
          })),
        );
        throw error;
      }
      assert.equal(
        await page
          .locator("#config-editor-overlay")
          .evaluate((e) => getComputedStyle(e).display),
        "flex",
      );
    };
    for (const width of process.env.QUICK ? [1440] : [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const dark of process.env.QUICK ? [false] : [false, true])
        for (const style of process.env.QUICK
          ? ["bar"]
          : ["docked", "floating", "inset", "pills", "bar"]) {
          await page.evaluate(
            ({ dark, style }) => {
              document.documentElement.setAttribute(
                "data-darkmode",
                String(dark),
              );
              document.documentElement.setAttribute(
                "data-nav",
                ["pills", "bar"].includes(style) ? "navbar" : "sidebar",
              );
              document.documentElement.setAttribute("data-nav-style", style);
            },
            { dark, style },
          );
          const before = await mainState();
          assert(before.width > width * 0.4, JSON.stringify(before));
          for (let repeat = 0; repeat < 5; repeat++) {
            await open();
            await page.click("#config-editor-close");
            assert.equal(
              await page
                .locator("#config-editor-overlay")
                .evaluate((e) => getComputedStyle(e).display),
              "none",
            );
            assert.deepEqual(await mainState(), before);
            assert.equal(
              await page.evaluate(
                () =>
                  window.__regressionMain ===
                  document.getElementById("maincontent"),
              ),
              true,
            );
            assert.equal(
              await page.evaluate(() => document.activeElement.id),
              "edit_config",
            );
          }
          results.matrix.push({ width, dark, style, cycles: 5, state: before });
          console.log(
            "PASS",
            width,
            dark ? "dark" : "light",
            style,
            "5 open/close cycles",
          );
          if (width === 1440 && style === "bar")
            await page.screenshot({
              path: output + `/fixed-${dark ? "dark" : "light"}-closed.png`,
            });
        }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await open();
    const marker = "# outline-regression-saved-" + Date.now();
    await page.evaluate((marker) => {
      const view = ConfigEditor.editorInstance;
      view.dispatch({
        changes: { from: view.state.doc.length, insert: "\n" + marker + "\n" },
      });
    }, marker);
    await page.waitForFunction(() => ConfigEditor.isModified);
    console.log(
      "SAVE_STATE",
      await page.evaluate(() => ({
        modified: ConfigEditor.isModified,
        mode: ConfigEditor.currentViewMode,
        file: ConfigEditor.currentConfigFile,
        disabled: document.getElementById("config-editor-save").disabled,
      })),
    );
    let saved;
    try {
      [saved] = await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().includes("/config_file_save?") &&
            r.request().method() === "POST",
        ),
        page.click("#config-editor-save", { timeout: 5000 }),
      ]);
    } catch (error) {
      console.log(
        "SAVE_FAILED_STATE",
        await page.evaluate(() => ({
          modified: ConfigEditor.isModified,
          mode: ConfigEditor.currentViewMode,
          file: ConfigEditor.currentConfigFile,
          disabled: document.getElementById("config-editor-save").disabled,
          editor: !!ConfigEditor.editorInstance,
        })),
      );
      throw error;
    }
    if (saved.status() !== 200)
      console.log("SAVE_FAILURE", saved.status(), await saved.text());
    assert.equal(saved.status(), 200);
    assert.equal((await saved.json()).status, "success");
    await page.waitForFunction(() => !ConfigEditor.isModified);
    await page.click("#config-editor-close");
    const savedFile = await page.evaluate(async () => {
      const r = await fetch(
        "/cgi-bin/luci/admin/services/openclash/config_file_read?config_file=" +
          encodeURIComponent("/etc/openclash/config/outline-regression.yaml"),
      );
      return { status: r.status, body: await r.text() };
    });
    assert.equal(savedFile.status, 200);
    assert(savedFile.body.includes(marker));
    assert.equal(await page.evaluate(() => window.__regressionToken), token);
    results.save = { status: "passed", realBackend: true, marker };
    console.log("PASS actual YAML save and close, no reload");
    for (const route of [
      "admin/status/overview",
      "admin/system/system",
      "admin/network/network",
      "admin/services/openclash/config",
      "admin/services/openclash/client",
    ]) {
      console.log("CHECK PAGE", route);
      await page.goto(origin + "/cgi-bin/luci/" + route, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector("#maincontent");
      if (!route.includes("openclash"))
        await page.waitForFunction(
          () =>
            L.loaded &&
            document.querySelector("#view") &&
            !document.querySelector("#view > .spinning"),
        );
      await page.waitForTimeout(750);
      assert((await mainState()).width > 1000);
      await page.evaluate(async () => {
        const ui = await L.require("ui");
        ui.showModal("Regression dialog", [
          E(
            "button",
            { id: "regression-dismiss", click: ui.hideModal },
            "Close",
          ),
        ]);
      });
      await page.click("#regression-dismiss");
      await page.waitForFunction(
        () => !document.body.classList.contains("modal-overlay-active"),
      );
      assert.equal(await page.locator("body > #modal_overlay").count(), 1);
      results.pages.push({ route, modal: "passed" });
      console.log("PASS page and LuCI modal", route);
    }
    assert.deepEqual(results.errors, [], "No unhandled browser exceptions");
    results.status = "passed";
  } finally {
    results.blockedExternal = [...results.blockedExternal];
    fs.writeFileSync(
      output + "/regression-live-results.json",
      JSON.stringify(results, null, 2),
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
