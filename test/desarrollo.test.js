// Pruebas de lo propio de estudiar-desarrollo: la ficha de las notas, el
// panel (en la base) y el resaltado de otros lenguajes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMeta, countBlocks } from "../public/js/meta.js";
import { highlightCode, highlightTree, langInfo } from "../public/js/codehighlight.js";
import { openDB } from "../src/db.js";

test("ficha: tipo, estado, números, nota x/y y stack", () => {
  const { meta, body, lines } = parseMeta("---\nTipo: Proyectos\nestado: En progreso\nmes: 2\nnota: 17/20\nhoras: 3,5\nstack: Python, FastAPI # comentario\n---\n# Hola\n");
  assert.equal(meta.tipo, "proyecto");
  assert.equal(meta.estado, "en curso");
  assert.equal(meta.mes, 2);
  assert.equal(meta.nota, 8.5);
  assert.equal(meta.horas, 3.5);
  assert.deepEqual(meta.stack, ["Python", "FastAPI"]);
  assert.equal(body, "# Hola\n");
  assert.equal(lines, 8);
  assert.equal(parseMeta("# Sin ficha").meta, null);
});

test("cuenta preguntas, desafíos y entrevistas", () => {
  const c = countBlocks("::: pregunta A\n:::\n::: pregunta B\n:::\n::: desafío X\n:::\n::: entrevista Y\n:::\n");
  assert.deepEqual(c, { preguntas: 2, desafios: 1, entrevistas: 1 });
});

test("el panel junta las notas con ficha y el árbol trae tipo y estado", () => {
  const db = openDB(":memory:");
  const a = db.create({ title: "Proyecto", content: "---\ntipo: proyecto\nestado: hecho\nmes: 3\n---\nTexto" });
  db.create({ title: "Suelta", content: "Sin ficha" });
  const panel = db.panel();
  assert.equal(panel.length, 1);
  assert.equal(panel[0].id, a.id);
  assert.equal(panel[0].meta.mes, 3);
  const row = db.tree().find((n) => n.id === a.id);
  assert.equal(row.tipo, "proyecto");
  assert.equal(row.estado, "hecho");
  assert.equal("content" in row, false);
  db.close();
});

test("resaltado de bash, SQL, JSON y árbol de carpetas", () => {
  assert.equal(langInfo("ts").name, "TypeScript");
  assert.equal(langInfo("cobol"), null);
  const sh = highlightCode('pip install fastapi  # instala\necho "$HOME"', "bash");
  assert.match(sh, /<span class="tk-bi">pip<\/span>/);
  assert.match(sh, /<span class="tk-com"># instala<\/span>/);
  assert.match(sh, /tk-str/);
  const sql = highlightCode("SELECT count(*) FROM t WHERE a = 'x';", "sql");
  assert.match(sql, /<span class="tk-kw">SELECT<\/span>/);
  assert.match(sql, /<span class="tk-bi">count<\/span>/);
  const json = highlightCode('{"a": 1, "b": true}', "json");
  assert.match(json, /<span class="tk-fn">&quot;a&quot;|<span class="tk-fn">"a"<\/span>/);
  assert.match(json, /<span class="tk-const">true<\/span>/);
  const tree = highlightTree("app/\n  src/\n    main.py  # entrada\n  README.md");
  assert.match(tree, /├── <\/span><span class="tree-dir">src\/<\/span>/);
  assert.match(tree, /│   └── <\/span><span class="tree-file">main\.py<\/span>/);
  assert.match(tree, /└── <\/span><span class="tree-file">README\.md<\/span>/);
  assert.doesNotMatch(highlightCode("<b>&</b>", "html"), /<b>/);
});
