// Panel de control del curso (#/panel): junta las fichas de todas las notas
// (tipo, estado, mes, nota, horas, entrega…) y muestra el avance de los 6
// meses, los proyectos en columnas por estado, las próximas entregas y las
// notas de exámenes y entrevistas. Todo sale de las fichas (meta.js): no
// hay datos aparte que mantener.
import { TIPOS, ESTADOS } from "./meta.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MESES = 6;
const isDone = (it) => it.meta.estado === "hecho" || it.meta.estado === "entregado";
const link = (it) => `<a href="#/n/${esc(it.id)}">${esc(it.title)}</a>`;
const icon = (it) => `<span class="tipo-icon" aria-hidden="true" title="${esc(TIPOS[it.meta.tipo]?.nombre ?? "")}">${TIPOS[it.meta.tipo]?.icono ?? "·"}</span>`;
const st = (it) => (it.meta.estado ? `<span class="st" data-estado="${esc(it.meta.estado)}">${esc(ESTADOS[it.meta.estado]?.nombre ?? it.meta.estado)}</span>` : "");
const fmtNum = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d).replace(/\.0+$/, "").replace(".", ",") : "–");
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function parseDate(s) {
  const m = String(s ?? "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
const fmtDate = (d) => d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });

export function renderPanel(root, items, treeList) {
  // Lo que cuenta para el avance: todo lo que tiene tipo, salvo los módulos (que agrupan).
  const work = items.filter((it) => it.meta.tipo && it.meta.tipo !== "modulo");
  const byTipo = (t) => work.filter((it) => it.meta.tipo === t);
  const done = work.filter(isDone).length;
  const horas = work.reduce((a, it) => a + (Number.isFinite(it.meta.horas) ? it.meta.horas : 0), 0);
  const examenes = byTipo("examen");
  const notasEx = examenes.map((it) => it.meta.nota).filter(Number.isFinite);
  const entrevistas = byTipo("entrevista");
  const notasIv = entrevistas.map((it) => it.meta.nota).filter(Number.isFinite);
  const proyectos = byTipo("proyecto");
  const desafiosBloques = items.reduce((a, it) => a + it.desafios, 0);
  const preguntas = items.reduce((a, it) => a + it.preguntas, 0);

  // Mes actual: a partir de "inicio: AAAA-MM-DD" en alguna ficha (la del curso).
  const inicio = parseDate(items.find((it) => it.meta.inicio)?.meta.inicio);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let mesActual = null;
  if (inicio) {
    const m = (today.getFullYear() - inicio.getFullYear()) * 12 + today.getMonth() - inicio.getMonth() + (today.getDate() >= inicio.getDate() ? 1 : 0);
    mesActual = Math.max(1, Math.min(MESES, m));
  }

  const kpi = (label, value, extra = "", bar = null) =>
    `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}${extra ? `<small>${extra}</small>` : ""}</div>` +
    (bar !== null ? `<div class="kpi-bar"><span style="width:${bar}%"></span></div>` : "") +
    `</div>`;

  const kpis =
    `<div class="kpis">` +
    kpi("Avance", `${pct(done, work.length)}%`, `${done} de ${work.length}`, pct(done, work.length)) +
    kpi("Mes", mesActual ? `${mesActual}` : "–", `de ${MESES}`, mesActual ? pct(mesActual, MESES) : null) +
    kpi("Horas", fmtNum(horas), "h") +
    kpi("Exámenes", fmtNum(avg(notasEx)), notasEx.length ? `promedio · ${notasEx.length} rendidos` : "sin rendir") +
    kpi("Entrevistas", fmtNum(avg(notasIv)), notasIv.length ? `promedio · ${notasIv.length} de ${entrevistas.length}` : `${entrevistas.length} sin nota`) +
    kpi("Proyectos", `${proyectos.filter((p) => p.meta.estado === "entregado").length}`, `entregados de ${proyectos.length}`, pct(proyectos.filter(isDone).length, proyectos.length)) +
    `</div>`;

  // ---------- los 6 meses ----------
  let months = "";
  for (let m = 1; m <= MESES; m++) {
    const list = items.filter((it) => it.meta.mes === m && it.meta.tipo);
    const w = list.filter((it) => it.meta.tipo !== "modulo");
    const h = w.filter(isDone).length;
    const c = w.filter((it) => it.meta.estado === "en curso").length;
    const lis = list
      .slice(0, 9)
      .map((it) => `<li>${icon(it)}${link(it)}</li>`)
      .join("");
    months +=
      `<div class="month${m === mesActual ? " is-now" : ""}">` +
      `<div class="month-title">Mes ${m}<span>${h}/${w.length}</span></div>` +
      `<div class="month-bar"><span class="b-hecho" style="width:${pct(h, w.length)}%"></span><span class="b-curso" style="width:${pct(c, w.length)}%"></span></div>` +
      (lis ? `<ul class="month-list">${lis}</ul>` : `<p class="muted" style="font-size:12px;margin:0">Nada cargado.</p>`) +
      (list.length > 9 ? `<p class="muted" style="font-size:12px;margin:4px 0 0">y ${list.length - 9} más</p>` : "") +
      `</div>`;
  }

  // ---------- por tipo ----------
  const types = ["material", "desafio", "examen", "entrevista", "proyecto"]
    .map((t) => {
      const list = byTipo(t);
      const per = Object.keys(ESTADOS).map((e) => [e, list.filter((it) => it.meta.estado === e).length]);
      const extra = t === "desafio" && desafiosBloques ? ` · ${desafiosBloques} ejercicios` : t === "examen" && preguntas ? ` · ${preguntas} preguntas` : "";
      return (
        `<div class="type-card"><h3><span aria-hidden="true">${TIPOS[t].icono}</span> ${TIPOS[t].plural}<span class="n">${list.length}</span></h3>` +
        `<div class="split">${per.filter(([, n]) => n).map(([e, n]) => `<span class="st" data-estado="${e}">${n} ${ESTADOS[e].nombre.toLowerCase()}</span>`).join("") || "<span>—</span>"}${extra ? `<span>${extra.slice(3)}</span>` : ""}</div></div>`
      );
    })
    .join("");

  // ---------- proyectos por estado ----------
  const cols = Object.entries(ESTADOS)
    .map(([e, { nombre }]) => {
      const list = proyectos.filter((p) => (p.meta.estado || "pendiente") === e);
      const cards = list
        .map((p) => {
          const meta = [];
          if (p.meta.mes) meta.push(`Mes ${p.meta.mes}`);
          const d = parseDate(p.meta.entrega);
          if (d) meta.push(`entrega ${fmtDate(d)}`);
          if (Number.isFinite(p.meta.nota)) meta.push(`nota ${fmtNum(p.meta.nota)}`);
          for (const s of (p.meta.stack || []).slice(0, 4)) meta.push(`<code>${esc(s)}</code>`);
          return `<a class="card" href="#/n/${esc(p.id)}"><span class="card-title">${esc(p.title)}</span><span class="card-meta">${meta.join("")}</span></a>`;
        })
        .join("");
      return `<div class="col"><div class="col-title"><span class="st" data-estado="${e}">${nombre}</span><span class="muted">${list.length}</span></div>${cards}</div>`;
    })
    .join("");

  // ---------- próximas entregas ----------
  const dated = work
    .map((it) => ({ it, d: parseDate(it.meta.entrega) }))
    .filter(({ it, d }) => d && !isDone(it))
    .sort((a, b) => a.d - b.d);
  const dueRows = dated
    .slice(0, 10)
    .map(({ it, d }) => {
      const days = Math.round((d - today) / 86400000);
      const when = days < 0 ? `<span class="grade-bad">vencida hace ${-days} d</span>` : days === 0 ? "hoy" : days === 1 ? "mañana" : `en ${days} días`;
      return `<tr><td>${icon(it)} ${link(it)}</td><td>${st(it)}</td><td>${fmtDate(d)}</td><td class="num">${when}</td></tr>`;
    })
    .join("");

  // ---------- notas ----------
  const graded = [...examenes, ...entrevistas, ...proyectos, ...byTipo("desafio")].filter((it) => Number.isFinite(it.meta.nota));
  const gradeRows = graded
    .sort((a, b) => (a.meta.mes ?? 99) - (b.meta.mes ?? 99))
    .map((it) => `<tr><td>${icon(it)} ${link(it)}</td><td>${it.meta.mes ? `Mes ${it.meta.mes}` : ""}</td><td class="num ${it.meta.nota >= 6 ? "grade-ok" : "grade-bad"}">${fmtNum(it.meta.nota)}</td></tr>`)
    .join("");

  // ---------- últimas ediciones ----------
  const recent = [...treeList]
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))
    .slice(0, 8)
    .map((n) => `<tr><td><a href="#/n/${esc(n.id)}">${esc(n.title)}</a></td><td class="num muted">${esc(String(n.updated_at).slice(0, 16).replace("T", " "))}</td></tr>`)
    .join("");

  const empty = !items.length
    ? `<div class="panel-empty">Todavía no hay notas con ficha. En el editor, <b>Ficha…</b> le pone a una nota su tipo, estado y mes; por ejemplo:<br><br><code>---<br>tipo: proyecto<br>mes: 2<br>estado: en curso<br>entrega: 2027-02-15<br>stack: Python, FastAPI<br>---</code><br><br>Con <code>inicio: AAAA-MM-DD</code> en la ficha del curso, el panel marca en qué mes estás.</div>`
    : "";

  root.innerHTML =
    `<div class="panel-inner">` +
    `<header class="panel-head"><button type="button" class="btn-icon side-show" data-side-show title="Mostrar el mapa (Ctrl+B)" aria-label="Mostrar el mapa">☰</button><h1>Panel del curso</h1><span class="panel-sub">Python e IA · ${MESES} meses${inicio ? ` · desde el ${fmtDate(inicio)}` : ""}</span></header>` +
    empty +
    kpis +
    `<h2>Los ${MESES} meses <small>hecho / total de cada mes</small></h2><div class="months">${months}</div>` +
    `<h2>Por tipo</h2><div class="types">${types}</div>` +
    `<h2>Proyectos <small>presentados como trabajo: repo, stack, decisiones y entrega</small></h2><div class="board">${cols}</div>` +
    `<div class="cols-2"><div><h2>Próximas entregas</h2>${dueRows ? `<table class="table"><tbody>${dueRows}</tbody></table>` : `<p class="muted">Nada con fecha de entrega pendiente.</p>`}</div>` +
    `<div><h2>Notas <small>exámenes, entrevistas, desafíos y proyectos</small></h2>${gradeRows ? `<table class="table"><tbody>${gradeRows}</tbody></table>` : `<p class="muted">Todavía sin notas.</p>`}</div></div>` +
    `<h2>Últimas ediciones</h2><table class="table"><tbody>${recent}</tbody></table>` +
    `</div>`;
}
