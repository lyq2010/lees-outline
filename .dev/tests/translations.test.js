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
