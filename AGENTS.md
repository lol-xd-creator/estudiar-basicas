# PVT (programa de visualización de texto): contexto para agentes de IA

> Este archivo es la fuente única de contexto para cualquier IA que trabaje en este repo (Claude, Codex, Cursor, Gemini…).
> `CLAUDE.md` lo importa. Si algo cambia, se actualiza **acá**, y el estado también en el `README.md`.

## Qué es

Se llama **PVT, programa de visualización de texto** (logo: el calderón ¶). Antes se llamaba "Estudiar desarrollo": la carpeta, la rama y el repo conservan ese nombre. Sirve para leer y estudiar de todo: matemática (tiene todo lo de estudiar-basicas), programación e **idiomas** (la lectura con gramática, más abajo).

Es una plataforma local (y opcionalmente en un VPS) que arrancó para estudiar un **curso de 6 meses de Python e IA**. El curso arrancó en **diciembre de 2026**, que es el mes 1, y termina en mayo de 2027.

- **Qué organiza:**
  - El material de estudio, los desafíos, los exámenes y las entrevistas habladas.
  - Los proyectos reales (de Python, de IA y de los dos), **documentados como trabajo**: objetivo, estructura, decisiones técnicas, problemas, entregables y aprendizajes. La plataforma no ejecuta los proyectos: los documenta.
- **El panel (`#/panel`):** es el panel de control de todo. Junta las fichas de las notas y muestra el avance por mes, los proyectos por estado, las entregas y las notas.
- **De dónde sale:** es un fork de [estudiar-basicas](https://github.com/lol-xd-creator/estudiar-basicas), la app de matemática de la facultad del mismo usuario, que vive en `D:\PROYECTOS\estudiar-basicas`. **Las dos viven en el mismo repo de GitHub (`lol-xd-creator/estudiar-basicas`), en ramas distintas.** La app de matemática está en `main` y otras ramas; esta app, en la rama **`estudiar-desarrollo`**, que se trabaja desde la carpeta `D:\PROYECTOS\estudiar-desarrollo` o, en otra compu, desde `C:\PROYECTOS\estudiar-basicas` (ver abajo). Los cambios a la app de matemática van a sus ramas, y los del curso, a `estudiar-desarrollo`. No se mergea una rama en la otra. No se sincronizan solos: si algo de base sirve para las dos, hay que pasarlo a mano o con `git cherry-pick`.

## Reglas

- **Idioma:** el usuario habla castellano rioplatense (voseo). La interfaz de la app (menú, árbol, panel, diálogos), la documentación, los comentarios del código y los commits van en español. Los identificadores del código pueden ir en inglés o en español; seguí lo que ya hay en cada archivo.
- **El contenido de estudio va en inglés** (el curso de EPAM se da en inglés): las notas de `contenido/curso` y `contenido/python`, y también los rótulos que se dibujan **dentro** de las notas: cajas (`BOXES` en `render.js`), la ficha (`TIPOS`, `ESTADOS` en `meta.js` y `FICHA_NOMBRES` en `render.js`), preguntas, puntaje y entrevistas (`enhance.js`) y los botones de código (`pyrun.js`). Las **claves** siguen en castellano: los nombres de caja (`::: ejercicio`, `::: solucion`…), las claves y valores de la ficha (`tipo: desafio`, `estado: en curso`) y los fences (```` ```salida ````, `norun`). Al traducir, que suene a inglés natural, no literal.
- **Commits:** solo cuando el usuario lo pide. Que sean chicos, por funcionalidad, con mensaje descriptivo en español.
- **Sin dependencias en runtime:**
  - El servidor es Node 24 puro (`node:http`, `node:sqlite`).
  - Las librerías del navegador se copian a `public/vendor/` con `npm run vendor`, desde las devDependencies.
  - No se cargan scripts ni fuentes de CDNs en la página: la CSP de `server.js` lo impide, y la app tiene que andar sin internet.
- **Seguridad:**
  - markdown-it corre con `html: false`.
  - Todo texto que venga de una nota y se inserte con `innerHTML` se escapa (ver `esc` y `escAttr`).
  - Nada de `eval`: las expresiones de los gráficos tienen su propio parser (`mathexpr.js`).
- **Finales de renglón:** los archivos usan CRLF (`core.autocrlf=true`). Si editás con scripts, respetalo.
- **Pruebas:** `npm test` tiene que pasar antes de cerrar un cambio. Si sumás una funcionalidad, sumá su prueba en `test/`.
- **Dónde vive cada cosa:** hay dos compus.
  - **Con `D:\PROYECTOS`:** cada app tiene su carpeta. La de matemática está en `D:\PROYECTOS\estudiar-basicas` y la del curso, en `D:\PROYECTOS\estudiar-desarrollo`.
  - **Con `C:\PROYECTOS`:** una sola carpeta, `C:\PROYECTOS\estudiar-basicas`, con las dos ramas.
    - Para trabajar en una app se cambia de rama.
    - `data/` no se versiona, así que no cambia con la rama: `data/matematica.db` es la de **matemática** y `data/desarrollo/`, la del **curso**.
    - `contenido/am2-sofi/` es material de matemática sin commitear: **no se commitea en `estudiar-desarrollo`**.
- **Probar en el navegador:** `npm start` y después <http://localhost:8092>. El puerto es el **8092**, porque estudiar-basicas usa el 8091. En el `.claude/launch.json` de `D:\PROYECTOS` está como `desarrollo`.
- **Decisiones de diseño:** al usuario le gusta que se las cuenten mientras se trabaja. La interfaz tiene que ser sobria y cuidada.

## Datos privados, carpeta espejo, descargar y cargar

Estas funciones son **iguales en las dos apps**: estudiar-basicas y esta. Si cambiás una en una app, pasala a la otra.

- **Qué no se sube nunca a GitHub:**
  - **`data/`:**
    - `matematica.db`, la base;
    - `notas/`, la carpeta espejo;
    - `papelera/`, la copia de lo que se borró desde la carpeta espejo;
    - `media/`, las imágenes.
  - **`contenido/`:** el material cargable por script. Solo se versionan `contenido/rama.mjs` y `contenido/LEEME.md`.
  - **En GitHub queda solo el código.** Para pasar material de una PC a otra se copia a mano, o se usa **⤓ Descargar** / **⤒ Cargar**.
- **Al sacar `contenido/` de git** (commit "contenido privado"), la otra PC, al hacer `git pull`, **borra de su disco** los archivos de `contenido/` que estaban versionados.
  - **Antes de hacer el pull ahí:** copiar `contenido/` a otro lado, hacer el pull y volver a copiarla.
  - **Si ya se borró:** recuperarla con `git checkout <commit-anterior> -- contenido` y después `git rm -r --cached contenido`, para que no vuelva a quedar versionada.
- **Carpeta espejo (`src/espejo.js`):**
  - **Dónde está:** en `<DATA_DIR>/notas`. Se puede cambiar con `NOTES_DIR`, y se apaga con `MIRROR=0`.
  - **Formato:** cada nota es un `NN Título.md` con su contenido tal cual, y sus subnotas van en la carpeta `NN Título/`, al lado. El índice `.estudiar.json` relaciona cada archivo con el id de su nota.
  - **Sincronización:** va en los dos sentidos, y **primero siempre se lee la carpeta y después se escribe**.
    - Editar un archivo actualiza la nota.
    - Un archivo nuevo crea una nota. Si está en una carpeta nueva, también se crea una nota para la carpeta.
    - Renombrar o mover un archivo con el mismo contenido cambia el título o el padre de la nota.
    - Borrar un archivo borra la nota, previa copia en `<DATA_DIR>/papelera/<fecha>/`.
  - **Límites de seguridad:**
    - Si faltan más de 25 archivos de golpe, no se borra nada y queda un aviso en la consola.
    - Si se borra el `.md` de una nota pero su carpeta de subnotas sigue ahí, la nota no se borra.
  - **Cuándo corre:** después de cada escritura por la API (`mirror.schedule()` en `server.js`) y con `fs.watch`. Todo el código es sincrónico, para que nunca se pisen la app y la vigilancia.
  - **Pruebas:** `test/espejo.test.js`.
- **⤓ Descargar (`public/js/dialogo.js` + `export.js`):** abre el árbol con casillas (`pickNotes`) y `downloadMap(onProgress, ids)` arma el HTML solo con lo elegido.
  - Una nota cuyo padre no se eligió queda colgada del ancestro elegido más cercano.
  - Los `[[links]]` a notas que no van en la descarga quedan como texto.
- **⤒ Cargar (`public/js/importar.js` + `notion.js`):** importa una exportación de Notion en formato *Markdown & CSV*.
  - **Qué acepta:** el `.zip` (se lee sin dependencias, con `DecompressionStream`, incluso si trae otro `.zip` adentro), la carpeta descomprimida, o archivos `.md` y `.csv` sueltos.
  - **Qué hace `notion.js`:** es puro (sin DOM) y lo prueban `test/notion.test.js` y `test/zip.test.js`.
    - Saca los ids de 32 caracteres de los nombres.
    - Arma la jerarquía con las carpetas.
    - Pasa las bases de datos a tablas, con una nota hija por fila, y las propiedades de cada fila a una tabla.
    - Convierte los links entre páginas en `[[Título]]`.
    - Convierte `<aside>` en `::: observacion` y `<details>` en `::: detalle`.
    - Deja las imágenes como `asset:` para que `importar.js` las suba a `/api/media`.
  - **Qué no se importa:** los adjuntos que no son imágenes. Quedan nombrados en el texto.

## Arquitectura

```arbol
server.js                 HTTP: estáticos, API JSON, imágenes, login, CSP; engancha la carpeta espejo
src/
  db.js                   SQLite: árbol de notas; tree() con tipo/estado, panel() con las fichas, all() para el espejo
  espejo.js               carpeta espejo data/notas (archivos ↔ base)
  auth.js                 login de un usuario (scrypt + cookie firmada)
  seed/                   notas de una base vacía (guías y ejemplos)
public/
  index.html              la app (árbol | nota | panel)
  desarrollo.css          lo propio del fork: tema neón, fuentes, ficha, cajas, panel
  js/
    app.js                arranque y ruteo: #/n/<id> (nota) y #/panel
    dialogo.js            ventanas: modal() y pickNotes() (árbol con casillas)
    export.js, bundle.js  ⤓ HTML descargable con las notas elegidas
    importar.js           ⤒ cargar: .zip / carpeta / .md / .csv → notas por la API
    notion.js             conversor puro de la exportación de Notion
    meta.js               ficha --- de las notas (Node y navegador)
    panel.js              panel de control
    render.js             Markdown → HTML: cajas :::, ficha, código, fórmulas, marcas de gramática
    gramatica.js          registro gramatical de la lectura (categorías, etiquetas, alias)
    enhance.js            interacción: preguntas, puntaje, entrevistas, criterios
    codehighlight.js      colores de bash/JS/JSON/SQL/YAML/… y ```arbol
    pyhighlight.js        colores de Python
    pyrun.js, py-worker.js   ejecutar Python con Pyodide en un worker (10 s de corte)
  vendor/                 MathJax, markdown-it, pyodide, fonts (npm run vendor)
contenido/                material cargable por API (rama.mjs + cargar.mjs por carpeta); PRIVADO, fuera de git
data/                     base, carpeta espejo (notas/), papelera/ y media/; PRIVADO, fuera de git
test/                     node --test
```

### La ficha

Es un bloque al principio del contenido de la nota. Lo leen `meta.js` y, a partir de ahí, `db.panel()`, `render.js` y `panel.js`:

```yaml
---
tipo: proyecto        # modulo | material | desafio | examen | entrevista | proyecto
estado: en curso      # pendiente | en curso | hecho | entregado
mes: 2                # 1..6 (diciembre = 1)
semana: 7
entrega: 2027-02-15
horas: 12
nota: 8.5             # o 17/20 (se pasa a /10)
stack: Python, FastAPI
repo: https://github.com/…
demo: https://…
inicio: 2026-12-01    # solo en la ficha del curso: con esto el panel sabe el mes actual
---
```

- **En la vista:** la ficha se dibuja como una tarjeta y en el Markdown se reemplaza por renglones vacíos, para no correr los números de renglón del editor.
- **En el panel:** cuentan las notas con `tipo`, salvo `modulo`. `inicio` está en la ficha de la raíz "Python and AI Course (EPAM)" y también en la de "Guía: el curso de Python e IA" (las dos con la misma fecha).

### Cajas `:::`

- **Dónde se definen:** en `BOXES`, en `render.js`. El formato es `nombre: [clase CSS, rótulo, ¿numerada?]`.
- **Plantillas del editor:** van en `BLOCKS`, en `md-format.js`, y en el `<select id="box-select">` de `index.html`.
- **Interacción:** si la caja necesita comportamiento, va en `enhance.js`. Ese archivo se reutiliza tal cual dentro del HTML descargado, así que **no puede importar nada**.

## Lectura con gramática (idiomas)

Un texto (cuento, artículo) con su análisis gramatical marcado, para leer viendo cómo funciona el idioma.

- **Sintaxis** (en cualquier nota): `[texto]{etiquetas: nota}`. Las etiquetas son ids o alias de `TAGS` en `public/js/gramatica.js`, separadas por espacios; lo que sigue a `:` es una nota de esa aparición (de la frase entera). Si la marca tiene varias etiquetas y la nota es de una sola, se separa con ` | `: `[had been blown]{passive: the wind did it | past-perfect: before 11:52}`; así cada tarjeta muestra solo la suya. Se anidan: `[If I [had known]{past-perfect}, I [would have called]{modal}]{third-conditional: regret}`. Una etiqueta desconocida se dibuja igual, en la categoría `other`.
- **La caja `::: lectura Título`** (también `::: cuento`, `::: texto`): arriba, los filtros por categoría (clic: prende/apaga; Ctrl+clic: solo esa) y, con "Tags", por etiqueta; al costado, el panel con la explicación de lo que está bajo el mouse (clic fija, Esc suelta), incluyendo las marcas que la contienen. Los filtros se recuerdan por nota en `localStorage`.
- **La teoría completa (`::: teoria etiquetas…`):** es parte del apunte. Cada caja explica a fondo una o varias etiquetas (forma en ➕ ➖ ❓, usos, análisis de las frases del texto, errores típicos, con qué no confundirla) y en la nota se ve plegada como apéndice ("Full theory · …"). Con una marca fijada, el botón ⤢ de la esquina de su tarjeta abre a pantalla completa: la frase, lo básico del registro, la caja `::: teoria` de esa etiqueta (la busca en la misma nota) y todas las apariciones de la etiqueta en el texto (un clic vuelve a la lectura con esa frase fijada). Pestañas arriba si la frase tiene varias etiquetas o está adentro de otras; Esc o "← Back to the text" vuelven. Si falta la caja, avisa. Al armar un apunte, **cada etiqueta usada en la lectura tiene que tener su `::: teoria`**; en las cajas, los títulos van como renglón en **negrita** (no `##`, para no llenar el índice).
- **Cómo viajan los datos:** `render.js` dibuja cada marca como `<span class="gr c-<categoría>" data-g="etiquetas" data-n="nota">` y, al cerrar la caja, agrega `<script type="application/json" class="gr-data">` con la explicación de las etiquetas usadas, porque `enhance.js` no puede importar nada (lo prueba `test/gramatica.test.js`).
- **Colores (`desarrollo.css`, sección "Lectura con gramática"):** cada categoría usa un canal visual distinto para que se puedan superponer sin perder legibilidad: fondo (tiempos verbales, uno por tiempo: presente azules, pasado cálidos, futuro verdes), corchetes ⟦ ⟧ (condicionales) y ⟨ ⟩ (subordinadas), subrayado simple (phrasal verbs), doble (modales), ondulado (pasiva), a rayas (gerundios e infinitivos), punteado (adverbios), línea arriba (sujetos y objetos), color de letra (conectores) y marco (expresiones y vocabulario). Hay paleta oscura (Noche y Neón) y clara (Día): `--gr-<etiqueta>` y `--gr-<categoría>`. **Si sumás una etiqueta de tiempo verbal o una categoría, sumá su color en las dos paletas** (lo controla la prueba).
- **El contenido** (cuentos y apuntes de inglés) va en inglés, como el resto del material de estudio. Lo escribe quien arma la nota: no hay análisis automático (no hay un analizador gramatical que ande sin internet y sin dependencias, y a mano es más preciso).

## El curso (`contenido/curso/`)

**Es privado: no está en git** (ver "Datos privados" más arriba). Lo que sigue describe lo que hay en la carpeta de cada PC. Es el material de estudio, armado a partir del **preguntero de los simulacros del examen de ingreso a EPAM** (77 preguntas). El preguntero es un HTML del usuario que vive fuera del repo, en `OneDrive\PASANTIA\Python\`.

- **`cargar.mjs`** arma el árbol por la API:
  - La raíz es "Python and AI Course (EPAM)". Adentro van:
    - mapa y vocabulario;
    - el apunte de `contenido/python/`;
    - práctica, simulacros, mini proyectos, IA y herramientas.
  - Al recargar, **conserva `estado`, `nota` y `horas` de las fichas** por título.
  - Borra la raíz suelta "Python (EPAM)" si la había.
  - "Working at EPAM" es del usuario: se crea solo si no existe y nunca se toca.
  - Si encuentra la versión vieja en castellano (raíz "Curso de Python e IA (EPAM)"), la reemplaza y pasa el avance de las fichas a los títulos en inglés con `contenido/_original-es/glosario-en.json`.
- **`generar-simulacros.mjs`** arma las notas 21 y 22 desde el preguntero. Cada pregunta lleva links a la sección exacta del apunte, del vocabulario y de la práctica. Las reglas están en `RULES` y `TOPIC`: **si se cambia un título o una sección enlazada, hay que cambiarlo ahí**.
  - El preguntero está en castellano; el texto en inglés de cada pregunta (enunciado, explicación, opciones y tema, por índice) está en **`contenido/curso/simulacros-en.json`**. Si el preguntero suma preguntas, el script avisa cuáles faltan traducir.
- **`contenido/_original-es/`** guarda la versión en castellano del curso y del apunte (2026-12-08), el glosario de títulos y secciones (`glosario-en.json`) y `traducir-links.mjs`, que pasó los `[[links]]` a inglés. Las carpetas de `contenido/` que empiezan con `_` no las recorren las pruebas.
- **`test/curso.test.js`** controla:
  - que todo `[[Título#Sección]]` exista;
  - que no se repitan títulos;
  - las fichas;
  - los simulacros.
- **Código de las notas:**
  - Los bloques ````python```` usan solo la biblioteca estándar, porque Pyodide todavía no trae numpy.
  - Los que necesitan librerías, pytest o APIs van como ````python norun 🖥 On your computer```` (sin botón ▶).
  - Las salidas esperadas van en ````salida````.
  - Todo el código de las soluciones se comprobó con Python 3.15 y con Pyodide (3.14).
- **Ojo con `data/`:** si esta carpeta se usa también con la rama `main`, `data/matematica.db` es la base de la app de **matemática**. No cargar el curso ahí sin mirar. En `C:\PROYECTOS\estudiar-basicas`, el curso vive en una base aparte, **`data/desarrollo/`**, y la app se arranca con `DATA_DIR=data/desarrollo node server.js` (en PowerShell: `$env:DATA_DIR="data/desarrollo"; node server.js`). No se usa `.env` para esto porque lo leería también la app de matemática. Para pruebas descartables: `DATA_DIR=<carpeta temporal> PORT=8093 node server.js`.

## Próximo paso: librerías de IA en el navegador

**Pendiente; todavía no se empezó.** El objetivo es que los bloques ```` ```python ```` puedan usar **numpy, pandas, matplotlib y scikit-learn**, y que los gráficos de matplotlib se vean en la nota.

### Cómo encararlo

1. **Paquetes.** El paquete npm `pyodide` trae solo el núcleo; los wheels de cada librería se publican aparte, con la misma versión. Hay que sumarle a `scripts/vendor.mjs` la descarga de los wheels que haga falta, con sus dependencias, que se leen en `pyodide-lock.json`.
   - Los wheels se bajan de `https://cdn.jsdelivr.net/pyodide/v<versión>/full/` y quedan en `public/vendor/pyodide/`.
   - No se cargan del CDN en tiempo de ejecución: la CSP lo impide y la app tiene que andar offline.
2. **Carga.** En `py-worker.js`, antes de ejecutar, llamar a `pyodide.loadPackagesFromImports(code)`. Así se cargan solo las librerías que el bloque importa, y una sola vez.
   - El corte de 10 s de `pyrun.js` no tiene que contar el tiempo de carga. Hoy ya distingue el primer arranque con `booted`.
3. **matplotlib.** Usar el backend `Agg`. Después de ejecutar, guardar cada figura abierta como PNG en base64, devolverla en la respuesta del worker (por ejemplo `{ images: [...] }`) y mostrarla debajo de la salida en `pyrun.js`. Al final, cerrar las figuras.
4. **Peso.**
   - Tamaños aproximados: numpy unos 8 MB, pandas unos 12 MB, matplotlib unos 10 MB, y scikit-learn unos 10 MB más scipy, que pesa unos 30 MB.
   - **Decisión abierta:** commitear los wheels, como hoy se hace con el núcleo de Pyodide, o sumarlos al `.gitignore` y generarlos con `npm run vendor`. Consultarlo con el usuario.
   - Cualquiera sea la decisión, la carga tiene que ser bajo demanda: nunca al abrir la página.
5. **Pruebas y guía.**
   - Sumar una prueba de que el lock trae los paquetes esperados.
   - Sumar a "Guía: el curso de Python e IA" (`src/seed/00-guia-curso.md`) un ejemplo con numpy y matplotlib.
   - Probarlo en el navegador.

### Lo que no hay que romper

- El HTML descargado llama a `enhance(document)` con **todas las notas juntas**. Todo lo que haga `enhance.js` tiene que funcionar con `root` = `document`: nada de `root.append`, y lo que va "por nota" se agrupa por su `.md` (como `setupScore`). Lo prueba `test/enhance.test.js`. Si `enhance` falla, el HTML descargado queda en blanco.

- El HTML descargado (`export.js`) no ejecuta Python: solo muestra el código. Eso puede seguir así.
- La CSP ya tiene `'wasm-unsafe-eval'`. No hace falta `unsafe-eval`.

## Después

- **Deploy:** adaptar `deploy/` y `DEPLOY.md`, que siguen siendo los de estudiar-basicas. Hay que cambiar el nombre del servicio, el usuario, la carpeta y el puerto (8092).
- **Material del programa de EPAM:** cuando llegue, sumarlo como notas nuevas en `contenido/curso/notas/` (y en el `CURSO` de `cargar.mjs`) o, si es del usuario, debajo de "Working at EPAM". En inglés, como el resto del contenido.
- **Grabaciones de las entrevistas:** hoy quedan solo en el navegador. Si el usuario quiere guardarlas, `/api/media` tendría que aceptar audio (`audio/webm`).
