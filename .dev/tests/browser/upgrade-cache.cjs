/* Run with PLAYWRIGHT_MODULE, EDGE_PATH and UPGRADE_BASELINE_DIR.
 * Baseline files: header.ut and main.css from the previously installed theme.
 * UPGRADE_TARGET_DIR optionally supplies header.ut/main.css from a built package.
 * No router access, package installation or third-party network requests.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const root = path.resolve(__dirname, "../../..");
const baseline = process.env.UPGRADE_BASELINE_DIR;
const target = process.env.UPGRADE_TARGET_DIR;
const output = process.env.TEST_OUTPUT_DIR || baseline;
const oldHeader = fs.readFileSync(path.join(baseline, "header.ut"), "utf8");
const oldCss = fs.readFileSync(path.join(baseline, "main.css"));
const newHeader = fs.readFileSync(
  target
    ? path.join(target, "header.ut")
    : path.join(root, "ucode/template/themes/outline/header.ut"),
  "utf8",
);
const newCss = fs.readFileSync(
  target
    ? path.join(target, "main.css")
    : path.join(root, "htdocs/luci-static/outline/main.css"),
);
const version = fs
  .readFileSync(path.join(root, "Makefile"), "utf8")
  .match(/^PKG_VERSION:=(.+)$/m)[1];
// SDK builds normalize timestamps. Match that condition across the upgrade.
const mtime = 1777933845;
function cssKey(header, version) {
  const code = header.replaceAll("{# PKG_VERSION #}", version);
  const asset = code.match(/const asset_version = [^;]+;/)?.[0] || "";
  const css = code.match(/const css_v = [^;]+;/)[0];
  return new Function(
    "stat",
    "media",
    "css_file",
    asset + css + "; return css_v;",
  )(() => ({ mtime }), "/luci-static/outline", "main.css");
}
function html(upgraded, style, dark) {
  const sidebar = `<aside id="sidebar"></aside>`;
  const main = `<div id="main-wrapper"><div class="content-card"><div class="card-header">GL-MT6000</div><div id="maincontent"><h2>状态</h2><div id="view"><div class="cbi-map"><h3>系统</h3><div class="cbi-section"><div class="cbi-value"><label class="cbi-value-title">主机名</label><div class="cbi-value-field">GL-MT6000</div></div><div class="cbi-value"><label class="cbi-value-title">型号</label><div class="cbi-value-field">GL.iNet GL-MT6000</div></div></div></div></div></div></div></div>`;
  const header = upgraded ? newHeader : oldHeader;
  const shell = header.includes('id="outline-shell"');
  return `<!doctype html><html data-nav="${["pills", "bar"].includes(style) ? "navbar" : "sidebar"}" data-nav-style="${style}" data-darkmode="${dark}"><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/main.css?v=${cssKey(header, upgraded ? version : "1.5.0")}"></head><body data-page="admin-status-overview">${shell ? `<div id="outline-shell">${sidebar}${main}</div>` : sidebar + main}</body></html>`;
}
(async () => {
  let upgraded = false,
    style = "pills",
    dark = true,
    cssRequests = 0;
  const server = http.createServer((req, res) => {
    if (req.url.startsWith("/main.css?")) {
      cssRequests++;
      res.writeHead(200, {
        "Content-Type": "text/css",
        "Last-Modified": new Date(mtime * 1000).toUTCString(),
      });
      res.end(upgraded ? newCss : oldCss);
    } else if (req.url.startsWith("/page")) {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(html(upgraded, style, dark));
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH,
    headless: true,
  });
  const results = [];
  try {
    for (const width of [3840, 1440, 390]) {
      for (const mode of [false, true]) {
        for (const nav of ["pills", "bar", "docked", "floating", "inset"]) {
          style = nav;
          dark = mode;
          upgraded = false;
          cssRequests = 0;
          const context = await browser.newContext({
            viewport: { width, height: 1000 },
          });
          try {
            const page = await context.newPage();
            await page.goto(origin + "/page?old", { waitUntil: "load" });
            const before = await page.locator("#main-wrapper").boundingBox();
            assert(before.width > width * 0.4);
            upgraded = true;
            // Navigation preserves the browser's real HTTP cache.
            await page.goto(origin + "/page?upgraded", { waitUntil: "load" });
            const after = await page.locator("#main-wrapper").boundingBox();
            const result = {
              width,
              dark,
              style,
              before: before.width,
              after: after.width,
              cssRequests,
            };
            results.push(result);
            if (after.width < width * 0.4) {
              await page.screenshot({
                path: path.join(output, "upgrade-collapsed.png"),
              });
            }
            assert(after.width > width * 0.4, JSON.stringify(result));
            assert.equal(
              after.width,
              before.width,
              "Core page width matches the upstream layout",
            );
            assert.equal(
              cssRequests,
              2,
              "Upgraded page must fetch its matching CSS",
            );
          } finally {
            await context.close();
          }
        }
      }
    }
    console.log(
      `PASS: ${results.length} cached upgrades, fixed SDK timestamps, no forced reload or cache clearing`,
    );
  } finally {
    fs.writeFileSync(
      path.join(output, "upgrade-cache-results.json"),
      JSON.stringify(results, null, 2),
    );
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
