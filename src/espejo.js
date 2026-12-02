// Carpeta espejo: todas las notas como archivos Markdown en data/notas, para
// verlas, editarlas, agregarlas o borrarlas desde el explorador de archivos.
// Se sincroniza en los dos sentidos:
//
//   app → carpeta   después de cada cambio por la API (crear, editar, mover,
//                   borrar, cargar) se reescriben los archivos que cambiaron.
//   carpeta → app   se vigila la carpeta: un archivo editado actualiza la
//                   nota; uno nuevo crea una nota; uno renombrado o movido
//                   cambia el título o el padre; uno borrado borra la nota,
//                   guardando antes una copia en data/papelera.
//
// Formato:
//   01 Título.md          una nota (el contenido tal cual, en Markdown)
//   01 Título/            sus subnotas (al lado del .md, como en Notion)
//   .estudiar.json        índice archivo → id de nota (no tocar)
// El número ordena los hermanos como en el árbol. Al crear un archivo a mano
// se le puede poner o no; la app lo renumera.
//
// Todo es sincrónico a propósito: Node no intercala nada en el medio, así
// que la app y la vigilancia nunca pisan una a la otra.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, unlinkSync, rmdirSync, watch, renameSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";

const INDEX = ".estudiar.json";
const hash = (s) => createHash("sha1").update(s).digest("hex");
const toPosix = (p) => p.split(sep).join("/");

// Nombre de archivo válido en Windows, sin cambiar más de lo necesario.
export function safeName(title) {
  let s = String(title)
    .replace(/\s*:\s*/g, " - ")
    .replace(/[?*\u0000-\u001f]/g, "")
    .replace(/"/g, "'")
    .replace(/[<>/\\|]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");
  if (!s) s = "Sin título";
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) s += "_";
  return s.slice(0, 90);
}
// "03 Título.md" → "Título"
export const titleFromFile = (name) => name.replace(/\.md$/i, "").replace(/^\d+\s+-?\s*/, "").trim() || "Sin título";
const numOf = (name) => Number(name.match(/^(\d+)\s/)?.[1] ?? NaN);

export function createMirror(notes, { dir, trash, log = console.log, maxDeletes = 25 }) {
  let index = {};
  const readIndex = () => {
    try {
      index = JSON.parse(readFileSync(join(dir, INDEX), "utf8")).files || {};
    } catch {
      index = {};
    }
  };
  const saveIndex = () => writeFileSync(join(dir, INDEX), JSON.stringify({ version: 1, nota: "Índice de la carpeta espejo de estudiar. No editar.", files: index }, null, 1));

  // ---------- app → carpeta ----------

  function layout() {
    const all = notes.all();
    const kids = new Map();
    for (const n of all) {
      const p = n.parent_id || null;
      if (!kids.has(p)) kids.set(p, []);
      kids.get(p).push(n);
    }
    const files = new Map(); // ruta relativa → { id, content }
    const folders = new Set();
    const walk = (pid, base) => {
      const list = kids.get(pid) || [];
      const width = Math.max(2, String(list.length).length);
      list.forEach((n, i) => {
        const stem = `${String(i + 1).padStart(width, "0")} ${safeName(n.title)}`;
        const rel = base ? `${base}/${stem}` : stem;
        files.set(rel + ".md", { id: n.id, content: n.content });
        if (kids.has(n.id)) {
          folders.add(rel);
          walk(n.id, rel);
        }
      });
    };
    walk(null, "");
    return { files, folders };
  }

  function exportAll() {
    mkdirSync(dir, { recursive: true });
    const { files, folders } = layout();
    const next = {};
    for (const [rel, { id, content }] of files) {
      const abs = join(dir, rel);
      const h = hash(content);
      next[rel] = { id, hash: h };
      const prev = index[rel];
      if (prev && prev.id === id && prev.hash === h && existsSync(abs)) continue;
      // ¿La nota ya tenía un archivo en otra ruta? Se mueve (mantiene fechas).
      const old = Object.entries(index).find(([p, v]) => v.id === id && p !== rel && !files.has(p) && existsSync(join(dir, p)));
      mkdirSync(dirname(abs), { recursive: true });
      if (old && !existsSync(abs)) {
        try {
          renameSync(join(dir, old[0]), abs);
        } catch {}
      }
      if (!existsSync(abs) || readFileSync(abs, "utf8") !== content) writeFileSync(abs, content);
    }
    // Archivos de notas que ya no están (o se movieron).
    for (const rel of Object.keys(index)) {
      if (files.has(rel)) continue;
      const abs = join(dir, rel);
      if (existsSync(abs)) {
        try {
          unlinkSync(abs);
        } catch {}
      }
    }
    // Carpetas vacías que ya no corresponden a ninguna nota.
    const prune = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith(".")) prune(join(d, e.name));
      const rel = toPosix(relative(dir, d));
      if (rel && !folders.has(rel) && readdirSync(d).length === 0) {
        try {
          rmdirSync(d);
        } catch {}
      }
    };
    prune(dir);
    index = next;
    saveIndex();
  }

  // ---------- carpeta → app ----------

  function listFiles() {
    const out = [];
    const walk = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (e.name.startsWith(".")) continue;
        const abs = join(d, e.name);
        if (e.isDirectory()) walk(abs);
        else if (/\.md$/i.test(e.name)) out.push(toPosix(relative(dir, abs)));
      }
    };
    if (existsSync(dir)) walk(dir);
    return out;
  }

  function scan() {
    if (!existsSync(dir)) return { changed: 0 };
    const exists = (id) => {
      try {
        notes.get(id);
        return true;
      } catch {
        return false;
      }
    };
    const files = listFiles().sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b));
    const present = new Set(files);
    const missing = new Map(Object.entries(index).filter(([p, v]) => !present.has(p) && exists(v.id)));
    const folderId = new Map(); // carpeta relativa → id de la nota dueña
    for (const [p, v] of Object.entries(index)) if (present.has(p)) folderId.set(p.replace(/\.md$/i, ""), v.id);
    let changed = 0;

    // El padre de un archivo es la nota dueña de su carpeta; si la carpeta no
    // tiene nota (la creaste a mano), se crea una nota con su nombre.
    const parentFor = (rel) => {
      const d = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
      if (!d) return null;
      if (folderId.has(d)) return folderId.get(d);
      const sibling = files.find((f) => f.replace(/\.md$/i, "") === d);
      if (sibling) return null; // se resuelve cuando se procese ese archivo
      const note = notes.create({ parent_id: parentFor(d + ".md"), title: titleFromFile(d.split("/").pop()), content: "" });
      folderId.set(d, note.id);
      changed++;
      return note.id;
    };

    for (const rel of files) {
      const content = readFileSync(join(dir, rel), "utf8").replace(/^﻿/, "");
      const h = hash(content);
      const idx = index[rel];
      // La nota se borró desde la app y el archivo no se tocó: lo borra exportAll.
      if (idx && !exists(idx.id) && idx.hash === h) continue;
      if (idx && exists(idx.id)) {
        if (idx.hash !== h) {
          notes.update(idx.id, { content });
          index[rel] = { id: idx.id, hash: h };
          changed++;
        }
        continue;
      }
      // ¿Es un archivo renombrado o movido? Mismo contenido que uno que falta.
      const moved = [...missing].find(([, v]) => v.hash === h);
      const title = titleFromFile(rel.split("/").pop());
      const parent = parentFor(rel);
      if (moved) {
        missing.delete(moved[0]);
        const id = moved[1].id;
        const cur = notes.get(id);
        if (cur.title !== title && safeName(cur.title) !== title) notes.update(id, { title });
        if ((cur.parent_id || null) !== parent) notes.move(id, { parent_id: parent, index: Number.isFinite(numOf(rel.split("/").pop())) ? numOf(rel.split("/").pop()) - 1 : 1e9 });
        folderId.set(rel.replace(/\.md$/i, ""), id);
        delete index[moved[0]];
        index[rel] = { id, hash: h }; // así la app lo renombra en vez de duplicarlo
        changed++;
        continue;
      }
      const note = notes.create({ parent_id: parent, title, content });
      folderId.set(rel.replace(/\.md$/i, ""), note.id);
      index[rel] = { id: note.id, hash: h };
      changed++;
    }

    // Borrados: con copia en la papelera. Si falta una nota pero su carpeta de
    // subnotas sigue, no se borra (se vuelve a escribir su archivo).
    const toDelete = [...missing].filter(([p]) => !listFiles().some((f) => f.startsWith(p.replace(/\.md$/i, "") + "/")));
    if (toDelete.length > maxDeletes) {
      log(`carpeta espejo: faltan ${toDelete.length} archivos; no se borra nada (¿se movió la carpeta?). Si fue a propósito, borralas desde la app.`);
    } else if (toDelete.length) {
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      for (const [rel, { id }] of toDelete) {
        if (!exists(id)) continue;
        backup(id, join(trash, stamp, rel.replace(/\.md$/i, "")));
        notes.remove(id);
        changed++;
      }
      log(`carpeta espejo: ${toDelete.length} nota(s) borrada(s); copia en ${join(trash, stamp)}`);
    }
    return { changed };
  }

  // Copia de una nota y sus subnotas antes de borrarla.
  function backup(id, base) {
    const all = notes.all();
    const n = all.find((x) => x.id === id);
    if (!n) return;
    mkdirSync(dirname(base), { recursive: true });
    writeFileSync(base + ".md", n.content);
    all.filter((x) => x.parent_id === id).forEach((k, i) => backup(k.id, join(base, `${String(i + 1).padStart(2, "0")} ${safeName(k.title)}`)));
  }

  // ---------- vigilancia ----------

  let timer = 0;
  let watcher = null;
  let quietUntil = 0;
  const run = (fn) => {
    try {
      fn();
    } catch (e) {
      log("carpeta espejo: " + e.message);
    }
  };
  // Siempre primero se traen los cambios de la carpeta y después se escribe:
  // así un archivo editado o renombrado nunca se pisa con la versión vieja.
  const sync = () => {
    let r = { changed: 0 };
    run(() => (r = scan()));
    run(exportAll);
    quietUntil = Date.now() + 400; // los eventos de lo que escribimos nosotros
    return r;
  };

  return {
    dir,
    // Al arrancar: si ya había carpeta, primero se traen los cambios hechos
    // con la app cerrada; después se escribe todo.
    start({ watchFiles = true } = {}) {
      readIndex();
      const r = existsSync(join(dir, INDEX)) ? sync() : (run(exportAll), { changed: 0 });
      if (r.changed) log(`carpeta espejo: ${r.changed} cambio(s) traído(s) de ${dir}`);
      if (!watchFiles) return;
      try {
        watcher = watch(dir, { recursive: true }, (_ev, name) => {
          if (!name || String(name).split(/[\\/]/).some((p) => p.startsWith("."))) return;
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (Date.now() < quietUntil) return;
            const r = sync();
            if (r.changed) log(`carpeta espejo: ${r.changed} cambio(s) traído(s) de ${dir}`);
          }, 700);
        });
      } catch (e) {
        log("carpeta espejo: no se puede vigilar la carpeta (" + e.message + "); los cambios hechos ahí se traen al reiniciar");
      }
    },
    // Después de cada cambio por la API.
    schedule() {
      clearTimeout(timer);
      timer = setTimeout(sync, 250);
    },
    sync,
    stop() {
      clearTimeout(timer);
      watcher?.close();
    },
  };
}
