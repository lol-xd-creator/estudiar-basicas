// Ficha de una nota: un bloque al principio del contenido, entre "---",
// con datos para el panel del curso.
//
//   ---
//   tipo: proyecto          material | desafio | examen | entrevista | proyecto | modulo
//   estado: en curso        pendiente | en curso | hecho | entregado
//   mes: 2                  1 a 6
//   semana: 7
//   nota: 8.5               calificación (de 0 a 10)
//   horas: 12
//   entrega: 2027-02-15
//   stack: Python, FastAPI, scikit-learn
//   repo: https://github.com/…
//   ---
//
// Lo usan el servidor (panel y árbol) y el navegador (la ficha arriba de la
// nota). Sin dependencias: corre igual en Node y en el navegador.

export const TIPOS = {
  modulo: { nombre: "Módulo", plural: "Módulos", icono: "◆" },
  material: { nombre: "Material", plural: "Material de estudio", icono: "▤" },
  desafio: { nombre: "Desafío", plural: "Desafíos", icono: "⚑" },
  examen: { nombre: "Examen", plural: "Exámenes", icono: "✎" },
  entrevista: { nombre: "Entrevista", plural: "Entrevistas", icono: "◉" },
  proyecto: { nombre: "Proyecto", plural: "Proyectos", icono: "▣" },
};

export const ESTADOS = {
  pendiente: { nombre: "Pendiente", orden: 0 },
  "en curso": { nombre: "En curso", orden: 1 },
  hecho: { nombre: "Hecho", orden: 2 },
  entregado: { nombre: "Entregado", orden: 3 },
};

const norm = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[-_]+/g, " ");

const FM = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/;

// parseMeta(content) → { meta, body, lines }: meta con los campos
// normalizados (null si no hay ficha), body sin la ficha y lines = cuántos
// renglones ocupaba (para no correr los números de renglón del editor).
export function parseMeta(content) {
  const src = String(content ?? "").replace(/\r\n/g, "\n");
  const m = src.match(FM);
  if (!m) return { meta: null, body: src, lines: 0 };
  const raw = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^\s*([\p{L}_][\p{L}\p{N}_ -]*?)\s*:\s*(.*?)\s*(?:#.*)?$/u);
    if (kv) raw[norm(kv[1])] = kv[2];
  }
  const meta = { ...raw };
  if (raw.tipo !== undefined) {
    const t = norm(raw.tipo);
    meta.tipo = t in TIPOS ? t : t.replace(/s$/, "") in TIPOS ? t.replace(/s$/, "") : t;
  }
  if (raw.estado !== undefined) {
    const e = norm(raw.estado);
    meta.estado = e === "en progreso" || e === "haciendo" ? "en curso" : e === "terminado" || e === "listo" ? "hecho" : e;
  }
  for (const k of ["mes", "semana", "horas"]) {
    if (raw[k] !== undefined) {
      const n = Number(String(raw[k]).replace(",", "."));
      meta[k] = Number.isFinite(n) ? n : null;
    }
  }
  if (raw.nota !== undefined) {
    const s = String(raw.nota).replace(",", ".");
    const f = s.match(/^\s*([\d.]+)\s*\/\s*([\d.]+)\s*$/); // "7/10"
    const n = f ? (Number(f[1]) / Number(f[2])) * 10 : Number(s);
    meta.nota = Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  }
  if (raw.stack !== undefined) meta.stack = String(raw.stack).split(/\s*,\s*/).filter(Boolean);
  return { meta, body: src.slice(m[0].length), lines: m[0].split("\n").length - (m[0].endsWith("\n") ? 1 : 0) };
}

// Cuenta lo que hay adentro de una nota (para el panel).
export function countBlocks(body) {
  const count = (re) => (body.match(re) || []).length;
  return {
    preguntas: count(/^:{3,}\s*pregunta\b/gim),
    desafios: count(/^:{3,}\s*desaf[ií]o\b/gim),
    entrevistas: count(/^:{3,}\s*entrevista\b/gim),
  };
}
