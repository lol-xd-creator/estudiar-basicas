// Ventanas modales de la app: elegir notas del árbol (para descargar) y una
// ventana genérica con contenido propio (para cargar). Sin dependencias.

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// modal({ title, body, actions }) arma la ventana y devuelve { root, close,
// status(texto) }. actions: [{ id, label, primary }]; cada botón dispara
// onAction(id). Escape o el fondo cierran (si no está ocupada).
export function modal({ title, body, actions = [], onAction = () => {}, onClose = () => {} }) {
  const back = document.createElement("div");
  back.className = "dlg-back";
  back.innerHTML =
    `<div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(title)}">` +
    `<header class="dlg-head"><h2>${esc(title)}</h2><button type="button" class="btn-icon dlg-x" aria-label="Cerrar">✕</button></header>` +
    `<div class="dlg-body"></div>` +
    `<footer class="dlg-foot"><span class="dlg-status" aria-live="polite"></span><span class="spacer"></span>` +
    actions.map((a) => `<button type="button" class="${a.primary ? "btn-primary" : "btn-ghost"}" data-dlg="${a.id}">${esc(a.label)}</button>`).join("") +
    `</footer></div>`;
  const bodyEl = back.querySelector(".dlg-body");
  if (typeof body === "string") bodyEl.innerHTML = body;
  else if (body) bodyEl.append(body);
  let busy = false;
  const close = () => {
    if (busy) return;
    document.removeEventListener("keydown", onKey, true);
    back.remove();
    onClose();
  };
  const onKey = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  };
  back.addEventListener("click", (e) => {
    if (e.target === back || e.target.closest(".dlg-x")) close();
    const b = e.target.closest("[data-dlg]");
    if (b && !b.disabled) onAction(b.dataset.dlg);
  });
  document.addEventListener("keydown", onKey, true);
  document.body.append(back);
  return {
    root: back,
    body: bodyEl,
    close,
    status: (t, kind = "") => {
      const s = back.querySelector(".dlg-status");
      s.textContent = t;
      s.dataset.kind = kind;
    },
    busy: (on) => {
      busy = on;
      for (const b of back.querySelectorAll("[data-dlg], .dlg-x")) b.disabled = on;
    },
  };
}

// pickNotes(list, opts) muestra el árbol con casillas y resuelve con el
// conjunto de ids elegidos (o null si se cancela). Tildar una nota tilda
// toda su rama; destildar, lo mismo. opts.onOk(ids, dlg) hace el trabajo
// con la ventana abierta (para mostrar el progreso).
export function pickNotes(list, { title = "Elegir notas", okText = "Aceptar", initial = null, onOk } = {}) {
  const kids = new Map();
  for (const n of list) {
    const p = n.parent_id || null;
    if (!kids.has(p)) kids.set(p, []);
    kids.get(p).push(n);
  }
  for (const arr of kids.values()) arr.sort((a, b) => a.position - b.position);
  const sel = new Set(initial ?? list.map((n) => n.id));

  const build = (pid, depth) => {
    const items = kids.get(pid) || [];
    if (!items.length) return "";
    return (
      `<ul class="pick-list">` +
      items
        .map((n) => {
          const has = (kids.get(n.id) || []).length > 0;
          return (
            `<li data-id="${esc(n.id)}"${has && depth > 0 ? ' class="closed"' : ""}>` +
            `<div class="pick-row" style="--depth:${depth}">` +
            `<button type="button" class="pick-tw${has ? "" : " is-leaf"}" tabindex="-1" aria-hidden="true">${has ? "▾" : ""}</button>` +
            `<label><input type="checkbox" data-id="${esc(n.id)}"> <span>${esc(n.title)}</span>${has ? ` <small class="pick-n"></small>` : ""}</label>` +
            `</div>${build(n.id, depth + 1)}</li>`
          );
        })
        .join("") +
      `</ul>`
    );
  };
  const wrap = document.createElement("div");
  wrap.className = "pick";
  wrap.innerHTML =
    `<div class="pick-tools"><button type="button" class="btn-ghost" data-all="1">Todo</button><button type="button" class="btn-ghost" data-all="0">Nada</button>` +
    `<span class="pick-count"></span></div><div class="pick-tree">${build(null, 0)}</div>`;

  const desc = (id) => {
    const out = [];
    const walk = (p) => (kids.get(p) || []).forEach((k) => (out.push(k.id), walk(k.id)));
    walk(id);
    return out;
  };
  const sync = () => {
    for (const cb of wrap.querySelectorAll("input[data-id]")) {
      const id = cb.dataset.id;
      const d = desc(id);
      cb.checked = sel.has(id);
      const on = d.filter((x) => sel.has(x)).length;
      cb.indeterminate = d.length > 0 && ((cb.checked && on < d.length) || (!cb.checked && on > 0));
      const n = cb.closest(".pick-row").querySelector(".pick-n");
      if (n) n.textContent = `${on}/${d.length}`;
    }
    wrap.querySelector(".pick-count").textContent = `${sel.size} de ${list.length} notas`;
  };
  wrap.addEventListener("change", (e) => {
    const id = e.target.dataset?.id;
    if (!id) return;
    const on = e.target.checked;
    for (const x of [id, ...desc(id)]) on ? sel.add(x) : sel.delete(x);
    sync();
  });
  wrap.addEventListener("click", (e) => {
    const tw = e.target.closest(".pick-tw");
    if (tw && !tw.classList.contains("is-leaf")) {
      const li = tw.closest("li");
      li.classList.toggle("closed");
      tw.textContent = li.classList.contains("closed") ? "▸" : "▾";
    }
    const all = e.target.closest("[data-all]");
    if (all) {
      sel.clear();
      if (all.dataset.all === "1") list.forEach((n) => sel.add(n.id));
      sync();
    }
  });
  for (const li of wrap.querySelectorAll("li.closed > .pick-row .pick-tw")) li.textContent = "▸";
  sync();

  return new Promise((resolve) => {
    let done = false;
    const dlg = modal({
      title,
      body: wrap,
      actions: [
        { id: "cancel", label: "Cancelar" },
        { id: "ok", label: okText, primary: true },
      ],
      onClose: () => !done && resolve(null),
      onAction: async (act) => {
        if (act === "cancel") return dlg.close();
        if (!sel.size) return dlg.status("Elegí al menos una nota.", "error");
        if (!onOk) {
          done = true;
          dlg.close();
          return resolve(new Set(sel));
        }
        dlg.busy(true);
        try {
          await onOk(new Set(sel), dlg);
          done = true;
          dlg.busy(false);
          dlg.close();
          resolve(new Set(sel));
        } catch (e) {
          dlg.busy(false);
          dlg.status(e.message, "error");
        }
      },
    });
  });
}
