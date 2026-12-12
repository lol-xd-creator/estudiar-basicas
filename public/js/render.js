// Markdown → HTML para notas de matemática.
//
// markdown-it (sin HTML crudo), cargado como global desde /vendor. Las
// fórmulas quedan como marcadores que dibuja MathJax (ver math.js).
// Extras sobre el Markdown estándar:
//
//   $…$  \(…\)              fórmula en el texto
//   $$…$$  \[…\]  ```math    fórmula centrada; con \label{clave} se numera
//   \eqref{clave}  \ref{c}   cita "(n)" (al pasar el mouse muestra la ecuación)
//   ::: pasos                cadena de igualdades alineadas, una por renglón,
//   = … // justificación     con la justificación a la derecha
//   :::
//   ::: teorema Nombre {#c}  teorema, lema, proposicion, corolario, definicion,
//   :::                      demostracion, idea, ejemplo, ejercicio, solucion,
//                            propiedad, observacion, claves, resultado, ojo,
//                            aclaracion, ppt (lo que está en las PPT de la
//                            cátedra), libro (ampliación plegada que no está
//                            en las PPT) (las cajas se pueden anidar)
//   ::: pregunta Enunciado   opción múltiple: una lista con "- [x] correcta" y
//   - [ ] … / - [x] …        "- [ ] incorrecta" (con varias [x], se marcan
//   :::                      todas y se comprueba); una ::: solucion adentro
//                            se abre al responder (ver enhance.js)
//   ```python  ```pycon  ```salida   código Python (ver codeFigure, abajo)
//   ```grafico / ```grafico3d   gráficos (ver plotspec.js)
//   ![texto|60%](url)        imagen con ancho; |invertir la oscurece de noche
//   [[Título de otra nota]]  link a otra nota del árbol
//
// renderNote(src) → { html, headings }; después de insertar el HTML hay que
// llamar a typesetMath (math.js) para dibujar las fórmulas.
import { mathHTML } from "./math.js";
import { highlightPython, highlightRepl, plainLines } from "./pyhighlight.js";
import { highlightCode, highlightTree, langInfo, TREE } from "./codehighlight.js";
import { parseMeta, TIPOS, ESTADOS } from "./meta.js";
import { parseGram, tagInfo, gramData } from "./gramatica.js";

const md = window.markdownit({ html: false, linkify: true, breaks: true, typographer: false });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lineAttr = (t) => (t.map ? ` data-line="${t.map[0]}"` : "");

// ---------- fórmulas ----------

// Cambia \eqref{c} / \ref{c} dentro de una fórmula por su número, con
// atributos para el popup y el salto a la ecuación citada.
function prepare(src, env) {
  return src.replace(/\\(eq)?ref\{([^}]*)\}/g, (_, eq, k) => {
    const r = env.refs[k.trim()];
    if (!r) return eq ? "\\text{(?)}" : "\\text{??}";
    const text = r.eq && eq ? `(${r.label})` : r.label;
    return `\\data{ref=${k.trim().replace(/[,=]/g, "")},target=${r.id}}{\\text{${text}}}`;
  });
}

export function tex(src, display, env = newEnv()) {
  return mathHTML(prepare(src, env), display);
}

function newEnv() {
  return { refs: {}, headings: [], counters: {} };
}

// Bloque $$ … $$ (o \[ … \]).
md.block.ruler.before(
  "fence",
  "math_block",
  (state, startLine, endLine, silent) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const first = state.src.slice(start, max);
    const close = first.startsWith("$$") ? "$$" : first.startsWith("\\[") ? "\\]" : null;
    if (!close) return false;
    const rest = first.slice(2);
    let content;
    let next = startLine;
    const same = rest.indexOf(close);
    if (same >= 0) {
      if (rest.slice(same + 2).trim()) return false; // $$a$$ seguido de texto: es inline
      content = rest.slice(0, same);
    } else {
      const lines = [rest];
      let found = false;
      while (++next < endLine) {
        const s = state.bMarks[next] + state.tShift[next];
        const e = state.eMarks[next];
        if (s < e && state.sCount[next] < state.blkIndent) break;
        const line = state.src.slice(s, e);
        const k = line.indexOf(close);
        if (k >= 0 && !line.slice(k + 2).trim()) {
          lines.push(line.slice(0, k));
          found = true;
          break;
        }
        lines.push(line);
      }
      if (!found) return false;
      content = lines.join("\n");
    }
    if (silent) return true;
    const token = state.push("math_block", "div", 0);
    token.block = true;
    token.content = content;
    token.map = [startLine, next + 1];
    state.line = next + 1;
    return true;
  },
  { alt: ["paragraph", "reference", "blockquote", "list"] },
);

// $…$, $$…$$ dentro del texto, \(…\), \[…\] y \ref / \eqref fuera de fórmulas.
md.inline.ruler.before("escape", "math_inline", (state, silent) => {
  const src = state.src;
  const pos = state.pos;
  const push = (content, display, end) => {
    if (!silent) {
      const t = state.push("math_inline", "math", 0);
      t.content = content;
      t.meta = { display };
    }
    state.pos = end;
    return true;
  };
  if (src[pos] === "\\") {
    const nx = src[pos + 1];
    if (nx === "(" || nx === "[") {
      const close = nx === "(" ? "\\)" : "\\]";
      const end = src.indexOf(close, pos + 2);
      if (end < 0) return false;
      return push(src.slice(pos + 2, end), nx === "[", end + 2);
    }
    const ref = src.slice(pos).match(/^\\(eq)?ref\{([^}]+)\}/);
    if (ref) {
      if (!silent) {
        const t = state.push("texref", "a", 0);
        t.meta = { key: ref[2].trim(), eq: !!ref[1] };
      }
      state.pos = pos + ref[0].length;
      return true;
    }
    return false;
  }
  if (src[pos] !== "$") return false;
  if (src[pos + 1] === "$") {
    const end = src.indexOf("$$", pos + 2);
    if (end < 0 || end === pos + 2) return false;
    return push(src.slice(pos + 2, end), true, end + 2);
  }
  if (/\s/.test(src[pos + 1] || " ")) return false;
  let end = pos + 1;
  for (;;) {
    end = src.indexOf("$", end);
    if (end < 0) return false;
    if (src[end - 1] === "\\") {
      end++;
      continue;
    }
    break;
  }
  if (end === pos + 1 || /\s/.test(src[end - 1]) || /\d/.test(src[end + 1] || "")) return false;
  return push(src.slice(pos + 1, end), false, end + 1);
});

md.renderer.rules.math_inline = (tokens, idx, _o, env) => {
  const t = tokens[idx];
  return t.meta.display ? `<span class="math-display is-inline">${tex(t.content, true, env)}</span>` : tex(t.content, false, env);
};
md.renderer.rules.math_block = (tokens, idx, _o, env) => {
  const t = tokens[idx];
  const id = t.meta?.anchor ? ` id="${t.meta.anchor}"` : "";
  return `<div class="math-display"${id}${lineAttr(t)}>${tex(t.content, true, env)}</div>\n`;
};
md.renderer.rules.texref = (tokens, idx, _o, env) => {
  const { key, eq } = tokens[idx].meta;
  const r = env.refs[key];
  if (!r) return `<span class="ref-missing" title="No hay ningún \\label{${esc(key)}}">${eq ? "(?)" : "??"}</span>`;
  return `<a href="#${r.id}" class="ref" data-ref="${esc(key)}" data-target="${r.id}">${esc(r.eq && eq ? `(${r.label})` : r.label)}</a>`;
};

// ---------- cajas ::: (anidables) ----------

// [clase, nombre, ¿numerada?, estilo del título]
const BOXES = {
  teorema: ["thm", "Theorem", true], lema: ["thm", "Lemma", true],
  proposicion: ["thm", "Proposition", true], corolario: ["thm", "Corollary", true],
  definicion: ["def", "Definition", true],
  ley: ["thm", "Law", false], leyes: ["thm", "Laws", false],
  propiedad: ["prop", "Property", false], propiedades: ["prop", "Properties", false],
  demostracion: ["proof", "Proof", false], prueba: ["proof", "Proof", false],
  idea: ["idea", "Idea", false],
  observacion: ["note", "Note", false], nota: ["note", "Note", false],
  ejemplo: ["example", "Example", true], ejercicio: ["exercise", "Exercise", true],
  pregunta: ["question", "Question", true],
  solucion: ["details", "Solution", false], respuesta: ["details", "Answer", false], detalle: ["details", "Show more", false],
  claves: ["key", "Key Points", false], clave: ["key", "Key Point", false],
  resultado: ["result", "", false], formula: ["result", "", false],
  ojo: ["warning", "Watch Out", false], cuidado: ["warning", "Careful", false],
  tip: ["tip", "Tip", false],
  aclaracion: ["aside", "Side Note", false],
  ppt: ["ppt", "In the Slides", false],
  libro: ["details", "From the Book (not in the slides)", false],
  pasos: ["pasos", "", false],
  // Curso de Python e IA
  desafio: ["challenge", "Challenge", true], reto: ["challenge", "Challenge", true],
  pista: ["details", "Hint", false],
  entrevista: ["interview", "Interview", true],
  criterios: ["criteria", "Criteria", false], checklist: ["criteria", "Checklist", false], rubrica: ["criteria", "Rubric", false],
  objetivo: ["goal", "Goal", false], objetivos: ["goal", "Goals", false],
  decision: ["decision", "Technical Decision", true],
  entregable: ["deliverable", "Deliverable", false], entregables: ["deliverable", "Deliverables", false],
  aprendizaje: ["learned", "What I Learned", false], aprendizajes: ["learned", "What I Learned", false],
  problema: ["warning", "Problem", false], bug: ["warning", "Bug", false],
  // Idiomas: lectura con la gramática marcada (ver gramatica.js)
  lectura: ["reading", "Reading", false], cuento: ["reading", "Story", false], texto: ["reading", "Text", false],
  // ::: teoria past-perfect …: la teoría completa de esas etiquetas, plegada en la nota;
  // el botón ⤢ de la lectura la abre a pantalla completa (enhance.js).
  teoria: ["details", "Full theory", false],
};
const THM_LIKE = new Set(["thm", "def", "prop"]);
const normKind = (w) => w.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const OPEN_RE = /^(:{3,})\s*([\p{L}]+)(.*)$/u;

md.block.ruler.before(
  "fence",
  "box",
  (state, startLine, endLine, silent) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const m = state.src.slice(start, max).match(OPEN_RE);
    if (!m) return false;
    const kind = normKind(m[2]);
    if (!(kind in BOXES)) return false;
    if (silent) return true;
    // Buscar el cierre contando las cajas que se abren adentro (y sin mirar
    // dentro de bloques de código ```).
    let depth = 1;
    let next = startLine;
    let closed = false;
    let fence = null;
    while (++next < endLine) {
      const s = state.bMarks[next] + state.tShift[next];
      const e = state.eMarks[next];
      if (s < e && state.sCount[next] < state.blkIndent) break;
      const line = state.src.slice(s, e).trim();
      const f = line.match(/^(`{3,}|~{3,})(.*)$/);
      if (f) {
        if (!fence) fence = f[1];
        else if (f[1][0] === fence[0] && f[1].length >= fence.length && !f[2].trim()) fence = null;
        continue;
      }
      if (fence) continue;
      if (/^:{3,}$/.test(line)) {
        if (--depth === 0) {
          closed = true;
          break;
        }
      } else if (OPEN_RE.test(line) && normKind(line.match(OPEN_RE)[2]) in BOXES) depth++;
    }
    let title = m[3].trim();
    let anchor = null;
    const am = title.match(/\{#([\w:.-]+)\}\s*$/);
    if (am) {
      anchor = am[1];
      title = title.slice(0, am.index).trim();
    }
    if (kind === "pasos") {
      const lines = [];
      for (let l = startLine + 1; l < next; l++) lines.push(state.src.slice(state.bMarks[l] + state.tShift[l], state.eMarks[l]));
      const t = state.push("pasos", "div", 0);
      t.block = true;
      t.content = lines.join("\n");
      t.info = title;
      t.map = [startLine, next];
      state.line = next + (closed ? 1 : 0);
      return true;
    }
    const oldParent = state.parentType;
    const oldMax = state.lineMax;
    state.parentType = "box";
    state.lineMax = next;
    const open = state.push("box_open", "div", 1);
    open.block = true;
    open.map = [startLine, next];
    open.meta = { kind, title, anchor };
    state.md.block.tokenize(state, startLine + 1, next);
    const close = state.push("box_close", "div", -1);
    close.block = true;
    close.meta = { kind };
    state.parentType = oldParent;
    state.lineMax = oldMax;
    state.line = next + (closed ? 1 : 0);
    return true;
  },
  { alt: ["paragraph", "reference", "blockquote", "list"] },
);

md.renderer.rules.box_open = (tokens, idx, _o, env) => {
  const t = tokens[idx];
  const { kind, title, num, id } = t.meta;
  const [cls, name] = BOXES[kind];
  const label = num ? `${name} ${num}` : name;
  const titleHTML = title ? md.renderInline(title, env) : "";
  const idAttr = id ? ` id="${id}"` : "";
  if (kind === "teoria") {
    const { tags } = parseGram(title || "");
    const names = tags.map((x) => tagInfo(x).name).join(" · ");
    return `<details class="box details theory" data-tags="${esc(tags.join(" "))}"${idAttr}${lineAttr(t)}><summary><span class="box-kind">${esc(label)}${names ? " · " + esc(names) : ""}</span></summary><div class="box-body">\n`;
  }
  if (cls === "details") {
    // La ampliación del libro muestra siempre el rótulo, para que se note que no está en las PPT.
    const summary = kind === "libro" && title ? `${esc(label)} · ${titleHTML}` : title ? titleHTML : label;
    return `<details class="box details${kind === "libro" ? " libro" : ""}"${idAttr}${lineAttr(t)}><summary><span class="box-kind">${summary}</span></summary><div class="box-body">\n`;
  }
  if (cls === "proof") {
    return `<div class="box proof"${idAttr}${lineAttr(t)}><div class="box-title proof-head"><span class="box-kind">${title ? titleHTML : label}</span></div><div class="box-body">\n`;
  }
  let head = "";
  if (kind === "ley" || kind === "leyes") {
    // "Ley de Ohm", "Ley de los nudos (1ª de Kirchhoff)": el nombre forma parte del rótulo.
    head = `<div class="box-title"><span class="box-kind">${esc(label)}${titleHTML ? " " + titleHTML : ""}</span></div>`;
  } else if (label || titleHTML) {
    const sep = !titleHTML ? "" : THM_LIKE.has(cls) && label ? ` <span class="box-name">(${titleHTML})</span>` : label && kind !== "ppt" ? `<span class="box-name">. ${titleHTML}</span>` : `<span class="box-name">${titleHTML}</span>`;
    head = `<div class="box-title">${label ? `<span class="box-kind">${esc(label)}</span>` : ""}${sep}</div>`;
  }
  if (cls === "reading") (env.gram ??= []).push(new Set());
  return `<div class="box ${cls}"${idAttr}${lineAttr(t)}>${head}<div class="box-body">\n`;
};
md.renderer.rules.box_close = (tokens, idx, _o, env) => {
  const cls = BOXES[tokens[idx].meta.kind][0];
  if (cls === "details") return "</div></details>\n";
  if (cls === "reading") {
    // Los datos de las etiquetas usadas viajan con la caja: enhance.js no
    // puede importar gramatica.js (se reutiliza en el HTML descargado).
    const used = env.gram?.pop() ?? new Set();
    const json = JSON.stringify(gramData(used)).replace(/</g, "\\u003c");
    return `<script type="application/json" class="gr-data">${json}</script></div></div>\n`;
  }
  if (cls === "proof") return `</div><div class="qed" aria-label="End of proof">∎</div></div>\n`;
  return "</div></div>\n";
};

// ---------- pasos: igualdades alineadas con justificación ----------

const REL_CMDS = new Set([
  "le", "leq", "ge", "geq", "ne", "neq", "lt", "gt", "approx", "simeq", "equiv", "cong", "sim", "propto",
  "Rightarrow", "Leftarrow", "Leftrightarrow", "iff", "implies", "impliedby", "to", "longrightarrow",
  "Longrightarrow", "subset", "subseteq", "supset", "supseteq", "leqslant", "geqslant", "mapsto", "then", "sii",
]);
const REL_CHARS = "=<>≤≥≠≈⇒⇔→";

// splitRel corta "lhs = rhs" en la primera relación de nivel 0 (fuera de
// llaves y de \left…\right). \overset{…}{=} cuenta como relación.
export function splitRel(s) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === "\\") {
      const m = s.slice(i + 1).match(/^[a-zA-Z]+/);
      if (!m) {
        i++;
        continue;
      }
      const cmd = m[0];
      if (depth === 0 && REL_CMDS.has(cmd)) return cut(s, i, i + 1 + cmd.length);
      if (depth === 0 && (cmd === "overset" || cmd === "stackrel" || cmd === "underset")) {
        const end = skipGroups(s, i + 1 + cmd.length, 2);
        if (end > 0) {
          const inner = s.slice(i, end);
          const last = inner.match(/\{([^{}]*)\}\s*$/)?.[1]?.trim() || "";
          if (last.length && (REL_CHARS.includes(last) || /^\\[a-zA-Z]+$/.test(last))) return cut(s, i, end);
        }
      }
      if (cmd === "left") depth++;
      else if (cmd === "right") depth--;
      else if (cmd === "begin") depth++;
      else if (cmd === "end") depth--;
      i += cmd.length;
    } else if (depth === 0 && REL_CHARS.includes(c)) {
      let j = i + 1;
      if ((c === "<" || c === ">") && s[j] === "=") j++;
      return cut(s, i, j);
    }
  }
  return { lhs: "", rel: "", rhs: s.trim() };
}
const cut = (s, a, b) => ({ lhs: s.slice(0, a).trim(), rel: s.slice(a, b).trim(), rhs: s.slice(b).trim() });
function skipGroups(s, i, n) {
  for (let g = 0; g < n; g++) {
    while (s[i] === " ") i++;
    if (s[i] !== "{") return -1;
    let d = 0;
    for (; i < s.length; i++) {
      if (s[i] === "{") d++;
      else if (s[i] === "}" && --d === 0) break;
    }
    i++;
  }
  return i;
}

// La justificación va después de "//" (no se confunde con "http://").
function splitJust(line) {
  const m = line.match(/(^|[^:])\/\/(.*)$/);
  if (!m) return [line, ""];
  return [line.slice(0, m.index + m[1].length), m[2].trim()];
}

// Los & de alineación sobran (los pasos ya se alinean solos), pero los de
// adentro de un \begin{…}…\end{…} (matrices, cases) separan columnas.
function dropAlignAmps(s) {
  let depth = 0;
  return s.replace(/\\(begin|end)\{[^}]*\}|\\&|&/g, (m, be) => {
    if (be === "begin") depth++;
    else if (be === "end") depth = Math.max(0, depth - 1);
    else if (m === "&" && depth === 0) return " ";
    return m;
  });
}

md.renderer.rules.pasos = (tokens, idx, _o, env) => {
  const t = tokens[idx];
  const raw = t.content.split("\n").filter((l) => l.trim());
  const rows = raw.map((line) => {
    let [math, just] = splitJust(line);
    math = dropAlignAmps(math).replace(/\\\\\s*$/, "").trim();
    let tag = "";
    math = math.replace(/\\label\{([^}]*)\}/, (_, k) => {
      const r = env.refs[k.trim()];
      tag = r ? `<span id="${r.id}">(${r.label})</span>` : "";
      return "";
    });
    return { math: math.trim(), just, tag, ...splitRel(math.trim()) };
  });
  let html = `<div class="pasos"${lineAttr(t)}>`;
  if (t.info) html += `<div class="pasos-title">${md.renderInline(t.info, env)}</div>`;
  rows.forEach((r, i) => {
    const justHTML = r.just ? md.renderInline(r.just, env) : "";
    if (!r.math) {
      html += `<div class="paso is-text"><div class="paso-text">${justHTML}</div></div>`;
      return;
    }
    let { lhs, rel, rhs } = r;
    // Una expresión sola seguida de un renglón que empieza con "=": va a la izquierda.
    if (!rel && rows[i + 1]?.rel && !rows[i + 1].lhs) [lhs, rhs] = [rhs, ""];
    const cell = (s) => (s ? tex("\\displaystyle " + s, false, env) : "");
    html +=
      `<div class="paso${!rel && !lhs ? " is-solo" : ""}">` +
      `<div class="paso-lhs">${cell(lhs)}</div>` +
      `<div class="paso-rel">${rel ? tex(rel, false, env) : ""}</div>` +
      `<div class="paso-rhs">${cell(rhs)}</div>` +
      `<div class="paso-just">${justHTML ? `<span>${justHTML}</span>` : ""}</div>` +
      `<div class="paso-tag">${r.tag}</div></div>`;
  });
  return html + "</div>\n";
};

// ---------- gráficos y código ----------

const PLOT2D = new Set(["grafico", "grafica", "plot", "grafico2d", "plot2d"]);
const PLOT3D = new Set(["grafico3d", "grafica3d", "plot3d"]);
const CIRCUIT = new Set(["circuito", "circuit"]);
const MATH_FENCE = new Set(["math", "latex", "tex"]); // pasan a math_block en "numbering"

md.renderer.rules.fence = (tokens, idx, _o, env) => {
  const t = tokens[idx];
  const lang = normKind(t.info.trim().split(/\s+/)[0] || "");
  const code = t.content.replace(/\n$/, "");
  if (PLOT2D.has(lang) || PLOT3D.has(lang) || CIRCUIT.has(lang)) {
    const title = code.match(/^\s*t[ií]tulo\s*:\s*(.+)$/im)?.[1];
    const dim = CIRCUIT.has(lang) ? "c" : PLOT3D.has(lang) ? 3 : 2;
    return (
      `<figure class="plot" data-dim="${dim}"${lineAttr(t)}>` +
      `<pre class="plot-src">${esc(code)}</pre>` +
      (title ? `<figcaption>${md.renderInline(title, env)}</figcaption>` : "") +
      `</figure>\n`
    );
  }
  if (PYTHON.has(lang) || REPL.has(lang) || OUTPUT.has(lang)) return codeFigure(t, lang, code);
  // Otros lenguajes (bash, JS, JSON, SQL, YAML…) y el árbol de carpetas.
  const title = t.info.trim().split(/\s+/).slice(1).join(" ");
  const info = langInfo(lang);
  const isTree = TREE.has(lang);
  if (info || isTree) {
    const body = isTree ? highlightTree(code) : highlightCode(code, lang);
    const name = isTree ? "Estructura" : info.name;
    const numbered = !isTree && code.split("\n").length > 3;
    return (
      `<figure class="code is-${isTree ? "tree" : info.key}"${lineAttr(t)}>` +
      `<figcaption>${title ? `<span class="code-title">${esc(title)}</span>` : ""}<span class="code-lang">${name}</span></figcaption>` +
      `<pre${numbered ? ' class="numbered"' : ""}><code>${body}</code></pre>` +
      `<pre class="code-src" hidden>${esc(code)}</pre></figure>\n`
    );
  }
  return (
    `<figure class="code"${lineAttr(t)}>${lang ? `<figcaption><span class="code-lang">${esc(lang)}</span></figcaption>` : ""}` +
    `<pre><code>${plainLines(code)}</code></pre><pre class="code-src" hidden>${esc(code)}</pre></figure>\n`
  );
};

// ```python [título] [estatico]  código con colores y números de renglón; se
//                                puede ejecutar y editar (pyrun.js), salvo
//                                con "estatico"
// ```pycon / ```repl             sesión interactiva (>>> y ...)
// ```salida                      lo que muestra la consola, sin colores
const PYTHON = new Set(["python", "py", "python3"]);
const REPL = new Set(["pycon", "repl", "consola"]);
const OUTPUT = new Set(["salida", "output", "out", "terminal"]);
const STATIC_FLAG = /^(estatico|norun|sin-ejecutar)$/;

function codeFigure(t, lang, code) {
  const words = t.info.trim().split(/\s+/).slice(1);
  const runnable = PYTHON.has(lang) && !words.some((w) => STATIC_FLAG.test(normKind(w)));
  const title = words.filter((w) => !STATIC_FLAG.test(normKind(w))).join(" ");
  const kind = PYTHON.has(lang) ? "python" : REPL.has(lang) ? "repl" : "salida";
  const body = kind === "python" ? highlightPython(code) : kind === "repl" ? highlightRepl(code) : plainLines(code);
  const langName = { python: "Python", repl: "Python console", salida: "Output" }[kind];
  const head =
    `<figcaption>${title ? `<span class="code-title">${esc(title)}</span>` : ""}` +
    `<span class="code-lang">${langName}</span></figcaption>`;
  return (
    `<figure class="code is-${kind}${kind === "salida" ? " is-term" : ""}"${runnable ? ' data-run="1"' : ""}${lineAttr(t)}>` +
    head +
    `<pre${kind === "python" ? ' class="numbered"' : ""}><code>${body}</code></pre>` +
    `<pre class="code-src" hidden>${esc(code)}</pre></figure>\n`
  );
}

// ---------- imágenes: ![texto|60%|invertir](url) ----------

md.renderer.rules.image = (tokens, idx, _o, env) => {
  const t = tokens[idx];
  const [alt, ...flags] = md.renderer.renderInlineAsText(t.children, {}, env).split("|").map((s) => s.trim());
  let style = "";
  const cls = [];
  for (const f of flags) {
    if (/^\d+(\.\d+)?(%|px)$/.test(f)) style = ` style="width:${f}"`;
    else if (/^invert/i.test(f)) cls.push("is-invert");
  }
  return `<img src="${esc(t.attrGet("src"))}" alt="${esc(alt)}"${cls.length ? ` class="${cls.join(" ")}"` : ""}${style} loading="lazy">`;
};

// ---------- [[links entre notas]] ----------
// [[Título]], [[Título|texto]] y [[Título#Sección|texto]], donde la sección es
// el texto de un título ## o ### de esa nota.

md.inline.ruler.before("link", "wikilink", (state, silent) => {
  const src = state.src;
  if (src.charCodeAt(state.pos) !== 0x5b || src.charCodeAt(state.pos + 1) !== 0x5b) return false;
  const end = src.indexOf("]]", state.pos + 2);
  if (end < 0) return false;
  const inner = src.slice(state.pos + 2, end);
  if (!inner.trim() || inner.includes("\n")) return false;
  if (!silent) {
    const [target, label] = inner.split("|");
    const [title, section = ""] = target.split("#");
    const tok = state.push("wikilink", "", 0);
    tok.meta = { target: title.trim(), section: section.trim(), label: (label || title).trim() };
  }
  state.pos = end + 2;
  return true;
});
md.renderer.rules.wikilink = (tokens, idx) => {
  const { target, section, label } = tokens[idx].meta;
  const sec = section ? ` data-section="${esc(headingId(section))}"` : "";
  // El texto del link admite formato (*cursiva*, `código`).
  return `<a href="#" class="wikilink" data-note-title="${esc(target)}"${sec}>${md.renderInline(label)}</a>`;
};

// ---------- gramática: [texto]{etiquetas: nota} ----------
// Marca un pedazo de texto con su análisis gramatical (gramatica.js). Se
// puede anidar: [If I [had known]{past-perfect}, …]{third-conditional}.
// Adentro de una ::: lectura se filtra y se explica al costado (enhance.js).

// Busca el cierre que corresponde a src[from] (que es `open`), saltando
// escapes y `código`. Devuelve la posición del cierre o -1.
function matching(src, from, max, open, close) {
  let depth = 0;
  for (let i = from; i < max; i++) {
    const c = src[i];
    if (c === "\\") i++;
    else if (c === "`") {
      const end = src.indexOf("`", i + 1);
      if (end < 0 || end >= max) return -1;
      i = end;
    } else if (c === open) depth++;
    else if (c === close && --depth === 0) return i;
  }
  return -1;
}

md.inline.ruler.after("wikilink", "gram", (state, silent) => {
  const src = state.src;
  const start = state.pos;
  if (src[start] !== "[" || src[start + 1] === "[") return false;
  const labelEnd = matching(src, start, state.posMax, "[", "]");
  if (labelEnd < 0 || src[labelEnd + 1] !== "{") return false;
  const specEnd = matching(src, labelEnd + 1, state.posMax, "{", "}");
  if (specEnd < 0) return false;
  const spec = src.slice(labelEnd + 2, specEnd);
  if (!/^\s*[a-z]/i.test(spec) || labelEnd === start + 1) return false;
  if (!silent) {
    const oldMax = state.posMax;
    const open = state.push("gram_open", "span", 1);
    open.meta = parseGram(spec);
    state.pos = start + 1;
    state.posMax = labelEnd;
    state.md.inline.tokenize(state);
    state.push("gram_close", "span", -1);
    state.posMax = oldMax;
  }
  state.pos = specEnd + 1;
  return true;
});

md.renderer.rules.gram_open = (tokens, idx, _o, env) => {
  const { tags, note, notes } = tokens[idx].meta;
  for (const set of env.gram ?? []) for (const t of tags) set.add(t);
  const cats = [];
  const vars = [];
  for (const id of tags) {
    const { cat } = tagInfo(id);
    if (cats.includes(cat)) continue;
    cats.push(cat);
    // El color: el de la etiqueta (los tiempos verbales tienen uno cada uno) o el de su categoría.
    vars.push(`--k-${cat}:var(--gr-${id.replace(/[^\w-]/g, "")}, var(--gr-${cat}))`);
  }
  const names = tags.map((t) => tagInfo(t).name).join(" · ");
  const per = notes && Object.keys(notes).length ? notes : null;
  const tip = note ? `${names}: ${note}` : per ? tags.map((t) => tagInfo(t).name + (per[t] ? ": " + per[t] : "")).join("\n") : names;
  return (
    `<span class="gr ${cats.map((c) => "c-" + c).join(" ")}" data-g="${esc(tags.join(" "))}"` +
    `${note ? ` data-n="${esc(note)}"` : ""}${per ? ` data-nt="${esc(JSON.stringify(per))}"` : ""} title="${esc(tip)}" style="${vars.join(";")}">`
  );
};
md.renderer.rules.gram_close = () => "</span>";

const linkOpen = md.renderer.rules.link_open || ((t, i, o, e, self) => self.renderToken(t, i, o));
md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^https?:/i.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener noreferrer");
  }
  return linkOpen(tokens, idx, opts, env, self);
};

// ---------- pasada previa: números, referencias, H) / T), ids ----------

const slug = (s) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || "seccion";
// El id de un título (sin $, *, _ ni `): el mismo que buscan los [[links#sección]].
const headingText = (s) => s.replace(/\$([^$]*)\$/g, "$1").replace(/[*_`]/g, "");
export const headingId = (s) => slug(headingText(s));

// Dentro de un teorema, "H) …" y "T) …" en renglones seguidos son párrafos
// separados (con breaks: true quedarían en uno solo).
const HT_LINE = /\n(?=(?:H|T|Hip[oó]tesis|Tesis)\s*[):])/;
md.core.ruler.after("block", "split_ht", (state) => {
  const out = [];
  const T = state.tokens;
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    if (t.type === "paragraph_open" && T[i + 1]?.type === "inline" && HT_LINE.test(T[i + 1].content)) {
      const parts = T[i + 1].content.split(HT_LINE);
      for (const part of parts) {
        const o = new state.Token("paragraph_open", "p", 1);
        Object.assign(o, { block: true, map: t.map, level: t.level });
        const inl = new state.Token("inline", "", 0);
        Object.assign(inl, { content: part, map: t.map, level: t.level + 1, children: [] });
        const c = new state.Token("paragraph_close", "p", -1);
        Object.assign(c, { block: true, level: t.level });
        out.push(o, inl, c);
      }
      i += 2;
      continue;
    }
    out.push(t);
  }
  state.tokens = out;
});

md.core.ruler.after("split_ht", "numbering", (state) => {
  const env = state.env;
  let eq = 0;
  const stack = [];
  const used = new Map();
  const uniq = (id) => {
    const n = used.get(id) || 0;
    used.set(id, n + 1);
    return n ? `${id}-${n}` : id;
  };
  state.tokens.forEach((t, i) => {
    if (t.map && ["paragraph_open", "heading_open", "bullet_list_open", "ordered_list_open", "blockquote_open", "table_open", "hr", "code_block"].includes(t.type)) {
      t.attrSet("data-line", String(t.map[0]));
    }
    // ```math es lo mismo que $$ … $$ (también se numera con \label).
    if (t.type === "fence" && MATH_FENCE.has(normKind(t.info.trim().split(/\s+/)[0] || ""))) {
      t.type = "math_block";
      t.content = t.content.replace(/\n$/, "");
    }
    if (t.type === "math_block") {
      t.content = t.content.replace(/\\label\{([^}]*)\}/, (_, k) => {
        const n = ++eq;
        const id = uniq("eq-" + slug(k));
        env.refs[k.trim()] = { label: String(n), id, eq: true };
        t.meta = { anchor: id };
        return /\\tag\*?\{/.test(t.content) ? "" : `\\tag{${n}}`;
      });
    } else if (t.type === "pasos") {
      for (const m of t.content.matchAll(/\\label\{([^}]*)\}/g)) {
        const n = ++eq;
        env.refs[m[1].trim()] = { label: String(n), id: uniq("eq-" + slug(m[1])), eq: true };
      }
    } else if (t.type === "box_open") {
      const [cls, name, numbered] = BOXES[t.meta.kind];
      stack.push(cls);
      if (numbered) {
        const n = (env.counters[name] = (env.counters[name] || 0) + 1);
        t.meta.num = n;
        t.meta.id = uniq(slug(`${name}-${n}`));
        if (t.meta.anchor) env.refs[t.meta.anchor] = { label: `${name} ${n}`, id: t.meta.id };
        const plain = t.meta.title.replace(/\$[^$]*\$/g, "…").replace(/[*_`]/g, "");
        env.headings.push({ level: 4, text: `${name} ${n}${plain ? (THM_LIKE.has(cls) ? ` (${plain})` : `. ${plain}`) : ""}`, id: t.meta.id, kind: cls });
      } else if (t.meta.anchor) {
        t.meta.id = uniq(slug(t.meta.anchor));
        env.refs[t.meta.anchor] = { label: name, id: t.meta.id };
      }
    } else if (t.type === "box_close") {
      stack.pop();
    } else if (t.type === "paragraph_open" && THM_LIKE.has(stack[stack.length - 1])) {
      // H) … / T) … (o Hipótesis: / Tesis:) dentro de un teorema.
      const inl = state.tokens[i + 1];
      const m = inl?.content.match(/^(H|T|Hip[oó]tesis|Tesis)\s*[):]\s*/);
      if (m) {
        const h = m[1][0] === "H";
        t.attrJoin("class", h ? "ht ht-h" : "ht ht-t");
        inl.content = inl.content.slice(m[0].length);
      }
    } else if (t.type === "heading_open") {
      const text = headingText(state.tokens[i + 1].content);
      const id = uniq(slug(text));
      t.attrSet("id", id);
      env.headings.push({ level: Number(t.tag[1]), text, id });
    }
  });
});

// ---------- API ----------

export function renderNote(src) {
  // La ficha (--- … ---) se dibuja aparte y se reemplaza por renglones vacíos
  // para que los números de renglón del editor sigan coincidiendo.
  const { meta, body, lines } = parseMeta(src);
  const text = meta ? "\n".repeat(lines) + body : String(src ?? "");
  const env = newEnv();
  const html = (meta ? fichaHTML(meta) : "") + md.render(text, env);
  return { html, headings: env.headings, meta };
}

// ---------- ficha de la nota ----------

const FICHA_CAMPOS = ["mes", "semana", "entrega", "horas", "nota", "repo", "demo", "stack"];
const FICHA_NOMBRES = { mes: "Month", semana: "Week", entrega: "Due", horas: "Hours", nota: "Score", repo: "Repo", demo: "Demo", stack: "Stack" };

function fichaHTML(meta) {
  const tipo = TIPOS[meta.tipo];
  const estado = ESTADOS[meta.estado];
  const chips = [];
  if (tipo) chips.push(`<span class="ficha-tipo" data-tipo="${esc(meta.tipo)}"><span aria-hidden="true">${tipo.icono}</span> ${esc(tipo.nombre)}</span>`);
  else if (meta.tipo) chips.push(`<span class="ficha-tipo">${esc(meta.tipo)}</span>`);
  if (meta.estado) chips.push(`<span class="ficha-estado" data-estado="${esc(meta.estado)}">${esc(estado?.nombre ?? meta.estado)}</span>`);
  const datos = [];
  for (const k of FICHA_CAMPOS) {
    const v = meta[k];
    if (v === undefined || v === null || v === "") continue;
    let val;
    if (k === "stack") val = v.map((s) => `<code>${esc(s)}</code>`).join(" ");
    else if ((k === "repo" || k === "demo") && /^https?:\/\//.test(v)) val = `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v.replace(/^https?:\/\/(www\.)?/, ""))}</a>`;
    else if (k === "nota") val = `<b>${esc(v)}</b><span class="ficha-de"> / 10</span>`;
    else val = esc(v);
    datos.push(`<div class="ficha-dato"><dt>${FICHA_NOMBRES[k]}</dt><dd>${val}</dd></div>`);
  }
  if (!chips.length && !datos.length) return "";
  return `<div class="ficha"><div class="ficha-chips">${chips.join("")}</div>${datos.length ? `<dl class="ficha-datos">${datos.join("")}</dl>` : ""}</div>\n`;
}

export { md };
