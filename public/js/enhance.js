// Activa el contenido ya insertado: demostraciones paso a paso y plegables,
// y popups de las citas \eqref / \ref. No importa nada (se reutiliza tal
// cual dentro del HTML descargado).

let active = null; // demostración en modo paso a paso que recibe el teclado

export function enhance(root) {
  for (const proof of root.querySelectorAll(".box.proof")) setupProof(proof);
  // Todos los ejemplos y ejercicios se pueden plegar; los que tienen un
  // desarrollo en pasos, además, se pueden seguir de a uno.
  for (const ex of root.querySelectorAll(".box.example, .box.exercise")) {
    setupProof(ex, !!ex.querySelector(":scope > .box-body > .pasos"));
  }
  for (const q of root.querySelectorAll(".box.question")) setupQuestion(q);
  for (const fig of root.querySelectorAll("figure.code")) setupCopy(fig);
  setupScore(root);
  for (const box of root.querySelectorAll(".box.interview")) setupInterview(box);
  for (const box of root.querySelectorAll(".box.criteria")) setupChecklist(box);
  root.querySelectorAll(".box.reading").forEach((box, i) => setupReading(box, i));
}

// ---------- lectura con gramática (::: lectura) ----------

// Arriba, los filtros por categoría (y por etiqueta); al costado, la ficha
// técnica de lo que está bajo el mouse (o fijado con un clic). Los datos de
// las etiquetas vienen en <script class="gr-data"> (ver render.js).
function setupReading(box, index) {
  if (box.dataset.ready) return;
  const body = box.querySelector(":scope > .box-body");
  const dataEl = body?.querySelector(":scope > script.gr-data");
  if (!body || !dataEl) return;
  box.dataset.ready = "1";
  let data;
  try {
    data = JSON.parse(dataEl.textContent);
  } catch {
    return;
  }
  const spans = [...body.querySelectorAll(".gr")];
  for (const s of spans) {
    s.removeAttribute("title"); // la explicación va en el panel, no en el tooltip
  }
  const tagsOf = (s) => (s.dataset.g || "").split(" ").filter(Boolean);
  // La nota de una etiqueta en esa frase: la suya (data-nt) o la de la frase entera.
  const noteOf = (s, t) => {
    try { const per = s.dataset.nt ? JSON.parse(s.dataset.nt) : null; if (per?.[t]) return per[t]; } catch {}
    return s.dataset.n || "";
  };
  const info = (id) => data.tags[id] ?? { cat: "other", name: id, form: "", use: "", signals: "", example: "" };

  // Cuántas veces aparece cada etiqueta, para los filtros.
  const count = new Map();
  for (const s of spans) for (const t of tagsOf(s)) count.set(t, (count.get(t) || 0) + 1);
  const byCat = new Map();
  for (const t of count.keys()) {
    const c = info(t).cat;
    if (!byCat.has(c)) byCat.set(c, []);
    byCat.get(c).push(t);
  }
  const cats = (data.order || []).filter((c) => byCat.has(c));

  // ---- estado de los filtros (se recuerda por nota y por caja) ----
  const key = `pvt.gram.${location.hash}.${index}`;
  let off = new Set();
  try {
    off = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify([...off]));
    } catch {}
  };

  // ---- armado: filtros arriba, texto y panel en dos columnas ----
  const bar = el("div", "rd-filters");
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Grammar filters");
  const row = el("div", "rd-cats");
  const allBtn = button("All", "Show every highlight");
  const noneBtn = button("None", "Plain text: hide every highlight");
  allBtn.classList.add("rd-all");
  noneBtn.classList.add("rd-all");
  row.append(allBtn, noneBtn);
  const catBtns = new Map();
  for (const c of cats) {
    const b = button("", `${data.cats[c]?.name ?? c}: ${data.cats[c]?.channel ?? ""}`);
    b.className = "rd-chip";
    b.dataset.cat = c;
    const n = byCat.get(c).reduce((a, t) => a + count.get(t), 0);
    b.append(sample(c, "Aa"), el("span", "rd-chip-name", data.cats[c]?.name ?? c), el("span", "rd-chip-n", String(n)));
    catBtns.set(c, b);
    row.append(b);
  }
  bar.append(row);
  // Segunda fila: las etiquetas de cada categoría, para filtrar más fino.
  const tagRow = el("div", "rd-tags");
  const tagBtns = new Map();
  for (const c of cats) {
    for (const t of byCat.get(c)) {
      const b = button("", info(t).name);
      b.className = "rd-tag";
      b.dataset.tag = t;
      b.append(sample(c, "", t), el("span", "", info(t).name), el("span", "rd-chip-n", String(count.get(t))));
      tagBtns.set(t, b);
      tagRow.append(b);
    }
  }
  const more = button("Tags ▾", "Show or hide the filters by tag");
  more.className = "rd-more";
  row.append(more);
  tagRow.hidden = true;
  more.addEventListener("click", () => {
    tagRow.hidden = !tagRow.hidden;
    more.textContent = tagRow.hidden ? "Tags ▾" : "Tags ▴";
  });
  bar.append(tagRow);

  const text = el("div", "rd-text");
  for (const n of [...body.childNodes]) if (n !== dataEl) text.append(n);
  const aside = el("aside", "rd-aside");
  aside.setAttribute("aria-live", "polite");
  const grid = el("div", "rd-grid");
  grid.append(text, aside);
  body.prepend(bar);
  body.insertBefore(grid, dataEl);

  // ---- aplicar los filtros ----
  const apply = () => {
    for (const s of spans) {
      const on = tagsOf(s).filter((t) => !off.has(t));
      for (const c of [...s.classList]) if (c.startsWith("c-")) s.classList.remove(c);
      for (const t of on) s.classList.add("c-" + info(t).cat);
      s.classList.toggle("is-off", !on.length);
      if (on.length) s.tabIndex = 0;
      else s.removeAttribute("tabindex");
    }
    for (const [c, b] of catBtns) {
      const tags = byCat.get(c);
      const shown = tags.filter((t) => !off.has(t)).length;
      b.setAttribute("aria-pressed", shown ? "true" : "false");
      b.classList.toggle("is-partial", shown > 0 && shown < tags.length);
    }
    for (const [t, b] of tagBtns) b.setAttribute("aria-pressed", off.has(t) ? "false" : "true");
    if (pinned?.classList.contains("is-off")) unpin();
    else if (!pinned && !current) placeholder(); // la leyenda sigue a los filtros
    save();
  };
  allBtn.addEventListener("click", () => {
    off.clear();
    apply();
  });
  noneBtn.addEventListener("click", () => {
    off = new Set(count.keys());
    apply();
  });
  for (const [c, b] of catBtns) {
    b.addEventListener("click", (e) => {
      const tags = byCat.get(c);
      if (e.altKey || e.ctrlKey || e.metaKey) {
        // Ctrl+clic: solo esta categoría.
        off = new Set([...count.keys()].filter((t) => !tags.includes(t)));
      } else {
        const anyOn = tags.some((t) => !off.has(t));
        for (const t of tags) anyOn ? off.add(t) : off.delete(t);
      }
      apply();
    });
  }
  for (const [t, b] of tagBtns) {
    b.addEventListener("click", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) off = new Set([...count.keys()].filter((x) => x !== t));
      else off.has(t) ? off.delete(t) : off.add(t);
      apply();
    });
  }

  // ---- panel con la información ----
  let pinned = null;
  let current = null;
  const placeholder = () => {
    aside.replaceChildren(
      el("p", "rd-hint", "Hover over a highlighted phrase to see its grammar. Click to pin it; Esc to let it go."),
      legend(),
    );
  };
  // La leyenda: qué canal visual usa cada categoría presente.
  const legend = () => {
    const ul = el("ul", "rd-legend");
    for (const c of cats.filter((c) => byCat.get(c).some((t) => !off.has(t)))) {
      const li = el("li");
      li.append(sample(c, "Aa"), el("span", "", data.cats[c]?.name ?? c), el("span", "rd-legend-ch", data.cats[c]?.channel ?? ""));
      ul.append(li);
    }
    return ul;
  };
  const show = (span) => {
    if (span === current) return;
    current = span;
    for (const s of box.querySelectorAll(".gr.is-current")) s.classList.remove("is-current");
    if (!span) return placeholder();
    // La marca y las que la contienen (por ejemplo, el tiempo verbal dentro del condicional).
    const chain = [];
    for (let s = span; s && s !== text; s = s.parentElement) if (s.classList?.contains("gr") && !s.classList.contains("is-off")) chain.push(s);
    span.classList.add("is-current");
    const cards = chain.map((s, i) => card(s, i > 0));
    if (pinned) cards.unshift(el("p", "rd-pinned", "📌 Pinned · Esc or click again to unpin"));
    aside.replaceChildren(...cards);
  };
  const card = (s, outer) => {
    const wrap = el("section", "rd-card" + (outer ? " is-outer" : ""));
    // Con la marca fijada, la esquina lleva el botón a la teoría completa.
    if (pinned) {
      const full = button("⤢", "Full theory (full screen)");
      full.className = "rd-full-btn";
      full.setAttribute("aria-label", "Open the full theory");
      full.addEventListener("click", () => openTheory(s));
      wrap.append(full);
    }
    if (outer) wrap.append(el("p", "rd-inside", "Inside:"));
    const phrase = s.textContent.replace(/\s+/g, " ").trim();
    wrap.append(el("blockquote", "rd-phrase", phrase.length > 140 ? phrase.slice(0, 137) + "…" : phrase));
    // La nota de la frase entera va arriba, antes de las etiquetas: no es de ninguna en particular.
    if (s.dataset.n && !outer) wrap.append(el("p", "rd-note", s.dataset.n));
    for (const t of tagsOf(s).filter((t) => !off.has(t))) {
      const i = info(t);
      const head = el("div", "rd-card-head");
      head.append(sample(i.cat, "", t), el("strong", "", i.name), el("span", "rd-card-cat", data.cats[i.cat]?.name ?? ""));
      wrap.append(head);
      if (outer) continue; // de las que contienen, alcanza con el nombre
      const dl = el("dl", "rd-dl");
      for (const [k, v] of [["Form", i.form], ["Use", i.use], ["Signal words", i.signals], ["Example", i.example]]) {
        if (!v) continue;
        dl.append(el("dt", "", k), el("dd", k === "Example" ? "rd-ex" : "", v));
      }
      if (dl.children.length) wrap.append(dl);
      const own = s.dataset.nt && noteOf(s, t) !== s.dataset.n ? noteOf(s, t) : "";
      if (own) wrap.append(el("p", "rd-note", own));
    }
    return wrap;
  };
  const unpin = () => {
    pinned?.classList.remove("is-pinned");
    pinned = null;
    current = null;
    show(null);
  };
  const target = (e) => {
    const s = e.target.closest?.(".gr");
    return s && text.contains(s) && !s.classList.contains("is-off") ? s : null;
  };
  text.addEventListener("mouseover", (e) => {
    if (!pinned) show(target(e));
  });
  text.addEventListener("mouseleave", () => {
    if (!pinned) show(null);
  });
  text.addEventListener("focusin", (e) => {
    const s = target(e);
    if (s && !pinned) show(s);
  });
  const pin = (s) => {
    pinned?.classList.remove("is-pinned");
    pinned = s;
    s.classList.add("is-pinned");
    current = null;
    show(s);
  };
  text.addEventListener("click", (e) => {
    const s = target(e);
    if (!s || e.target.closest("a, button")) return;
    if (pinned === s) return unpin();
    pin(s);
  });
  text.addEventListener("keydown", (e) => {
    const s = target(e);
    if (s && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      s.click();
    }
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pinned && !theoryOpen()) unpin();
  });

  // ---- teoría completa, a pantalla completa ----
  // Sale del apunte: las cajas ::: teoria <etiquetas> de la misma nota
  // (render.js las dibuja plegadas al final). Si una etiqueta no tiene la
  // suya, se muestra lo del registro. También lista todas las apariciones
  // de la etiqueta en el texto; con un clic se vuelve a la lectura con esa
  // frase fijada.
  const scope = box.closest(".md") ?? document;
  const theoryFor = (tag) => [...scope.querySelectorAll("details.theory[data-tags]")].find((d) => d.dataset.tags.split(" ").includes(tag));
  let overlay = null;
  let lastFocus = null;
  function theoryOpen() {
    return !!overlay && !overlay.hidden;
  }
  const closeTheory = () => {
    if (!overlay) return;
    overlay.hidden = true;
    document.documentElement.classList.remove("rd-noscroll");
    lastFocus?.focus?.();
  };
  function* ancestors(s) {
    for (let p = s.parentElement; p && p !== text; p = p.parentElement) if (p.classList?.contains("gr") && !p.classList.contains("is-off")) yield p;
  }
  const phraseOf = (x, max = 220) => {
    const p = x.textContent.replace(/\s+/g, " ").trim();
    return p.length > max ? p.slice(0, max - 1) + "…" : p;
  };
  function openTheory(s, tag) {
    const tags = tagsOf(s).filter((t) => !off.has(t));
    tag ??= tags[0];
    if (!overlay) {
      overlay = el("div", "rd-full");
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Full theory");
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          closeTheory();
        }
      });
      document.body.append(overlay);
    }
    if (overlay.hidden !== false || !theoryOpen()) lastFocus = document.activeElement;
    const i = info(tag);
    const inner = el("div", "rd-full-inner");
    const top = el("div", "rd-full-top");
    const back = button("← Back to the text", "Back to the reading (Esc)");
    back.className = "rd-back";
    back.addEventListener("click", closeTheory);
    top.append(back);
    // Si la frase tiene varias etiquetas (o está adentro de otras), se elige cuál ver.
    const choices = [...tags.map((t) => [s, t]), ...[...ancestors(s)].flatMap((a) => tagsOf(a).filter((t) => !off.has(t)).map((t) => [a, t]))];
    if (choices.length > 1) {
      const nav = el("div", "rd-full-nav");
      for (const [sp, t] of choices) {
        const b = button("", info(t).name);
        b.className = "rd-full-tab";
        b.setAttribute("aria-pressed", sp === s && t === tag ? "true" : "false");
        b.append(sample(info(t).cat, "", t), el("span", "", info(t).name));
        b.addEventListener("click", () => openTheory(sp, t));
        nav.append(b);
      }
      top.append(nav);
    }
    inner.append(top);

    const head = el("header", "rd-full-head");
    const kind = el("p", "rd-full-cat");
    kind.append(sample(i.cat, "Aa", tag), el("span", "", data.cats[i.cat]?.name ?? ""));
    head.append(kind, el("h2", "rd-full-title", i.name), el("blockquote", "rd-full-phrase", phraseOf(s)));
    if (noteOf(s, tag)) head.append(el("p", "rd-note", noteOf(s, tag)));
    inner.append(head);

    // Lo básico del registro, siempre.
    const basics = el("dl", "rd-dl rd-full-basics");
    for (const [k, v] of [["Form", i.form], ["Use", i.use], ["Signal words", i.signals], ["Example", i.example]]) {
      if (v) basics.append(el("dt", "", k), el("dd", k === "Example" ? "rd-ex" : "", v));
    }
    if (basics.children.length) inner.append(basics);

    // La teoría del apunte.
    const th = theoryFor(tag);
    const body = th?.querySelector(":scope > .box-body")?.cloneNode(true);
    if (body) {
      body.className = "rd-full-theory";
      inner.append(body);
    } else {
      inner.append(el("p", "rd-full-missing", `This note has no full theory for this yet (it goes in a "::: teoria ${tag}" box).`));
    }

    // Dónde aparece en este texto.
    const occ = spans.filter((x) => !x.classList.contains("is-off") && tagsOf(x).includes(tag));
    if (occ.length) {
      const sec = el("section", "rd-full-occ");
      sec.append(el("h3", "", `In this text (${occ.length})`));
      const ol = el("ol");
      for (const x of occ) {
        const li = el("li");
        const b = button("", "Go to this phrase in the text");
        b.className = "rd-occ" + (x === s ? " is-this" : "");
        b.append(el("span", "rd-occ-phrase", phraseOf(x, 120)));
        if (noteOf(x, tag)) b.append(el("span", "rd-occ-note", noteOf(x, tag)));
        b.addEventListener("click", () => {
          closeTheory();
          pin(x);
          x.scrollIntoView?.({ block: "center", behavior: "smooth" });
          x.focus?.({ preventScroll: true });
        });
        li.append(b);
        ol.append(li);
      }
      sec.append(ol);
      inner.append(sec);
    }

    overlay.replaceChildren(inner);
    overlay.hidden = false;
    overlay.scrollTop = 0;
    document.documentElement.classList.add("rd-noscroll");
    back.focus();
  }

  apply();
}

function el(tag, cls = "", text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// Muestra del canal visual de una categoría (o del color de una etiqueta).
function sample(cat, text, tag) {
  const s = el("span", `gr gr-sample c-${cat}`, text || "  ");
  s.style.setProperty(`--k-${cat}`, tag ? `var(--gr-${tag}, var(--gr-${cat}))` : `var(--gr-${cat})`);
  s.setAttribute("aria-hidden", "true");
  return s;
}

// ---------- preguntas de opción múltiple ----------

// Las opciones son la lista cuyos ítems empiezan con [ ] o [x]. Con una
// sola correcta, se responde con un clic; con varias, se marcan y se
// comprueba. Al responder se muestra cuál era y se abre la explicación.
const MARK = /^\s*\[([ xX])\]\s?/;

function setupQuestion(box) {
  if (box.dataset.ready) return;
  const body = box.querySelector(":scope > .box-body");
  const list = [...body.querySelectorAll(":scope > ul")].find((ul) => ul.children.length && [...ul.children].every((li) => MARK.test(li.textContent)));
  if (!list) return;
  box.dataset.ready = "1";
  const opts = [...list.children];
  for (const li of opts) {
    // Sacar la marca del primer texto (puede estar dentro de un <p>).
    const walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const m = n.textContent.match(MARK);
      if (m) {
        li.dataset.correct = m[1] === " " ? "0" : "1";
        n.textContent = n.textContent.slice(m[0].length);
      }
      break;
    }
    li.classList.add("q-opt");
    li.tabIndex = 0;
    li.setAttribute("role", "button");
  }
  list.classList.add("q-opts");
  const multi = opts.filter((li) => li.dataset.correct === "1").length > 1;
  const foot = document.createElement("div");
  foot.className = "q-foot";
  const verdict = document.createElement("span");
  verdict.className = "q-verdict";
  const check = button("Check", "See whether the selected options are correct");
  const retry = button("Retry", "Clear the answer and try again");
  check.hidden = !multi;
  retry.hidden = true;
  if (multi) {
    const hint = document.createElement("span");
    hint.className = "q-hint";
    hint.textContent = "There may be more than one correct answer.";
    foot.append(hint);
  }
  foot.append(verdict, check, retry);
  list.after(foot);
  // La explicación queda visible pero plegada: se puede abrir sin responder,
  // y al responder se abre sola.
  const details = [...body.querySelectorAll(":scope > details.box")];
  for (const d of details) d.open = false;

  const answer = () => {
    box.classList.add("is-answered");
    let ok = true;
    for (const li of opts) {
      const correct = li.dataset.correct === "1";
      const chosen = li.classList.contains("is-chosen");
      if (correct !== chosen) ok = false;
      li.classList.toggle("is-right", correct);
      li.classList.toggle("is-wrong", chosen && !correct);
      li.tabIndex = -1;
    }
    const letters = opts.map((li, k) => (li.dataset.correct === "1" ? String.fromCharCode(65 + k) : "")).filter(Boolean);
    verdict.textContent = ok ? "✓ Correct" : `✗ Wrong: the answer ${letters.length > 1 ? "was " + letters.join(", ") : "was " + letters[0]}`;
    verdict.className = "q-verdict " + (ok ? "is-ok" : "is-bad");
    check.hidden = true;
    retry.hidden = false;
    for (const d of details) d.open = true;
    box.dataset.ok = ok ? "1" : "0";
    box.dispatchEvent(new CustomEvent("q-change", { bubbles: true }));
  };
  const choose = (li) => {
    if (box.classList.contains("is-answered")) return;
    if (multi) li.classList.toggle("is-chosen");
    else {
      li.classList.add("is-chosen");
      answer();
    }
  };
  for (const li of opts) {
    li.addEventListener("click", (e) => {
      if (e.target.closest("a, button, figure.code")) return;
      choose(li);
    });
    li.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        choose(li);
      }
    });
  }
  check.addEventListener("click", answer);
  retry.addEventListener("click", () => {
    box.classList.remove("is-answered");
    for (const li of opts) {
      li.classList.remove("is-chosen", "is-right", "is-wrong");
      li.tabIndex = 0;
    }
    verdict.textContent = "";
    check.hidden = !multi;
    retry.hidden = true;
    for (const d of details) d.open = false;
    delete box.dataset.ok;
    box.dispatchEvent(new CustomEvent("q-change", { bubbles: true }));
  });
}

// ---------- puntaje de un examen ----------

// Con dos o más preguntas en la nota, al final aparece el puntaje: cuántas
// respondiste, cuántas bien y la nota sobre 10.
// Un puntaje por nota: las preguntas se agrupan por la nota que las contiene
// (su .md). En la app, root ya es la nota; en el HTML descargado, root es el
// document entero, con todas las notas adentro, y el puntaje no puede ir
// pegado al document (append ahí lanza un error y corta el script).
function setupScore(root) {
  const groups = new Map();
  for (const q of root.querySelectorAll(".box.question")) {
    if (!q.dataset.ready) continue;
    const md = q.closest(".md");
    const box = md && root.contains(md) ? md : root.nodeType === 9 ? root.body : root;
    if (!groups.has(box)) groups.set(box, []);
    groups.get(box).push(q);
  }
  root.querySelector(":scope > .quiz-score")?.remove();
  for (const [box, qs] of groups) scoreBar(box, qs);
}

function scoreBar(root, qs) {
  root.querySelector(":scope > .quiz-score")?.remove();
  if (qs.length < 2) return;
  const bar = document.createElement("div");
  bar.className = "quiz-score";
  bar.setAttribute("aria-live", "polite");
  const update = () => {
    const done = qs.filter((q) => q.dataset.ok !== undefined);
    const ok = done.filter((q) => q.dataset.ok === "1").length;
    const pct = qs.length ? ok / qs.length : 0;
    bar.innerHTML =
      `<span class="qs-label">Score</span>` +
      `<span class="qs-track"><span class="qs-fill" style="width:${(pct * 100).toFixed(1)}%"></span></span>` +
      `<span class="qs-num"><b>${ok}</b> / ${qs.length} right · ${done.length} answered</span>` +
      (done.length === qs.length ? `<span class="qs-grade">Grade: <b>${(pct * 10).toFixed(1).replace(".0", "")}</b></span>` : "");
  };
  update();
  root.addEventListener("q-change", update);
  root.append(bar);
}

// ---------- entrevistas habladas ----------

// ::: entrevista ¿Pregunta?   → botones para escuchar la pregunta en voz
// alta, un cronómetro (marca cuando pasás el tiempo, 2 min por defecto o
// "⏱ 3 min" en el título) y grabar la respuesta para escucharla después
// (queda solo en el navegador; se puede descargar).
function setupInterview(box) {
  if (box.dataset.ready) return;
  box.dataset.ready = "1";
  const head = box.querySelector(":scope > .box-title");
  const nameEl = head?.querySelector(".box-name");
  let question = (nameEl?.textContent ?? "").replace(/^\.\s*/, "").trim();
  let limit = 120;
  const lm = question.match(/⏱\s*(\d+(?:[.,]\d+)?)\s*(min|s)\b/i);
  if (lm) {
    limit = Number(lm[1].replace(",", ".")) * (lm[2].toLowerCase() === "min" ? 60 : 1);
    question = question.replace(lm[0], "").trim();
    if (nameEl) nameEl.textContent = nameEl.textContent.replace(lm[0], "").trimEnd();
  }
  if (!question) question = box.querySelector(":scope > .box-body > p")?.textContent ?? "";
  const bar = document.createElement("div");
  bar.className = "iv-bar";
  const speak = button("🔊 Listen", "Read the question out loud");
  const clock = button("⏱ Answer", "Start the timer");
  const time = document.createElement("span");
  time.className = "iv-time";
  const rec = button("🎙 Record", "Record your answer (it stays in this browser only)");
  bar.append(speak, clock, time, rec);
  box.querySelector(":scope > .box-body").prepend(bar);

  speak.hidden = !("speechSynthesis" in window);
  speak.addEventListener("click", () => {
    const s = window.speechSynthesis;
    if (s.speaking) return s.cancel();
    const u = new SpeechSynthesisUtterance(question);
    const voices = s.getVoices();
    // Las preguntas del curso están en inglés; si el texto es castellano, voz en castellano.
    const es = /[¿¡áéíóúñ]/i.test(question);
    u.voice = es
      ? voices.find((v) => /^es-(AR|419|MX|US)/i.test(v.lang)) || voices.find((v) => /^es/i.test(v.lang)) || null
      : voices.find((v) => /^en-US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang)) || null;
    u.lang = u.voice?.lang || (es ? "es-AR" : "en-US");
    s.speak(u);
  });

  let start = 0;
  let timer = 0;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const tick = () => {
    const s = (Date.now() - start) / 1000;
    time.textContent = `${fmt(s)} / ${fmt(limit)}`;
    time.classList.toggle("is-over", s > limit);
  };
  clock.addEventListener("click", () => {
    if (timer) {
      clearInterval(timer);
      timer = 0;
      clock.textContent = "⏱ Again";
      return;
    }
    start = Date.now();
    tick();
    timer = setInterval(tick, 250);
    clock.textContent = "■ Done";
  });

  let recorder = null;
  rec.hidden = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  rec.addEventListener("click", async () => {
    if (recorder) return recorder.stop();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      rec.textContent = "🎙 No microphone";
      return;
    }
    const chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      recorder = null;
      rec.textContent = "🎙 Record again";
      rec.classList.remove("is-rec");
      const blob = new Blob(chunks, { type: chunks[0]?.type || "audio/webm" });
      const url = URL.createObjectURL(blob);
      box.querySelector(":scope > .box-body > .iv-take")?.remove();
      const take = document.createElement("div");
      take.className = "iv-take";
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.src = url;
      const dl = document.createElement("a");
      dl.href = url;
      dl.download = "interview-answer.webm";
      dl.textContent = "Download";
      take.append(audio, dl);
      bar.after(take);
    };
    recorder.start();
    rec.textContent = "■ Stop";
    rec.classList.add("is-rec");
    if (!timer) clock.click();
  });
}

// ---------- criterios (lista para tildar) ----------

// En ::: criterios, los ítems "- [ ] …" se vuelven casillas. Lo tildado se
// recuerda en el navegador (por nota y por texto del ítem).
function setupChecklist(box) {
  if (box.dataset.ready) return;
  box.dataset.ready = "1";
  const items = [...box.querySelectorAll(":scope > .box-body li")];
  const key = "desarrollo.check." + location.hash;
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key) || "{}");
  } catch {}
  const progress = document.createElement("span");
  progress.className = "ck-progress";
  const boxes = [];
  const update = () => {
    const n = boxes.filter((c) => c.checked).length;
    progress.textContent = boxes.length ? `${n}/${boxes.length}` : "";
  };
  for (const li of items) {
    const walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
    let first = walker.nextNode();
    while (first && !first.textContent.trim()) first = walker.nextNode();
    const m = first?.textContent.match(MARK);
    if (!m) continue;
    first.textContent = first.textContent.slice(m[0].length);
    const id = li.textContent.trim().slice(0, 80);
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = id in saved ? saved[id] : m[1] !== " ";
    cb.addEventListener("change", () => {
      saved[id] = cb.checked;
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {}
      li.classList.toggle("is-done", cb.checked);
      update();
    });
    li.classList.add("ck-item");
    li.classList.toggle("is-done", cb.checked);
    li.prepend(cb);
    boxes.push(cb);
  }
  box.querySelector(":scope > .box-title")?.append(progress);
  update();
}

// ---------- copiar código ----------

function setupCopy(fig) {
  const cap = fig.querySelector(":scope > figcaption");
  if (!cap || cap.querySelector(".copy")) return;
  const btn = button("Copy", "Copy the code");
  btn.className = "copy";
  btn.addEventListener("click", async () => {
    const editor = fig.querySelector(":scope > textarea.code-editor");
    const text = editor ? editor.value : fig.querySelector(":scope > .code-src")?.textContent ?? fig.querySelector("pre")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied ✓";
    } catch {
      btn.textContent = "Couldn't copy";
    }
    setTimeout(() => (btn.textContent = "Copy"), 1400);
  });
  cap.append(btn);
}

// ---------- demostraciones ----------

function setupProof(proof, steps = true) {
  if (proof.dataset.ready) return;
  proof.dataset.ready = "1";
  const head = proof.querySelector(":scope > .proof-head, :scope > .box-title");
  if (!head) return;
  const tools = document.createElement("span");
  tools.className = "proof-tools";
  const foldBtn = button("Fold", "Fold or unfold");
  if (steps) {
    const stepBtn = button("Step by step", "Show one step at a time (→ / space)");
    tools.append(stepBtn);
    stepBtn.addEventListener("click", () => (proof.classList.contains("is-stepping") ? stopSteps(proof) : startSteps(proof)));
  }
  tools.append(foldBtn);
  head.append(tools);
  foldBtn.addEventListener("click", () => {
    const folded = proof.classList.toggle("is-folded");
    foldBtn.textContent = folded ? "Unfold" : "Fold";
    if (folded) stopSteps(proof);
  });
}

function button(text, title) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.title = title;
  return b;
}

// Unidades que se van revelando: cada renglón de una tabla de pasos, cada
// ítem de una lista y cada bloque suelto.
function units(proof) {
  const body = proof.querySelector(":scope > .box-body");
  const out = [];
  for (const child of body.children) {
    if (child.matches(".pasos")) out.push(...child.querySelectorAll(":scope > .paso, :scope > .pasos-title"));
    else if (child.matches("ul, ol")) out.push(...child.children);
    else out.push(child);
  }
  return out;
}

function startSteps(proof) {
  if (active && active !== proof) stopSteps(active);
  proof.classList.remove("is-folded");
  proof.classList.add("is-stepping");
  const bar = document.createElement("div");
  bar.className = "step-bar";
  const prev = button("◀", "Previous step (←)");
  const count = document.createElement("span");
  count.className = "step-count";
  const next = button("Next ▶", "Next step (→ or space)");
  const all = button("Show all", "Show the whole proof (Esc)");
  bar.append(prev, count, next, all);
  proof.append(bar);
  proof._steps = { list: units(proof), i: 0, count, prev, next };
  prev.addEventListener("click", () => go(proof, -1));
  next.addEventListener("click", () => go(proof, 1));
  all.addEventListener("click", () => stopSteps(proof));
  proof.querySelector(".proof-tools button").textContent = "Show all";
  active = proof;
  go(proof, 0);
}

function stopSteps(proof) {
  if (!proof.classList.contains("is-stepping")) return;
  proof.classList.remove("is-stepping");
  proof.querySelector(":scope > .step-bar")?.remove();
  for (const u of proof._steps?.list || []) u.classList.remove("step-hidden", "step-current");
  proof.querySelector(".proof-tools button").textContent = "Step by step";
  if (active === proof) active = null;
}

function go(proof, delta) {
  const s = proof._steps;
  s.i = Math.max(0, Math.min(s.list.length - 1, s.i + delta));
  s.list.forEach((u, k) => {
    u.classList.toggle("step-hidden", k > s.i);
    u.classList.toggle("step-current", k === s.i);
  });
  const last = s.i === s.list.length - 1;
  proof.classList.toggle("is-last-step", last);
  s.count.textContent = `Step ${s.i + 1} of ${s.list.length}`;
  s.prev.disabled = s.i === 0;
  s.next.disabled = last;
  active = proof;
  if (delta) s.list[s.i].scrollIntoView({ block: "nearest", behavior: "smooth" });
}

document.addEventListener("keydown", (e) => {
  if (!active || !active.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
    e.preventDefault();
    go(active, 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    go(active, -1);
  } else if (e.key === "Escape") {
    stopSteps(active);
  }
});

// ---------- citas: popup con la ecuación o el teorema citado ----------

let pop = null;
let popTimer = 0;

function refTarget(el) {
  const id = el.dataset.target || (el.getAttribute("href") || "").slice(1);
  return id ? document.getElementById(id) : null;
}

function previewOf(target) {
  const box = document.createElement("div");
  box.className = "ref-pop md";
  const paso = target.closest(".paso");
  if (paso) {
    const grid = document.createElement("div");
    grid.className = "pasos";
    grid.append(paso.cloneNode(true));
    box.append(grid);
  } else {
    const clone = target.cloneNode(true);
    clone.removeAttribute("id");
    clone.querySelectorAll(".proof-tools, .step-bar, figure.plot").forEach((n) => n.remove());
    box.append(clone);
  }
  return box;
}

document.addEventListener("mouseover", (e) => {
  const ref = e.target.closest?.("[data-ref]");
  if (!ref) return;
  const target = refTarget(ref);
  if (!target) return;
  clearTimeout(popTimer);
  popTimer = setTimeout(() => {
    pop?.remove();
    pop = previewOf(target);
    document.body.append(pop);
    const r = ref.getBoundingClientRect();
    const w = Math.min(pop.offsetWidth, window.innerWidth - 24);
    pop.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
    const below = r.bottom + 8;
    pop.style.top = (below + pop.offsetHeight > window.innerHeight ? r.top - pop.offsetHeight - 8 : below) + "px";
  }, 180);
});
document.addEventListener("mouseout", (e) => {
  if (!e.target.closest?.("[data-ref]")) return;
  clearTimeout(popTimer);
  pop?.remove();
  pop = null;
});
document.addEventListener("click", (e) => {
  const ref = e.target.closest?.("[data-ref]");
  if (!ref) return;
  const target = refTarget(ref);
  if (!target) return;
  e.preventDefault();
  pop?.remove();
  pop = null;
  const el = target.closest(".paso") || target;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
});
