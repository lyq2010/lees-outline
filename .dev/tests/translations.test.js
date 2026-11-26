import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { compile, hash, messages } from "../scripts/compile-translations.js";

const catalog = messages(
  readFileSync(new URL("../../po/zh_Hans/outline.po", import.meta.url), "utf8"),
);
test("Simplified Chinese catalog covers literal theme messages and printf placeholders", () => {
  for (const folder of [
    new URL("../src/resource/", import.meta.url),
    new URL("../../ucode/", import.meta.url),
  ]) {
    for (const name of readdirSync(folder, { recursive: true })) {
      if (!/\.(js|ut)$/.test(name)) continue;
      const text = readFileSync(
        new URL(name.replaceAll("\\", "/"), folder),
        "utf8",
      );
      for (const match of text.matchAll(
        /\b_\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g,
      )) {
        const key = Function(`return ${match[1]}`)();
        assert(catalog.has(key), `Missing Chinese message: ${key}`);
        assert.deepEqual(
          catalog.get(key).match(/%[sd]/g),
          key.match(/%[sd]/g),
          key,
        );
      }
    }
  }
});
test("LMO output uses LuCI's hash and sorted binary index", () => {
  assert.equal(hash("Accent"), 0x55237dcd);
  const data = compile(catalog),
    offset = data.readUInt32BE(data.length - 4);
  let previous = -1;
  for (let pos = offset; pos < data.length - 4; pos += 16) {
    const key = data.readUInt32BE(pos),
      start = data.readUInt32BE(pos + 8),
      length = data.readUInt32BE(pos + 12);
    assert(key > previous);
    previous = key;
    assert(start + length <= offset);
    if (key === hash("Accent"))
      assert.equal(data.subarray(start, start + length).toString(), "强调色");
  }
});

test("login markup has no untranslated prose or accessible labels", () => {
  const folder = new URL(
    "../../ucode/template/themes/outline/",
    import.meta.url,
  );
  const brands = new Set(["LuCI", "aemeath.eu"]);
  for (const name of readdirSync(folder).filter((name) =>
    name.endsWith(".ut"),
  )) {
    const markup = readFileSync(new URL(name, folder), "utf8")
      .replace(/\{#[\s\S]*?#\}/g, "")
      .replace(/\{%[\s\S]*?%\}/g, "")
      .replace(/\{\{[\s\S]*?\}\}/g, "")
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
    for (const [, raw] of markup.matchAll(/>([^<>]+)</g)) {
      const text = raw.trim();
      if (/[A-Za-z]/.test(text))
        assert(brands.has(text), `${name}: untranslated visible text: ${text}`);
    }
    for (const [, text] of markup.matchAll(
      /(?:aria-label|placeholder|title)="([^"]+)"/g,
    ))
      assert(!/[A-Za-z]/.test(text), `${name}: untranslated label: ${text}`);
  }
});

test("welcome tips and static redirect fallback have Chinese messages", () => {
  for (const key of [
    "Use the password of the router's root account.",
    "You'll stay signed in until you log out.",
    "Outline Theme",
  ]) {
    assert(catalog.has(key), `Missing welcome translation: ${key}`);
    assert(/[\u4e00-\u9fff]/.test(catalog.get(key)));
  }
  const root = readFileSync(
    new URL("../../root/www/outline.html", import.meta.url),
    "utf8",
  );
  assert(root.includes(JSON.stringify(catalog.get("Redirecting"))));
});
