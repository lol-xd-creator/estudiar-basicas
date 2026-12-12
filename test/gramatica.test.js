// Lectura con gramática: el registro (gramatica.js), la sintaxis
// [texto]{etiquetas: nota} en render.js y los colores de desarrollo.css.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import markdownit from "markdown-it";

globalThis.window = { markdownit };
globalThis.document = { addEventListener() {} };
const { renderNote } = await import("../public/js/render.js");
const { CATEGORIES, TAGS, parseGram, tagInfo } = await import("../public/js/gramatica.js");

const html = (src) => renderNote(src).html;

test("cada etiqueta tiene una categoría conocida y su explicación", () => {
  for (const [id, t] of Object.entries(TAGS)) {
    assert.ok(CATEGORIES[t.cat], `${id}: categoría ${t.cat}`);
    assert.ok(t.name && t.use, `${id}: falta el nombre o el uso`);
  }
});

test("parseGram entiende alias, varias etiquetas y la nota", () => {
  assert.deepEqual(parseGram("pres-cont"), { tags: ["present-continuous"], note: "" });
  assert.deepEqual(parseGram("passive past-simple: built long ago"), { tags: ["passive", "past-simple"], note: "built long ago" });
  assert.deepEqual(parseGram("Third: a regret: really"), { tags: ["third-conditional"], note: "a regret: really" });
  assert.equal(tagInfo("made-up-tag").cat, "other");
});

test("con | cada etiqueta lleva su propia nota", () => {
  assert.deepEqual(parseGram("passive: the wind did it | past-perfect: before 11:52 | vocab"), {
    tags: ["passive", "past-perfect", "vocab"], note: "", notes: { passive: "the wind did it", "past-perfect": "before 11:52" },
  });
  const out = html("::: lectura\n[had been blown]{passive: by the wind | past-perfect: earlier}\n:::");
  assert.match(out, /data-nt="\{&quot;passive&quot;:&quot;by the wind&quot;,&quot;past-perfect&quot;:&quot;earlier&quot;\}"/);
  assert.doesNotMatch(out, / data-n="/);
});

test("[texto]{etiqueta} marca el texto, y se puede anidar", () => {
  const out = html("[If she [had read]{past-perfect} it, she [would have stayed]{modal}]{third-conditional: regret}.");
  assert.match(out, /<span class="gr c-cond" data-g="third-conditional" data-n="regret"[^>]*>If she <span class="gr c-tense" data-g="past-perfect"[^>]*>had read<\/span> it, she <span class="gr c-modal"/);
  assert.match(out, /--k-tense:var\(--gr-past-perfect, var\(--gr-tense\)\)/);
  assert.match(out, /title="Third conditional: regret"/);
});

test("una marca puede tener etiquetas de varias categorías", () => {
  const out = html("It [was built]{passive past-simple} in 1890.");
  assert.match(out, /class="gr c-passive c-tense" data-g="passive past-simple"/);
});

test("no confunde la sintaxis con links, [[links]], código ni casillas", () => {
  const out = html("A [link](http://x.com), [[Nota]], `a[0]{x}`, [ ]{} y [x] solo.");
  assert.doesNotMatch(out, /class="gr/);
  assert.match(out, /<code>a\[0\]\{x\}<\/code>/);
});

test("la nota de la marca se escapa", () => {
  const out = html('[word]{vocab: <b>"bold"</b>}');
  assert.match(out, /data-n="&lt;b&gt;&quot;bold&quot;&lt;\/b&gt;"/);
});

test("la caja ::: lectura lleva los datos de las etiquetas que usa", () => {
  const out = html("::: lectura Title\n[runs]{present-simple} and [gave up]{phrasal}. </script>\n:::\n");
  assert.match(out, /<div class="box reading"/);
  const m = out.match(/<script type="application\/json" class="gr-data">(.*?)<\/script>/s);
  assert.ok(m, "falta el bloque de datos");
  const data = JSON.parse(m[1]);
  assert.deepEqual(Object.keys(data.tags).sort(), ["phrasal", "present-simple"]);
  assert.equal(data.cats.tense.name, "Verb tenses");
  assert.ok(!m[1].includes("</"), "el JSON no puede cerrar el <script>");
});

test("cada tiempo verbal y cada categoría tienen color en los tres temas", () => {
  const css = readFileSync(new URL("../public/desarrollo.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const cut = css.indexOf(':root[data-theme="dia"] {\n  --rd-paper');
  assert.ok(cut > 0, "falta la paleta de lectura del tema Día");
  const dark = css.slice(0, cut);
  const light = css.slice(cut);
  const need = [...Object.entries(TAGS).filter(([, t]) => t.cat === "tense").map(([id]) => id), ...Object.keys(CATEGORIES)];
  for (const id of need) {
    assert.match(dark, new RegExp(`--gr-${id}:`), `falta --gr-${id} en el tema oscuro`);
    assert.match(light, new RegExp(`--gr-${id}:`), `falta --gr-${id} en el tema Día`);
  }
});

test("::: teoria se dibuja plegada, con las etiquetas que explica (también por alias)", () => {
  const out = html("::: teoria past-perfect pv\n**Form**\n\n| a | b |\n|---|---|\n| 1 | 2 |\n:::\n");
  assert.match(out, /<details class="box details theory" data-tags="past-perfect phrasal"/);
  assert.match(out, /<summary><span class="box-kind">Full theory · Past perfect · Phrasal verb<\/span><\/summary>/);
  assert.match(out, /<table[ >]/);
});
