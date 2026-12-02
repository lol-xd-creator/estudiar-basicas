// El lector de .zip de importar.js (sin dependencias, con DecompressionStream).
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync, crc32 } from "node:zlib";

const { unzip } = await import("../public/js/importar.js");

// Arma un .zip simple (sin carpetas) con archivos comprimidos o guardados.
function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data, store } of entries) {
    const raw = Buffer.from(data);
    const body = store ? raw : deflateRawSync(raw);
    const nameB = Buffer.from(name, "utf8");
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(store ? 0 : 8, 8);
    local.writeUInt32LE(crc32(raw), 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameB.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(store ? 0 : 8, 10);
    central.writeUInt32LE(crc32(raw), 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameB.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameB, body);
    centrals.push(central, nameB);
    offset += 30 + nameB.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  const buf = Buffer.concat([...locals, cd, end]);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
}

test("lee un .zip con archivos comprimidos, guardados y un .zip adentro", async () => {
  const inner = zip([{ name: "Parte 2/b.md", data: "# B\n" }]);
  const files = await unzip(
    zip([
      { name: "Export/Página ñ.md", data: "# Página ñ\n\ntexto" },
      { name: "Export/img.png", data: "PNG", store: true },
      { name: "Export/Part-2.zip", data: Buffer.from(inner), store: true },
    ]),
  );
  const byPath = Object.fromEntries(await Promise.all(files.map(async (f) => [f.path, await f.blob.text()])));
  assert.deepEqual(Object.keys(byPath).sort(), ["Export/Página ñ.md", "Export/img.png", "Parte 2/b.md"].sort());
  assert.equal(byPath["Export/Página ñ.md"], "# Página ñ\n\ntexto");
  assert.equal(byPath["Parte 2/b.md"], "# B\n");
});
