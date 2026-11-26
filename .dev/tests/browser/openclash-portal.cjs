/* Actual OpenClash markup, controller and CM6; fixture read/save endpoints.
 * OPENCLASH_SOURCE points to a checkout, not a required runtime version.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const root = path.resolve(__dirname, "../../..");
const oc = path.join(process.env.OPENCLASH_SOURCE, "luci-app-openclash");
const output = process.env.TEST_OUTPUT_DIR;
const assets =
  process.env.THEME_STATIC_DIR || path.join(root, "htdocs/luci-static");
const translate = (text) =>
  text
    .replace(/<%:([\s\S]*?)%>/g, (_, text) => text.replace(/'/g, "\\'"))
    .replace(/<%=[\s\S]*?%>/g, "en");
const editor = translate(
  fs.readFileSync(
    path.join(oc, "luasrc/view/openclash/config_edit.htm"),
    "utf8",
  ),
);
let yaml = "mixed-port: 7890\nmode: rule\n";
let saved = 0;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const end = (type, data) => {
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  };
  if (url.pathname.endsWith("/config_file_read"))
    return end("text/plain", yaml);
  if (url.pathname.endsWith("/config_file_save")) {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const body = Buffer.concat(chunks).toString();
      yaml = body.slice(
        body.indexOf("\r\n\r\n") + 4,
        body.lastIndexOf("\r\n--"),
      );
      saved++;
      end("application/json", JSON.stringify({ status: "success" }));
    });
    return;
  }
  if (url.pathname === "/page") {
    const style = url.searchParams.get("style") || "pills";
    const dark = url.searchParams.get("dark") || "false";
    const patch = url.searchParams.get("patch") !== "0";
    return end(
      "text/html; charset=utf-8",
      `<!doctype html><html data-nav="${["pills", "bar"].includes(style) ? "navbar" : "sidebar"}" data-nav-style="${style}" data-darkmode="${dark}"><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/luci-static/outline/main.css"><link rel="stylesheet" href="/luci-static/resources/openclash/css/oc-common.css"><link rel="stylesheet" href="/luci-static/resources/openclash/css/oc-config-edit.css">${patch ? '<link rel="stylesheet" href="/luci-static/outline/patches/admin-services-openclash.css">' : ""}</head><body data-page="admin-services-openclash-client"><aside id="sidebar"></aside><div id="main-wrapper"><div class="content-card"><div class="card-header">OpenClash</div><div id="maincontent"><div id="view"><h2>OpenClash</h2><button id="fixture-open">Edit YAML</button>${editor}</div></div></div></div><script src="/controller.js"></script><script>document.getElementById('fixture-open').onclick=function(){ConfigEditor.show('/etc/openclash/config/fixture.yaml');};</script></body></html>`,
    );
  }
  let file;
  if (url.pathname === "/controller.js")
    file = path.join(
      oc,
      "root/www/luci-static/resources/openclash/js/config_edit.js",
    );
  else if (
    url.pathname.endsWith("/translate_js") &&
    url.searchParams.get("f") === "common"
  )
    file = path.join(
      oc,
      "root/www/luci-static/resources/openclash/js/common.js",
    );
  else if (url.pathname.startsWith("/luci-static/resources/openclash/"))
    file = path.join(oc, "root/www", url.pathname.slice(1));
  else if (url.pathname.startsWith("/luci-static/"))
    file = path.join(assets, url.pathname.slice("/luci-static/".length));
  if (file && fs.existsSync(file)) {
    const ext = path.extname(file);
    return end(
      ext === ".css"
        ? "text/css"
        : ext === ".js"
          ? "application/javascript"
          : "application/octet-stream",
      ext === ".js"
        ? translate(fs.readFileSync(file, "utf8"))
        : fs.readFileSync(file),
    );
  }
  res.writeHead(404);
  res.end();
});
(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH,
    headless: true,
  });
  const results = { cases: [], errors: [] };
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on("pageerror", (error) => results.errors.push(error.stack));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(origin + "/page?patch=0", { waitUntil: "load" });
    await page.waitForFunction(() => window.ConfigEditor?.overlay);
    const broken = (await page.locator("#main-wrapper").boundingBox()).width;
    assert(
      broken < 100,
      "The unchanged upstream flex layout reproduces the portal regression",
    );
    results.unpatchedWidth = broken;
    for (const width of [390, 1440, 3840]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const dark of [false, true]) {
        for (const style of ["docked", "floating", "inset", "pills", "bar"]) {
          await page.goto(`${origin}/page?style=${style}&dark=${dark}`, {
            waitUntil: "load",
          });
          const before = await page.locator("#main-wrapper").boundingBox();
          assert(
            before.width > width * 0.4,
            JSON.stringify({ width, dark, style, before }),
          );
          for (let i = 0; i < 5; i++) {
            await page.click("#fixture-open");
            await page.waitForFunction(
              () => ConfigEditor.editorInstance?.state.doc.length > 0,
            );
            const modal = await page
              .locator("#config-editor-model")
              .boundingBox();
            assert(
              modal.width > Math.min(width * 0.4, 800),
              JSON.stringify({ width, dark, style, modal }),
            );
            assert(modal.x >= 0 && modal.x + modal.width <= width + 1);
            assert.equal(
              (await page.locator("#main-wrapper").boundingBox()).width,
              before.width,
            );
            await page.click("#config-editor-close");
            await page.waitForFunction(
              () => !ConfigEditor.overlay.classList.contains("show"),
            );
            assert.equal(
              (await page.locator("#main-wrapper").boundingBox()).width,
              before.width,
            );
          }
          await page.click("#fixture-open");
          await page.waitForFunction(
            () => ConfigEditor.editorInstance?.state.doc.length > 0,
          );
          const marker = `# saved-${width}-${dark}-${style}`;
          await page.evaluate((marker) => {
            const view = ConfigEditor.editorInstance;
            view.dispatch({
              changes: { from: view.state.doc.length, insert: marker + "\n" },
            });
          }, marker);
          const response = page.waitForResponse((r) =>
            r.url().includes("config_file_save"),
          );
          await page.click("#config-editor-save");
          assert.equal((await response).status(), 200);
          await page.waitForFunction(() => !ConfigEditor.isModified);
          assert(yaml.includes(marker));
          await page.click("#config-editor-close");
          await page.waitForFunction(
            () => !ConfigEditor.overlay.classList.contains("show"),
          );
          assert.equal(
            (await page.locator("#main-wrapper").boundingBox()).width,
            before.width,
          );
          results.cases.push({ width, dark, style, cycles: 5, save: "passed" });
        }
      }
    }
    results.saves = saved;
    assert.deepEqual(results.errors, []);
    console.log(
      `PASS: ${results.cases.length} cases, 150 editor cycles, ${saved} saves; actual controller and CM6, fixture backend`,
    );
    await context.close();
  } finally {
    fs.writeFileSync(
      path.join(output, "openclash-portal-results.json"),
      JSON.stringify(results, null, 2),
    );
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
