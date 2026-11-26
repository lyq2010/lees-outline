/* Singular LuCI LMO catalog writer. Format and SuperFastHash are compatible
 * with OpenWrt LuCI po2lmo (Apache-2.0, Jo-Philipp Wich, 2009-2012).
 * SuperFastHash: Copyright 2004-2008 Paul Hsieh.
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function hash(text) {
  const data = Buffer.from(text);
  let h = data.length,
    offset = 0;
  const add = (n) => {
    h = (h + n) >>> 0;
  };
  while (offset + 4 <= data.length) {
    add(data.readUInt16LE(offset));
    const tmp = (data.readUInt16LE(offset + 2) << 11) ^ h;
    h = ((h << 16) ^ tmp) >>> 0;
    add(h >>> 11);
    offset += 4;
  }
  const rem = data.length - offset;
  if (rem === 3) {
    add(data.readUInt16LE(offset));
    h ^= h << 16;
    h ^= data.readInt8(offset + 2) << 18;
    h >>>= 0;
    add(h >>> 11);
  }
  if (rem === 2) {
    add(data.readUInt16LE(offset));
    h ^= h << 11;
    h >>>= 0;
    add(h >>> 17);
  }
  if (rem === 1) {
    add(data.readInt8(offset));
    h ^= h << 10;
    h >>>= 0;
    add(h >>> 1);
  }
  h ^= h << 3;
  h >>>= 0;
  add(h >>> 5);
  h ^= h << 4;
  h >>>= 0;
  add(h >>> 17);
  h ^= h << 25;
  h >>>= 0;
  add(h >>> 6);
  return h;
}

export function messages(po) {
  const result = new Map();
  let key = "",
    value = "",
    field = "";
  const flush = () => {
    if (key) {
      if (!value) throw Error(`Missing translation: ${key}`);
      result.set(key, value);
    }
    key = value = "";
  };
  for (const line of po.split(/\r?\n/)) {
    if (/^msgid_plural|^msgctxt|^msgstr\[/.test(line))
      throw Error("This theme catalog uses singular messages only");
    const match = line.match(/^(msgid|msgstr) (".*")$/);
    if (match) {
      if (match[1] === "msgid") {
        flush();
        key = JSON.parse(match[2]);
        field = "key";
      } else {
        value = JSON.parse(match[2]);
        field = "value";
      }
    } else if (line.startsWith('"')) {
      if (field === "key") key += JSON.parse(line);
      else value += JSON.parse(line);
    }
  }
  flush();
  return result;
}

export function compile(catalog) {
  const payload = [],
    entries = [];
  let offset = 0;
  for (const [key, text] of catalog) {
    if (key === text) continue;
    const data = Buffer.from(text),
      padded = Buffer.alloc((data.length + 3) & ~3);
    data.copy(padded);
    payload.push(padded);
    entries.push({ key: hash(key), offset, length: data.length });
    offset += padded.length;
  }
  const index = Buffer.alloc(entries.length * 16 + 4);
  entries
    .sort((a, b) => a.key - b.key)
    .forEach((entry, i) => {
      index.writeUInt32BE(entry.key, i * 16);
      index.writeUInt32BE(entry.offset, i * 16 + 8);
      index.writeUInt32BE(entry.length, i * 16 + 12);
    });
  index.writeUInt32BE(offset, index.length - 4);
  return Buffer.concat([...payload, index]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = new URL("../../po/zh_Hans/outline.po", import.meta.url);
  const output = new URL(
    "../../root/usr/lib/lua/luci/i18n/outline.zh-cn.lmo",
    import.meta.url,
  );
  const catalog = messages(readFileSync(source, "utf8"));
  mkdirSync(new URL(".", output), { recursive: true });
  writeFileSync(output, compile(catalog));
  console.log(`Compiled ${catalog.size} Simplified Chinese messages`);
}
