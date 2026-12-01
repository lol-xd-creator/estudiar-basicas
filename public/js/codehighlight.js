// Resaltado de sintaxis para los lenguajes que no son Python, sin
// dependencias: bash / PowerShell, JavaScript / TypeScript, JSON, SQL,
// YAML, TOML / .env, Dockerfile, HTML y diff. Usa las mismas clases que
// pyhighlight.js (tk-kw, tk-str, tk-num, tk-com, tk-fn…), así que toma los
// colores de cada tema. Devuelve renglones <span class="line">…</span>.
//
// ```arbol (o ```tree) dibuja la estructura de carpetas de un proyecto:
//   mi-proyecto/
//     src/
//       app.py   # comentario
// y la convierte en ├── / └── con las carpetas resaltadas.

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const words = (s) => new Set(s.split(/\s+/).filter(Boolean));

const LANGS = {
  bash: {
    name: "Bash",
    comment: /#[^\n]*/y,
    kw: words("if then else elif fi for while until do done case esac in function return export local readonly source alias unset set exit break continue select time"),
    bi: words("echo cd ls cp mv rm mkdir rmdir cat grep sed awk find curl wget git pip pip3 python python3 uv poetry conda npm npx node docker kubectl make chmod chown sudo apt brew touch tar unzip ssh scp head tail sort uniq wc xargs tee env which kill ps jupyter pytest ruff black mypy huggingface-cli ollama"),
    vars: /\$\{[^}\n]*\}|\$[\w@#?$!*-]/y,
    flags: /(?<=\s)--?[\w-]+/y,
  },
  powershell: {
    name: "PowerShell",
    comment: /#[^\n]*/y,
    kw: words("if else elseif foreach for while do switch function param return try catch finally throw begin process end in"),
    bi: words("Get-ChildItem Set-Location Get-Content Set-Content Remove-Item New-Item Copy-Item Move-Item Write-Output Write-Host Select-Object Where-Object ForEach-Object Invoke-WebRequest Start-Process python pip uv git npm node docker"),
    vars: /\$[\w:]+/y,
    flags: /(?<=\s)-[\w]+/y,
    ci: true,
  },
  javascript: {
    name: "JavaScript",
    comment: /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y,
    kw: words("const let var function return if else for while do switch case default break continue new delete typeof instanceof in of class extends super this import export from as async await try catch finally throw yield static get set interface type enum implements readonly public private protected declare namespace keyof satisfies"),
    consts: words("true false null undefined NaN Infinity"),
    bi: words("console Math JSON Object Array String Number Promise Map Set fetch document window require module process"),
    template: true,
    defs: /^(?:function|class|interface|type|enum)$/,
  },
  json: { name: "JSON", consts: words("true false null"), keys: true },
  sql: {
    name: "SQL",
    comment: /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y,
    kw: words("select from where and or not in is null as join left right inner outer full on group by order having limit offset insert into values update set delete create table index view drop alter add column primary key foreign references unique default distinct union all case when then else end exists between like ilike asc desc with returning if begin commit rollback transaction"),
    bi: words("count sum avg min max coalesce now cast round lower upper length substr date extract array_agg json_agg"),
    ci: true,
  },
  yaml: { name: "YAML", comment: /#[^\n]*/y, consts: words("true false null yes no on off ~"), keys: true },
  toml: { name: "TOML", comment: /#[^\n]*/y, consts: words("true false"), keys: true, sections: true },
  dockerfile: {
    name: "Dockerfile",
    comment: /#[^\n]*/y,
    kw: words("FROM RUN CMD LABEL EXPOSE ENV ADD COPY ENTRYPOINT VOLUME USER WORKDIR ARG ONBUILD STOPSIGNAL HEALTHCHECK SHELL AS"),
    vars: /\$\{[^}\n]*\}|\$\w+/y,
  },
  html: { name: "HTML", markup: true },
  diff: { name: "Diff", diff: true },
};

// En los lenguajes que no distinguen mayúsculas, las palabras se comparan en minúscula.
for (const L of Object.values(LANGS)) {
  if (!L.ci) continue;
  for (const k of ["kw", "bi", "consts"]) if (L[k]) L[k] = new Set([...L[k]].map((s) => s.toLowerCase()));
}

const ALIASES = {
  sh: "bash", shell: "bash", zsh: "bash", console: "bash", bash: "bash",
  ps: "powershell", ps1: "powershell", pwsh: "powershell", powershell: "powershell",
  js: "javascript", javascript: "javascript", mjs: "javascript", jsx: "javascript",
  ts: "javascript", typescript: "javascript", tsx: "javascript",
  json: "json", jsonc: "json", jsonl: "json",
  sql: "sql", postgres: "sql", sqlite: "sql",
  yaml: "yaml", yml: "yaml",
  toml: "toml", ini: "toml", env: "toml", dotenv: "toml", cfg: "toml",
  dockerfile: "dockerfile", docker: "dockerfile",
  html: "html", xml: "html", svg: "html",
  diff: "diff", patch: "diff",
};
const SHOWN = { ts: "TypeScript", typescript: "TypeScript", tsx: "TypeScript", jsx: "JavaScript", env: ".env", ini: "INI", xml: "XML", jsonl: "JSON Lines", sqlite: "SQLite", postgres: "PostgreSQL", zsh: "Zsh" };

export const TREE = new Set(["arbol", "tree", "estructura"]);

// langInfo(lang) → { key, name } si es un lenguaje conocido, o null.
export function langInfo(lang) {
  const key = ALIASES[lang];
  return key ? { key, name: SHOWN[lang] || LANGS[key].name } : null;
}

const STRING = /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/y;
const TEMPLATE = /`(?:\\.|[^`\\])*`?/y;
const NUMBER = /-?(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\b/iy;
const NAME = /[\p{L}_$][\p{L}\p{N}_$-]*/uy;
const at = (re, src, i) => {
  if (!re) return null;
  re.lastIndex = i;
  const m = re.exec(src);
  return m && m[0] ? m[0] : null;
};

function tokens(src, L) {
  const out = [];
  let i = 0;
  let prev = "";
  let lineStart = true;
  const push = (text, cls = "") => {
    out.push({ text, cls });
    i += text.length;
  };
  while (i < src.length) {
    const c = src[i];
    if (c === "\n") {
      push("\n");
      lineStart = true;
      continue;
    }
    if (c === " " || c === "\t") {
      push(src.slice(i).match(/^[ \t]+/)[0]);
      continue;
    }
    let t;
    if ((t = at(L.comment, src, i)) && (L.comment.source.startsWith("#") ? lineStart || /\s/.test(src[i - 1] ?? " ") : true)) {
      push(t, "tk-com");
      continue;
    }
    // Encabezado de sección [tabla] en TOML / INI.
    if (L.sections && lineStart && (t = src.slice(i).match(/^\[[^\]\n]*\]/)?.[0])) {
      push(t, "tk-fn");
      lineStart = false;
      continue;
    }
    // Clave "clave:" (YAML) o "clave =" (TOML) al comienzo del renglón, y "clave": en JSON.
    if (L.keys) {
      const rest = src.slice(i);
      const k = lineStart
        ? rest.match(/^-?\s*(?:"[^"\n]*"|[\w.$-]+)(?=\s*[:=](?:\s|$))/)
        : L.name === "JSON" && rest.match(/^"(?:\\.|[^"\\\n])*"(?=\s*:)/);
      if (k) {
        push(k[0], "tk-fn");
        lineStart = false;
        continue;
      }
    }
    if (L.template && (t = at(TEMPLATE, src, i))) {
      push(t, "tk-str");
      lineStart = false;
      continue;
    }
    if ((c === '"' || c === "'") && (t = at(STRING, src, i))) {
      push(t, "tk-str");
      lineStart = false;
      prev = "";
      continue;
    }
    if (L.vars && (t = at(L.vars, src, i))) {
      push(t, "tk-self");
      lineStart = false;
      continue;
    }
    if (L.flags && (t = at(L.flags, src, i))) {
      push(t, "tk-dec");
      lineStart = false;
      continue;
    }
    if (/[\d-]/.test(c) && (t = at(NUMBER, src, i)) && /\d/.test(t) && !/[\w$]/.test(src[i - 1] ?? "")) {
      push(t, "tk-num");
      lineStart = false;
      continue;
    }
    if ((t = at(NAME, src, i))) {
      const w = L.ci ? t.toLowerCase() : t;
      const has = (set) => set && set.has(w);
      let cls = "";
      if (L.defs && L.defs.test(prev)) cls = "tk-fn";
      else if (has(L.consts)) cls = "tk-const";
      else if (has(L.kw)) cls = "tk-kw";
      else if (has(L.bi)) cls = "tk-bi";
      else if (L.name === "JavaScript" && /^\s*\(/.test(src.slice(i + t.length))) cls = "tk-call";
      push(t, cls);
      prev = cls === "tk-kw" ? t : "";
      lineStart = false;
      continue;
    }
    push(c, /[=+\-*/%<>!&|^~:;{}()[\],.]/.test(c) && L.name !== "JSON" ? "tk-op" : "");
    lineStart = false;
  }
  return out;
}

function markup(src) {
  const out = [];
  const re = /(<!--[\s\S]*?-->)|(<\/?)([\w:-]+)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?>)|([^<]+|<)/gy;
  let m;
  while ((m = re.exec(src))) {
    if (m[1]) out.push({ text: m[1], cls: "tk-com" });
    else if (m[3]) {
      out.push({ text: m[2], cls: "tk-op" }, { text: m[3], cls: "tk-kw" });
      for (const a of m[4].matchAll(/(\s+)([\w:-]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+))?/g)) {
        out.push({ text: a[1], cls: "" }, { text: a[2], cls: "tk-fn" });
        if (a[3]) out.push({ text: a[3], cls: "tk-op" }, { text: a[4], cls: "tk-str" });
      }
      out.push({ text: m[5], cls: "tk-op" });
    } else out.push({ text: m[6], cls: "" });
  }
  return out;
}

function toLines(list) {
  const lines = [[]];
  for (const { text, cls } of list) {
    text.split("\n").forEach((p, k) => {
      if (k) lines.push([]);
      if (p) lines[lines.length - 1].push(cls ? `<span class="${cls}">${esc(p)}</span>` : esc(p));
    });
  }
  return lines;
}

// highlightCode(src, lang) → HTML de los renglones.
export function highlightCode(src, lang) {
  const L = LANGS[ALIASES[lang]];
  if (L?.diff) {
    return src
      .split("\n")
      .map((l) => {
        const cls = l.startsWith("+") && !l.startsWith("+++") ? " add" : l.startsWith("-") && !l.startsWith("---") ? " del" : "";
        const inner = l.startsWith("@@") ? `<span class="tk-fn">${esc(l)}</span>` : esc(l);
        return `<span class="line${cls}">${inner || " "}</span>`;
      })
      .join("");
  }
  const list = L.markup ? markup(src) : tokens(src, L);
  return toLines(list)
    .map((l) => `<span class="line">${l.join("") || " "}</span>`)
    .join("");
}

// ---------- árbol de carpetas ----------

// highlightTree(src): cada renglón es un archivo o carpeta, con la sangría
// marcando el nivel (2 o 4 espacios, o un tab). Las carpetas terminan en "/".
export function highlightTree(src) {
  const rows = src
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => {
      const indent = l.match(/^[ \t]*/)[0].replace(/\t/g, "    ").length;
      const [, name, comment] = l.trim().replace(/^[│├└─|`\\-]+\s*/, "").match(/^(.*?)(?:\s+(#.*))?$/);
      return { indent, name, comment };
    });
  const unit = Math.min(...rows.filter((r) => r.indent).map((r) => r.indent), Infinity);
  const step = Number.isFinite(unit) ? unit : 2;
  const base = rows.length ? Math.min(...rows.map((r) => r.indent)) : 0;
  for (const r of rows) r.level = Math.round((r.indent - base) / step);
  const lastAt = (k) => {
    for (let j = k + 1; j < rows.length; j++) {
      if (rows[j].level < rows[k].level) return true;
      if (rows[j].level === rows[k].level) return false;
    }
    return true;
  };
  const open = []; // open[n] = el nivel n todavía tiene hermanos por debajo
  return rows
    .map((r, k) => {
      let prefix = "";
      if (r.level > 0) {
        for (let n = 1; n < r.level; n++) prefix += open[n] ? "│   " : "    ";
        const last = lastAt(k);
        prefix += last ? "└── " : "├── ";
        open[r.level] = !last;
      }
      const dir = /\/$/.test(r.name);
      return (
        `<span class="line"><span class="tree-guide">${prefix}</span>` +
        `<span class="${dir ? "tree-dir" : "tree-file"}">${esc(r.name)}</span>` +
        (r.comment ? `  <span class="tk-com">${esc(r.comment)}</span>` : "") +
        `</span>`
      );
    })
    .join("");
}
