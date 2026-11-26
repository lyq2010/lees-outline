import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

test("CSS cache identity changes across releases with identical SDK timestamps", () => {
  const header = readFileSync(
    new URL("../../ucode/template/themes/outline/header.ut", import.meta.url),
    "utf8",
  );
  function key(version, mtime) {
    const statement = header
      .replaceAll("{# PKG_VERSION #}", version)
      .match(/const css_v = [^;]+;/)[0];
    return new Function(
      "stat",
      "media",
      "css_file",
      statement + "; return css_v;",
    )(() => ({ mtime }), "/luci-static/outline", "main.css");
  }
  assert.notEqual(key("2.0.0", 1777933845), key("2.0.1", 1777933845));
  assert.notEqual(key("2.0.1", 1777933845), key("2.0.1", 1777933846));
});

test("native tab panes are initialized without claiming app-owned buttons", () => {
  let listener;
  const groups = [];
  const tabs = {
    initTabGroup(panes) {
      groups.push(panes);
    },
  };
  const context = {
    window: { L: { ui: { tabs } } },
    document: {
      addEventListener(name, fn, capture) {
        assert.equal(name, "luci-loaded");
        assert.equal(capture, true);
        listener = fn;
      },
    },
  };
  vm.runInNewContext(
    readFileSync(
      new URL("../src/resource/compat-outline.js", import.meta.url),
      "utf8",
    ),
    context,
  );
  listener();
  listener();
  const native = { hasAttribute: (name) => name === "data-tab-title" };
  const button = { hasAttribute: () => false };
  tabs.initTabGroup([button]);
  tabs.initTabGroup([native]);
  tabs.initTabGroup([button, native]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0][0], native);
  assert.equal(groups[1].length, 1);
});

function loader() {
  const requests = [];
  const listeners = {};
  const window = {
    ocScriptState: {},
    ocRequireScript(url, cb) {
      this.ocScriptState[url] = 1;
      requests.push({ url, cb });
    },
  };
  const context = {
    window,
    URL,
    location: { href: "http://router/cgi-bin/luci/" },
    Map,
    document: {
      readyState: "complete",
      removeEventListener() {},
      addEventListener(name, cb) {
        listeners[name] = cb;
      },
    },
  };
  vm.runInNewContext(
    readFileSync(
      new URL(
        "../src/resource/patches/admin-services-openclash.js",
        import.meta.url,
      ),
      "utf8",
    ),
    context,
  );
  return {
    window,
    requests,
    finish(index, ok) {
      const r = requests[index];
      window.ocScriptState[r.url] = ok ? 2 : 0;
      r.cb();
    },
  };
}

test("an in-flight cache-busted retry evaluates a lazy controller once", () => {
  const l = loader();
  let callbacks = 0;
  l.window.ocRequireScript("/script?f=editor&v=release", () => callbacks++);
  l.window.ocRequireScript(
    "/script?f=editor&v=release&ocbust=42",
    () => callbacks++,
  );
  assert.equal(l.requests.length, 1);
  l.finish(0, true);
  assert.equal(callbacks, 2);
  l.window.ocRequireScript("/script?f=editor&v=new-release", () => callbacks++);
  assert.equal(l.requests.length, 2);
});

test("an actual failure still runs the requested cache-busted retry", () => {
  const l = loader();
  let callbacks = 0;
  l.window.ocRequireScript("/script?f=editor", () => callbacks++);
  l.window.ocRequireScript("/script?f=editor&ocbust=42", () => callbacks++);
  l.finish(0, false);
  assert.equal(l.requests.length, 2);
  assert.equal(callbacks, 0);
  l.finish(1, true);
  assert.equal(callbacks, 2);
});

test("poll timeouts report a retry, recover and preserve stop/unmount identity", async () => {
  let fail = true,
    visible = false;
  const fn = () =>
    fail
      ? Promise.reject(new Error("XHR request timed out"))
      : Promise.resolve("recovered");
  const entry = { fn };
  const poll = {
    queue: [entry],
    remove(fn) {
      return this.queue[0]?.fn === fn;
    },
  };
  const window = {
    L: {
      Poll: poll,
      ui: {
        showIndicator() {
          visible = true;
        },
        hideIndicator() {
          visible = false;
        },
      },
    },
  };
  const context = {
    window,
    URL,
    Map,
    Set,
    Promise,
    _: (s) => s,
    location: { href: "http://router/" },
    document: { readyState: "complete", removeEventListener() {} },
  };
  vm.runInNewContext(
    readFileSync(
      new URL(
        "../src/resource/patches/admin-services-openclash.js",
        import.meta.url,
      ),
      "utf8",
    ),
    context,
  );
  await entry.fn();
  assert.equal(visible, true);
  assert.equal(poll.remove(fn), true);
  fail = false;
  assert.equal(await entry.fn(), "recovered");
  assert.equal(visible, false);
  window.luciPatches["admin-services-openclash"].unmount();
  assert.equal(entry.fn, fn);
});
