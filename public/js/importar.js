// ⤒ Cargar: trae notas desde una exportación de Notion (el .zip tal cual, o
// la carpeta descomprimida) o desde archivos Markdown / CSV sueltos. Arma el
// árbol con notion.js, sube las imágenes y crea las notas por la API, debajo
// de la nota que elijas (o en la raíz).
import { api } from "./api.js";
import { modal } from "./dialogo.js";
import { buildTree, countNodes, IMAGE_EXT } from "./notion.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isText = (p) => /\.(md|markdown|csv)$/i.test(p);

// ---------- .zip (sin dependencias: DecompressionStream) ----------

export async function unzip(buf, prefix = "") {
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("el .zip no se pudo leer");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = [];
  const dec = new TextDecoder("utf-8");
  for (let k = 0; k < count; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("el .zip está dañado");
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nlen));
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/")) continue;
    const lnlen = dv.getUint16(local + 26, true);
    const lxlen = dv.getUint16(local + 28, true);
    const data = new Uint8Array(buf, local + 30 + lnlen + lxlen, csize);
    let bytes;
    if (method === 0) bytes = data.slice();
    else if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    else throw new Error(`${name}: compresión no soportada`);
    const path = prefix + name;
    // Notion a veces mete un .zip adentro de otro.
    if (/\.zip$/i.test(name)) out.push(...(await unzip(bytes.buffer, prefix)));
    else out.push({ path, blob: new Blob([bytes]) });
  }
  return out;
}

// Junta los archivos elegidos (sueltos, de una carpeta o de un .zip).
async function collect(fileList) {
  const out = [];
  for (const f of fileList) {
    const path = f.webkitRelativePath || f._path || f.name;
    if (/\.zip$/i.test(f.name)) out.push(...(await unzip(await f.arrayBuffer())));
    else out.push({ path, blob: f });
  }
  return out;
}

// Al arrastrar una carpeta se recorre con la API de entradas.
async function fromDrop(items) {
  const files = [];
  const walk = async (entry, prefix) => {
    if (entry.isFile) {
      const f = await new Promise((res, rej) => entry.file(res, rej));
      f._path = prefix + f.name;
      files.push(f);
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (!batch.length) break;
        for (const e of batch) await walk(e, prefix + entry.name + "/");
      }
    }
  };
  for (const it of items) {
    const e = it.webkitGetAsEntry?.();
    if (e) await walk(e, "");
  }
  return files;
}

// ---------- ventana ----------

export function openImport({ list, current, onDone }) {
  let picked = [];
  const opts = [`<option value="">En la raíz del árbol</option>`]
    .concat(
      list.map((n) => {
        let depth = 0;
        for (let p = list.find((x) => x.id === n.parent_id); p; p = list.find((x) => x.id === p.parent_id)) depth++;
        return `<option value="${esc(n.id)}"${n.id === current ? " selected" : ""}>${"  ".repeat(depth)}${esc(n.title)}</option>`;
      }),
    )
    .join("");
  const body = document.createElement("div");
  body.innerHTML =
    `<div class="imp-drop"><div>Arrastrá acá el <b>.zip</b> que exporta Notion, una <b>carpeta</b>, o archivos <b>.md</b> / <b>.csv</b>.</div>` +
    `<div class="imp-btns"><button type="button" class="btn-ghost" data-pick="files">Elegir archivos o .zip</button><button type="button" class="btn-ghost" data-pick="dir">Elegir carpeta</button></div></div>` +
    `<input type="file" data-in="files" multiple accept=".zip,.md,.markdown,.csv,.png,.jpg,.jpeg,.gif,.webp" hidden>` +
    `<input type="file" data-in="dir" webkitdirectory multiple hidden>` +
    `<ul class="imp-files"></ul>` +
    `<label class="imp-dest">Colgar de <select>${opts}</select></label>` +
    `<p class="imp-note">En Notion: ⋯ → <b>Export</b> → <b>Markdown &amp; CSV</b>, con subpáginas. Se mantiene la jerarquía, las bases de datos (como tablas, con una nota por fila), las imágenes y los links entre páginas. Los adjuntos que no son imágenes no se importan.</p>`;
  const listEl = body.querySelector(".imp-files");
  const drop = body.querySelector(".imp-drop");

  const show = async (files) => {
    dlg.status("Leyendo…");
    try {
      picked = await collect(files);
      const texts = picked.filter((f) => isText(f.path)).length;
      listEl.innerHTML = picked
        .slice(0, 60)
        .map((f) => `<li>${esc(f.path)}</li>`)
        .join("") + (picked.length > 60 ? `<li>… y ${picked.length - 60} más</li>` : "");
      dlg.status(texts ? `${texts} páginas o tablas, ${picked.length - texts} otros archivos` : "No hay archivos .md ni .csv.", texts ? "" : "error");
    } catch (e) {
      picked = [];
      dlg.status(e.message, "error");
    }
  };
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) body.querySelector(`[data-in="${b.dataset.pick}"]`).click();
  });
  body.addEventListener("change", (e) => {
    if (e.target.matches("input[type=file]") && e.target.files.length) show([...e.target.files]);
  });
  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("is-over");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", async (e) => {
    e.preventDefault();
    drop.classList.remove("is-over");
    const items = [...e.dataTransfer.items];
    show(items.some((i) => i.webkitGetAsEntry?.()?.isDirectory) ? await fromDrop(items) : [...e.dataTransfer.files]);
  });

  const dlg = modal({
    title: "Cargar notas (Notion, Markdown, CSV)",
    body,
    actions: [
      { id: "cancel", label: "Cancelar" },
      { id: "ok", label: "Cargar", primary: true },
    ],
    onAction: async (act) => {
      if (act === "cancel") return dlg.close();
      if (!picked.some((f) => isText(f.path))) return dlg.status("Elegí primero qué cargar.", "error");
      dlg.busy(true);
      try {
        const n = await runImport(picked, body.querySelector("select").value || null, (m) => dlg.status(m));
        dlg.busy(false);
        dlg.status(`Listo: ${n} notas cargadas.`, "ok");
        setTimeout(() => dlg.close(), 900);
        onDone?.();
      } catch (e) {
        dlg.busy(false);
        dlg.status("No se pudo cargar: " + e.message, "error");
      }
    },
  });
}

async function runImport(picked, parentId, progress) {
  progress("Leyendo los archivos…");
  const files = [];
  const blobs = new Map();
  for (const f of picked) {
    if (isText(f.path)) files.push({ path: f.path, text: await f.blob.text() });
    else {
      files.push({ path: f.path });
      blobs.set(f.path.replace(/\\/g, "/").replace(/^\/+/, ""), f.blob);
    }
  }
  const { roots } = buildTree(files);
  const total = countNodes(roots);
  // Imágenes: se suben una vez cada una.
  const urls = new Map();
  const upload = async (path) => {
    if (urls.has(path)) return urls.get(path);
    const blob = [...blobs].find(([p]) => p === path || p.endsWith("/" + path))?.[1];
    const type = IMAGE_EXT[(path.match(/\.([^.]+)$/)?.[1] || "").toLowerCase()];
    let url = null;
    if (blob && type) {
      try {
        url = await api.upload(new Blob([blob], { type }));
      } catch {
        url = null;
      }
    }
    urls.set(path, url);
    return url;
  };
  let done = 0;
  const create = async (n, parent) => {
    let content = n.content;
    for (const m of [...content.matchAll(/!\[([^\]]*)\]\(asset:([^)]+)\)/g)]) {
      const url = await upload(m[2]);
      content = content.split(m[0]).join(url ? `![${m[1]}](${url})` : `*(imagen no encontrada: ${m[2].split("/").pop()})*`);
    }
    progress(`Creando notas ${++done}/${total}…`);
    const note = await api.create(parent, n.title, content);
    for (const k of n.children) await create(k, note.id);
  };
  for (const r of roots) await create(r, parentId);
  return total;
}
