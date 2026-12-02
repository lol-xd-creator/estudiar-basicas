// Convierte una exportación de Notion (Markdown & CSV) en un árbol de notas.
// Sin DOM ni red: recibe los archivos ya leídos y devuelve qué notas crear;
// importar.js se encarga de leer el .zip o la carpeta, subir las imágenes y
// crear las notas. También sirve para Markdown y CSV sueltos.
//
// Cómo exporta Notion:
//   Página abc123….md            una página ("# Título" en el primer renglón)
//   Página abc123…/              sus subpáginas
//   Base abc123….csv             una base de datos (también Base…_all.csv)
//   Base abc123…/Fila def456….md cada fila, con sus propiedades al principio
//   Página abc123…/imagen.png    imágenes y adjuntos
// Los nombres llevan un id de 32 caracteres hexadecimales que se saca.

const ID = /\s+[0-9a-f]{32}$/i;
export const IMAGE_EXT = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };

const extOf = (p) => (p.match(/\.([^./]+)$/)?.[1] || "").toLowerCase();
const dirOf = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
const baseOf = (p) => p.slice(p.lastIndexOf("/") + 1);
export const cleanName = (s) => s.replace(/\.(md|markdown|csv)$/i, "").replace(/_all$/, "").replace(ID, "").trim();

// Resuelve "a/./b/../c" y saca la barra inicial.
function normPath(p) {
  const out = [];
  for (const part of p.replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}
const safeDecode = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// ---------- CSV ----------

export function parseCSV(text) {
  text = text.replace(/^﻿/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const cellMd = (s) => String(s).replace(/\r?\n/g, " · ").replace(/\|/g, "\\|").trim();

// ---------- Markdown de Notion ----------

// Saca "# Título" del principio. Devuelve { title, body }.
function splitTitle(md) {
  const m = md.match(/^﻿?\s*#\s+(.+?)\s*(?:\n|$)/);
  return m ? { title: m[1].trim(), body: md.slice(m[0].length) } : { title: null, body: md.replace(/^﻿/, "") };
}

// Las filas de una base empiezan con "Propiedad: valor" (un renglón cada
// una); se pasan a una tabla.
function propsToTable(body) {
  const lines = body.replace(/^\n+/, "").split("\n");
  const props = [];
  let i = 0;
  for (; i < lines.length; i++) {
    const m = lines[i].match(/^([^\s:#>|*`\-][^:]{0,60}?):\s(.*)$/);
    if (!m) break;
    props.push([m[1], m[2]]);
  }
  if (!props.length || (lines[i] !== undefined && lines[i].trim() !== "")) return body;
  const table = "| Propiedad | Valor |\n|---|---|\n" + props.map(([k, v]) => `| ${cellMd(k)} | ${cellMd(v)} |`).join("\n");
  return table + "\n" + lines.slice(i).join("\n");
}

// HTML que Notion deja en el Markdown y que la app no muestra (no acepta
// HTML crudo): callouts <aside>, <br>, y etiquetas de formato.
function fixHTML(md) {
  return md
    .replace(/<aside>\s*/g, "\n::: observacion\n")
    .replace(/\s*<\/aside>/g, "\n:::\n")
    .replace(/<details>\s*<summary>([\s\S]*?)<\/summary>/g, (_, s) => `\n::: detalle ${s.replace(/\s+/g, " ").trim()}\n`)
    .replace(/<\/details>/g, "\n:::\n")
    .replace(/<br\s*\/?>/gi, "  \n")
    .replace(/<\/?(span|div|u|mark|p|font)(\s[^>]*)?>/gi, "")
    .replace(/<img\s[^>]*src="([^"]+)"[^>]*>/gi, "![]($1)");
}

// ---------- árbol ----------

// buildTree(files) → { roots, assets }
//   files: [{ path, text }] para .md/.csv y [{ path }] para el resto.
//   roots: [{ key, title, content, children }] en el orden en que se crean;
//   el contenido trae los links entre páginas como [[Título]] y las
//   imágenes como ![alt](asset:<ruta>) para reemplazar después de subirlas.
export function buildTree(files) {
  files = files.map((f) => ({ ...f, path: normPath(f.path) })).filter((f) => f.path && !/(^|\/)(__MACOSX|\.DS_Store)/.test(f.path));
  // Si todo está adentro de una carpeta que no es una página (la del zip), se saca.
  for (;;) {
    const tops = new Set(files.map((f) => (f.path.includes("/") ? f.path.split("/")[0] : "")));
    if (tops.size !== 1 || tops.has("")) break;
    const top = [...tops][0];
    if (files.some((f) => /\.(md|markdown|csv)$/i.test(f.path) && dirOf(f.path) === "" )) break;
    files = files.map((f) => ({ ...f, path: f.path.slice(top.length + 1) }));
  }
  const byPath = new Map(files.map((f) => [f.path, f]));
  const assets = new Set(files.filter((f) => !/\.(md|markdown|csv)$/i.test(f.path)).map((f) => f.path));

  // Un nodo por página (.md), base (.csv) o carpeta suelta. key = ruta sin extensión.
  const nodes = new Map();
  const node = (key) => {
    if (!nodes.has(key)) nodes.set(key, { key, title: cleanName(baseOf(key)), content: "", children: [], kind: "folder", order: [] });
    return nodes.get(key);
  };
  for (const f of files) {
    const ext = extOf(f.path);
    if (ext === "md" || ext === "markdown") {
      const n = node(f.path.replace(/\.(md|markdown)$/i, ""));
      n.kind = "page";
      n.file = f;
    } else if (ext === "csv") {
      const key = f.path.replace(/(_all)?\.csv$/i, "");
      const n = node(key);
      if (!n.csv || /_all\.csv$/i.test(f.path)) n.csv = f;
      if (n.kind === "folder") n.kind = "db";
    }
  }
  // Carpetas: cada carpeta "X" cuelga de la página o base "X"; si no hay, es un nodo propio.
  const dirs = new Set();
  for (const f of files) for (let d = dirOf(f.path); d; d = dirOf(d)) dirs.add(d);
  for (const d of dirs) {
    const hasPages = files.some((f) => f.path.startsWith(d + "/") && /\.(md|markdown|csv)$/i.test(f.path));
    if (hasPages) node(d);
  }
  // Padres: el nodo de la carpeta que lo contiene.
  for (const n of nodes.values()) {
    const d = dirOf(n.key);
    n.parent = d && nodes.has(d) ? d : null;
  }
  // Títulos: el "# …" del archivo manda sobre el nombre.
  for (const n of nodes.values()) {
    if (n.file) {
      const { title, body } = splitTitle(n.file.text || "");
      if (title) n.title = title;
      n.body = body;
    }
  }
  const titleOfPath = (p) => {
    const key = p.replace(/\.(md|markdown)$/i, "").replace(/(_all)?\.csv$/i, "");
    return nodes.get(key)?.title;
  };

  // Contenido.
  for (const n of nodes.values()) {
    const dir = dirOf(n.key);
    let body = n.body ?? "";
    const isRow = n.parent && nodes.get(n.parent)?.csv;
    if (isRow) body = propsToTable(body);
    body = fixHTML(body);
    // Imágenes y links relativos.
    body = body.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (all, bang, text, href) => {
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("#")) return all; // externo o ancla
      const target = normPath((dir ? dir + "/" : "") + safeDecode(href.split("#")[0]));
      const ext = extOf(target);
      if (bang && IMAGE_EXT[ext] && byPath.has(target)) return `![${text}](asset:${target})`;
      if (ext === "md" || ext === "markdown" || ext === "csv") {
        const t = titleOfPath(target);
        if (t) {
          n.order.push(t);
          return !text || text === t || cleanName(text) === t ? `[[${t}]]` : `[[${t}|${text}]]`;
        }
      }
      if (byPath.has(target)) return `📎 ${text || baseOf(target)} *(adjunto no importado: ${baseOf(target)})*`;
      return all;
    });
    // Base de datos: tabla con el CSV; la primera columna enlaza a cada fila.
    if (n.csv) {
      const rows = parseCSV(n.csv.text || "");
      if (rows.length) {
        const [head, ...data] = rows;
        const rowTitles = new Set([...nodes.values()].filter((x) => x.parent === n.key).map((x) => x.title));
        const table =
          `| ${head.map(cellMd).join(" | ")} |\n|${head.map(() => "---").join("|")}|\n` +
          data
            .map((r) => {
              const cells = head.map((_, k) => cellMd(r[k] ?? ""));
              if (rowTitles.has((r[0] ?? "").trim())) cells[0] = `[[${(r[0] ?? "").trim()}]]`;
              return `| ${cells.join(" | ")} |`;
            })
            .join("\n");
        n.order.push(...data.map((r) => (r[0] ?? "").trim()));
        body = (body.trim() ? body.trim() + "\n\n" : "") + table + "\n";
      }
    }
    n.content = body.replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  // Hijos ordenados: primero como aparecen en el padre (links o filas), después por nombre.
  const roots = [];
  for (const n of nodes.values()) (n.parent ? nodes.get(n.parent).children : roots).push(n);
  const sortKids = (list, order = []) => {
    const pos = (t) => {
      const i = order.indexOf(t);
      return i < 0 ? Infinity : i;
    };
    list.sort((a, b) => pos(a.title) - pos(b.title) || a.title.localeCompare(b.title, "es"));
    for (const k of list) sortKids(k.children, k.order);
  };
  sortKids(roots);
  const strip = (n) => ({ key: n.key, title: n.title || "Sin título", content: n.content, children: n.children.map(strip) });
  return { roots: roots.map(strip), assets };
}

// Cuenta las notas de un árbol.
export const countNodes = (list) => list.reduce((a, n) => a + 1 + countNodes(n.children), 0);
