// Pruebas del material del curso (contenido/curso y el apunte de
// contenido/python): que cada [[link]] y cada [[link#sección]] apunte a una
// nota y a un título ## o ### que existen, que las notas tengan su ficha y
// que los exámenes y las cajas estén bien cerrados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import markdownit from "markdown-it";

globalThis.window = { markdownit };
globalThis.document = { addEventListener() {} };
const { headingId, renderNote } = await import("../public/js/render.js");
const { parseMeta } = await import("../public/js/meta.js");

// contenido/ es privado (no está en git): sin él, estas pruebas se saltean.
const DIRS = ["../contenido/curso/notas/", "../contenido/python/notas/"].map((d) => new URL(d, import.meta.url)).filter((d) => existsSync(d));
const SKIP = { skip: DIRS.length < 2 && "falta contenido/curso o contenido/python (es privado, no está en git)" };
const notas = DIRS.flatMap((dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const text = readFileSync(new URL(f, dir), "utf8").replace(/\r\n/g, "\n");
      const [, title, body] = text.match(/^# (.*)\n+([\s\S]*)$/);
      return { file: f, title, body };
    }),
);
// Títulos ## y ### de cada nota, fuera de los bloques de código.
const secciones = (body) => {
  const out = new Set();
  let fence = false;
  for (const l of body.split("\n")) {
    if (/^\s*```/.test(l)) fence = !fence;
    else if (!fence && /^#{2,3} /.test(l)) out.add(headingId(l.replace(/^#+ /, "")));
  }
  return out;
};
const porTitulo = new Map(notas.map((n) => [n.title, secciones(n.body)]));

test("cada [[link]] del curso apunta a una nota y a una sección que existen", SKIP, () => {
  const rotos = [];
  for (const n of notas) {
    const sinCodigo = n.body.replace(/^\s*```[\s\S]*?^\s*```/gm, "");
    for (const [, inner] of sinCodigo.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
      const [target] = inner.split("|");
      const [title, section] = target.split("#").map((s) => s.trim());
      if (!porTitulo.has(title)) rotos.push(`${n.file}: no existe la nota «${title}»`);
      else if (section && !porTitulo.get(title).has(headingId(section))) rotos.push(`${n.file}: «${title}» no tiene la sección «${section}»`);
    }
  }
  assert.deepEqual([...new Set(rotos)], []);
});

test("los títulos del curso no se repiten", SKIP, () => {
  const vistos = notas.map((n) => n.title);
  assert.deepEqual(vistos.filter((t, i) => vistos.indexOf(t) !== i), []);
});

test("las notas del curso tienen ficha con tipo y mes, salvo la plantilla", SKIP, () => {
  const delCurso = new Set(readdirSync(DIRS[0]));
  for (const n of notas.filter((n) => delCurso.has(n.file) && !n.file.startsWith("61-"))) {
    const { meta } = parseMeta(n.body);
    assert.ok(meta?.tipo, `${n.file} no tiene tipo`);
    assert.ok(meta?.mes >= 1 && meta.mes <= 6, `${n.file}: mes fuera de 1..6`);
  }
});

test("los simulacros tienen todas las preguntas con una respuesta marcada y sus referencias", SKIP, () => {
  for (const f of ["21-simulacro-1.md", "22-simulacro-2.md"]) {
    const n = notas.find((x) => x.file === f);
    const preguntas = n.body.split(/^::: pregunta /m).slice(1);
    assert.ok(preguntas.length >= 38, `${f}: ${preguntas.length} preguntas`);
    for (const p of preguntas) {
      assert.match(p, /^\s*- \[x\]/m, `${f}: sin respuesta correcta → ${p.slice(0, 60)}`);
      assert.match(p, /📖 \*\*Teoría:\*\*/, `${f}: sin referencia a la teoría → ${p.slice(0, 60)}`);
    }
  }
});

test("las notas del curso se dibujan sin cajas abiertas", SKIP, () => {
  for (const n of notas) {
    const { html } = renderNote(n.body);
    assert.doesNotMatch(html, /<p>:::/, `${n.file}: quedó un ::: sin interpretar`);
  }
});
