// Pruebas del conversor de exportaciones de Notion (public/js/notion.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTree, parseCSV, cleanName, countNodes } from "../public/js/notion.js";

const H = "0123456789abcdef0123456789abcdef";
const H2 = "fedcba9876543210fedcba9876543210";
const H3 = "aaaaaaaaaaaaaaaabbbbbbbbbbbbbbbb";

test("nombres sin el id de Notion", () => {
  assert.equal(cleanName(`Mi página ${H}.md`), "Mi página");
  assert.equal(cleanName(`Tareas ${H}_all.csv`), "Tareas");
  assert.equal(cleanName("suelto.md"), "suelto");
});

test("CSV con comillas, comas y saltos de renglón", () => {
  assert.deepEqual(parseCSV('﻿Name,Nota\n"A, b","dice ""hola""\notro"\nC,2\n'), [
    ["Name", "Nota"],
    ["A, b", 'dice "hola"\notro'],
    ["C", "2"],
  ]);
});

test("exportación de Notion: jerarquía, base de datos, links e imágenes", () => {
  const files = [
    { path: `Export-x/Curso ${H}.md`, text: `# Curso\n\nIntro con [la tarea](Curso%20${H}/Tareas%20${H2}.csv) y [Tema 1](Curso%20${H}/Tema%201%20${H3}.md).\n\n<aside>\n💡 Ojo con esto\n</aside>\n\n![diagrama](Curso%20${H}/diagrama.png)\n` },
    { path: `Export-x/Curso ${H}/diagrama.png` },
    { path: `Export-x/Curso ${H}/Tema 1 ${H3}.md`, text: "# Tema 1\n\nContenido del tema.\n" },
    { path: `Export-x/Curso ${H}/Tareas ${H2}.csv`, text: "Name,Estado\nLeer,Hecho\nPracticar,Pendiente\n" },
    { path: `Export-x/Curso ${H}/Tareas ${H2}_all.csv`, text: "Name,Estado,Notas\nLeer,Hecho,a | b\nPracticar,Pendiente,\n" },
    { path: `Export-x/Curso ${H}/Tareas ${H2}/Leer ${H}.md`, text: "# Leer\n\nEstado: Hecho\nPrioridad: Alta\n\nLeer el capítulo 1.\n" },
    { path: `Export-x/Curso ${H}/Tareas ${H2}/Practicar ${H2}.md`, text: "# Practicar\n\nEstado: Pendiente\n" },
  ];
  const { roots } = buildTree(files);
  assert.equal(roots.length, 1);
  const curso = roots[0];
  assert.equal(curso.title, "Curso");
  assert.equal(countNodes(roots), 5);
  // Los hijos, en el orden en que los enlaza la página.
  assert.deepEqual(curso.children.map((c) => c.title), ["Tareas", "Tema 1"]);
  assert.match(curso.content, /\[\[Tareas\|la tarea\]\]/);
  assert.match(curso.content, /\[\[Tema 1\]\]/);
  assert.match(curso.content, /::: observacion\n💡 Ojo con esto\n:::/);
  assert.match(curso.content, /!\[diagrama\]\(asset:Curso [0-9a-f]+\/diagrama\.png\)/);
  assert.doesNotMatch(curso.content, /^# Curso/);
  // Base de datos: la tabla del _all.csv, con links a las filas, y las filas como hijas.
  const tareas = curso.children[0];
  assert.match(tareas.content, /\| Name \| Estado \| Notas \|/);
  assert.match(tareas.content, /\| \[\[Leer\]\] \| Hecho \| a \\\| b \|/);
  assert.deepEqual(tareas.children.map((c) => c.title), ["Leer", "Practicar"]);
  // Fila: las propiedades pasan a tabla.
  assert.match(tareas.children[0].content, /\| Propiedad \| Valor \|\n\|---\|---\|\n\| Estado \| Hecho \|\n\| Prioridad \| Alta \|/);
  assert.match(tareas.children[0].content, /Leer el capítulo 1\./);
});

test("Markdown y CSV sueltos", () => {
  const { roots } = buildTree([
    { path: "apunte.md", text: "Sin título adentro\n" },
    { path: "notas.csv", text: "a,b\n1,2\n" },
  ]);
  assert.deepEqual(roots.map((r) => r.title).sort(), ["apunte", "notas"]);
  assert.match(roots.find((r) => r.title === "notas").content, /\| a \| b \|\n\|---\|---\|\n\| 1 \| 2 \|/);
});
