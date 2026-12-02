// Pruebas de la carpeta espejo (src/espejo.js), en una carpeta temporal.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, renameSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { openDB } from "../src/db.js";
import { createMirror, safeName, titleFromFile } from "../src/espejo.js";

function setup() {
  const base = mkdtempSync(join(tmpdir(), "espejo-"));
  const notes = openDB(":memory:");
  const logs = [];
  const mirror = createMirror(notes, { dir: join(base, "notas"), trash: join(base, "papelera"), log: (m) => logs.push(m) });
  return { base, notes, mirror, logs, dir: join(base, "notas"), done: () => (notes.close(), rmSync(base, { recursive: true, force: true })) };
}

test("nombres de archivo", () => {
  assert.equal(safeName('a/b: "c"?'), "a-b - 'c'");
  assert.equal(safeName("Guía: el curso"), "Guía - el curso");
  assert.equal(safeName("con"), "con_");
  assert.equal(titleFromFile("03 Mi nota.md"), "Mi nota");
  assert.equal(titleFromFile("Suelta.md"), "Suelta");
});

test("app → carpeta: un .md por nota y una carpeta por rama", () => {
  const t = setup();
  const a = t.notes.create({ title: "Curso", content: "# hola\n" });
  t.notes.create({ parent_id: a.id, title: "Tema 1", content: "uno" });
  t.notes.create({ parent_id: a.id, title: "Tema 2", content: "dos" });
  t.mirror.start({ watchFiles: false });
  assert.equal(readFileSync(join(t.dir, "01 Curso.md"), "utf8"), "# hola\n");
  assert.equal(readFileSync(join(t.dir, "01 Curso", "02 Tema 2.md"), "utf8"), "dos");
  // Renombrar en la app mueve el archivo.
  t.notes.update(a.id, { title: "Curso de IA" });
  t.mirror.sync();
  assert.ok(existsSync(join(t.dir, "01 Curso de IA", "01 Tema 1.md")));
  assert.ok(!existsSync(join(t.dir, "01 Curso.md")));
  assert.ok(!existsSync(join(t.dir, "01 Curso")));
  t.done();
});

test("carpeta → app: editar, crear, renombrar y borrar (con papelera)", () => {
  const t = setup();
  const a = t.notes.create({ title: "Curso", content: "intro" });
  const b = t.notes.create({ parent_id: a.id, title: "Tema", content: "tema" });
  t.mirror.start({ watchFiles: false });
  // Editar
  writeFileSync(join(t.dir, "01 Curso", "01 Tema.md"), "tema editado");
  // Crear (sin número) y en una carpeta nueva
  writeFileSync(join(t.dir, "01 Curso", "Nuevo.md"), "nuevo");
  mkdirSync(join(t.dir, "Proyectos"));
  writeFileSync(join(t.dir, "Proyectos", "API.md"), "api");
  t.mirror.sync();
  assert.equal(t.notes.get(b.id).content, "tema editado");
  const tree = t.notes.tree();
  const nuevo = tree.find((n) => n.title === "Nuevo");
  assert.equal(nuevo.parent_id, a.id);
  const proy = tree.find((n) => n.title === "Proyectos");
  assert.equal(tree.find((n) => n.title === "API").parent_id, proy.id);
  // La app renumera: el archivo nuevo pasa a "02 Nuevo.md".
  assert.ok(existsSync(join(t.dir, "01 Curso", "02 Nuevo.md")));
  // Renombrar desde la carpeta cambia el título y conserva la nota.
  renameSync(join(t.dir, "01 Curso", "01 Tema.md"), join(t.dir, "01 Curso", "01 Tema renombrado.md"));
  t.mirror.sync();
  assert.equal(t.notes.get(b.id).title, "Tema renombrado");
  // Borrar el archivo borra la nota y deja una copia.
  rmSync(join(t.dir, "01 Curso", "02 Nuevo.md"));
  t.mirror.sync();
  assert.throws(() => t.notes.get(nuevo.id));
  const papelera = readdirSync(join(t.base, "papelera"));
  assert.equal(papelera.length, 1);
  assert.equal(readFileSync(join(t.base, "papelera", papelera[0], "01 Curso", "02 Nuevo.md"), "utf8"), "nuevo");
  t.done();
});

test("borrar desde la app borra el archivo (y no lo vuelve a crear)", () => {
  const t = setup();
  const a = t.notes.create({ title: "Se va", content: "x" });
  t.notes.create({ title: "Queda", content: "y" });
  t.mirror.start({ watchFiles: false });
  t.notes.remove(a.id);
  t.mirror.sync();
  assert.deepEqual(t.notes.tree().map((n) => n.title), ["Queda"]);
  assert.deepEqual(readdirSync(t.dir).filter((f) => !f.startsWith(".")), ["01 Queda.md"]);
  t.done();
});

test("si faltan muchos archivos de golpe, no borra nada", () => {
  const t = setup();
  for (let i = 0; i < 30; i++) t.notes.create({ title: "N" + i, content: "c" + i });
  t.mirror.start({ watchFiles: false });
  rmSync(t.dir, { recursive: true, force: true });
  mkdirSync(t.dir);
  t.mirror.sync();
  assert.equal(t.notes.count(), 30);
  assert.match(t.logs.join("\n"), /no se borra nada/);
  t.done();
});
