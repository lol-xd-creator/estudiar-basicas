// Pruebas de enhance.js con un DOM mínimo de mentira (los tests corren en
// Node, sin navegador). Cubren el puntaje de los exámenes: en el HTML
// descargado, enhance(document) recorre todas las notas juntas.
import { test } from "node:test";
import assert from "node:assert/strict";

class El {
  constructor(className = "", parent = null) {
    this.className = className;
    this.parent = parent;
    this.children = [];
    this.dataset = {};
    this.nodeType = 1;
    parent?.children.push(this);
  }
  get descendants() {
    return this.children.flatMap((c) => [c, ...c.descendants]);
  }
  matches(sel) {
    return sel.split(",").some((s) => s.trim().split(".").filter(Boolean).every((c) => this.className.split(" ").includes(c)));
  }
  querySelectorAll(sel) {
    return sel.includes(">") ? [] : this.descendants.filter((e) => e.matches(sel));
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] ?? null;
  }
  closest(sel) {
    for (let e = this; e; e = e.parent) if (e.matches?.(sel)) return e;
    return null;
  }
  contains(other) {
    for (let e = other; e; e = e.parent) if (e === this) return true;
    return false;
  }
  append(child) {
    child.parent = this;
    this.children.push(child);
  }
  addEventListener() {}
  setAttribute() {}
}

// El document: nodeType 9 y, como en el navegador, no acepta append.
class Doc extends El {
  constructor() {
    super("");
    this.nodeType = 9;
    this.body = new El("body", this);
  }
  append() {
    throw new Error("HierarchyRequestError: Only one element on document allowed.");
  }
  createElement() {
    return new El("");
  }
}

const doc = new Doc();
globalThis.document = doc;
const { enhance } = await import("../public/js/enhance.js");

// Una nota con preguntas ya preparadas (data-ready), como las deja setupQuestion.
const nota = (n) => {
  const md = new El("md", new El("note-x", doc.body));
  for (let i = 0; i < n; i++) new El("box question", md).dataset.ready = "1";
  return md;
};

test("en el HTML descargado, enhance(document) no falla y pone un puntaje por nota", () => {
  const examen1 = nota(3);
  const examen2 = nota(2);
  const unaSola = nota(1);
  assert.doesNotThrow(() => enhance(doc));
  const barras = (md) => md.children.filter((c) => c.className === "quiz-score");
  assert.equal(barras(examen1).length, 1);
  assert.equal(barras(examen2).length, 1);
  assert.equal(barras(unaSola).length, 0); // con una sola pregunta no hay puntaje
  assert.match(barras(examen1)[0].innerHTML, /\/ 3 right/);
  assert.match(barras(examen2)[0].innerHTML, /\/ 2 right/);
});

test("en la app, enhance(nota) pone el puntaje al pie de esa nota", () => {
  const md = new El("md");
  for (let i = 0; i < 2; i++) new El("box question", md).dataset.ready = "1";
  enhance(md);
  assert.equal(md.children.at(-1).className, "quiz-score");
});
