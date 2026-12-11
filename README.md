# PVT · Programa de visualización de texto

Antes se llamaba *Estudiar desarrollo* (la carpeta y la rama conservan ese nombre). Es una plataforma para leer y estudiar: un **curso de 6 meses de Python e IA**, matemática (todo lo de estudiar-basicas) y **idiomas** (lectura con la gramática marcada, ver abajo). El curso (arrancó en **diciembre de 2026**). Organiza el material de estudio, los desafíos, los exámenes y las entrevistas habladas. También los proyectos de Python, de IA y de los dos, documentados como trabajo. El **▦ Panel** (`#/panel`, `Ctrl+Shift+P`) es el panel de control de todo eso: muestra el avance por mes, los proyectos por estado, las próximas entregas y las notas.

Es un **fork de [estudiar-basicas](https://github.com/lol-xd-creator/estudiar-basicas)**, la app de matemática de la facultad, que sigue por su lado. Vive en el **mismo repo**, en la rama **`estudiar-desarrollo`**. Conserva todo lo de ella: fórmulas LaTeX, demostraciones paso a paso, gráficos 2D/3D, Python ejecutable en el navegador (Pyodide) y la descarga de todo el mapa en un HTML que anda sin internet.

> **Si sos un agente de IA** (Claude, Codex, Cursor…), leé primero [AGENTS.md](AGENTS.md): ahí están las reglas, la arquitectura, el estado y el próximo paso.

## Qué tiene

- **Lectura con gramática** (`::: lectura`). Un cuento o texto con la gramática marcada: `[had been waiting]{past-perfect-continuous}`, `[If I [knew]{past-simple}, I [would tell]{modal} you]{second-conditional: nota}`. Cada categoría (tiempos verbales, condicionales, modales, pasiva, phrasal verbs, gerundios e infinitivos, subordinadas, sujetos, adverbios, conectores, expresiones, vocabulario) tiene su forma de resaltarse, y se filtran arriba. Al pasar el mouse, el panel de al lado explica la marca (forma, uso, palabras señal, ejemplo y la nota de esa aparición). Las etiquetas están en `public/js/gramatica.js`.
- **Ficha de cada nota.** Es un bloque `---` arriba de la nota con estos campos:
  - `tipo`, `estado`, `mes`, `semana`, `nota`, `horas`, `entrega`, `stack`, `repo` y `demo`.
  - `inicio`, en la ficha del curso: es lo que le dice al panel en qué mes estás.

  La ficha alimenta el panel y los íconos del árbol. En el editor, **Ficha…** la inserta.
- **Cajas del curso:**
  - `::: desafio`, con `pista` y `solucion` desplegables.
  - `::: entrevista`, con 🔊 lectura en voz alta, ⏱ cronómetro y 🎙 grabación local.
  - `::: criterios`, para tildar.
  - Para documentar proyectos: `::: objetivo`, `decision`, `entregable`, `aprendizaje` y `problema`.
- **Exámenes:** con dos o más `::: pregunta` en la nota, abajo aparece el puntaje y la nota sobre 10.
- **Código** coloreado en Python, bash, PowerShell, JS/TS, JSON, SQL, YAML, TOML/.env, Dockerfile, HTML y diff. Además, el bloque ```` ```arbol ```` dibuja la estructura de carpetas de un proyecto.
- **Temas:** día, noche y **neón**, que es el de entrada.
  - Colores de neón: fondo `#001619`, texto `#c7f8fe` y acento `#50e8f4`.
  - Fuentes: Space Grotesk en los títulos, IBM Plex Sans en el texto y JetBrains Mono en el código.

- **⤓ Descargar:** abre el árbol con casillas para elegir qué notas van al HTML, que anda sin internet.
- **⤒ Cargar:** importa una exportación de **Notion** (*Markdown & CSV*), ya sea el `.zip` o la carpeta, o archivos `.md` y `.csv` sueltos. Mantiene la jerarquía, las bases de datos (como tablas, con una nota por fila), las imágenes y los links entre páginas.
- **Carpeta espejo `data/notas`:** todas las notas como archivos `.md`, en carpetas como el árbol. Se puede editar, agregar, renombrar o borrar desde ahí, y la app se entera. Lo que se borra queda copiado en `data/papelera`.

La nota **"Guía: el curso de Python e IA"** viene de fábrica y muestra todo esto con ejemplos. **"Guía: cómo escribir matemática acá"** muestra las fórmulas y los gráficos.

## Uso

Requiere Node 24 o más nuevo. No tiene dependencias para correr.

```bash
npm start
```

Abre en <http://localhost:8092>; también se puede abrir con doble clic en `iniciar.cmd`. Usa el puerto 8092 para convivir con estudiar-basicas, que usa el 8091. Todo lo tuyo es **privado de esta PC** y no se sube a GitHub: `data/` (la base `matematica.db`, la carpeta espejo `notas/`, la `papelera/` y las imágenes de `media/`) y `contenido/` (el material cargable por script). En el repo queda solo el código. Con la base vacía, se cargan solas las notas de `src/seed/`.

| Comando | Para qué |
|---|---|
| `npm start` | Arrancar la app |
| `npm test` | Pruebas (`node --test`; necesita `npm install` por markdown-it) |
| `npm run backup` | Copia de los datos en `backups/` |
| `npm run password` | Definir la contraseña (para abrirla desde otra máquina) |
| `npm install && npm run vendor` | Copiar MathJax, markdown-it, Pyodide y las fuentes a `public/vendor/` (solo si hace falta) |
| `node contenido/curso/cargar.mjs` | Cargar el **curso de Python e IA (EPAM)** ("Python and AI Course (EPAM)", todo en inglés), con el apunte de Python adentro (con la app corriendo). Se puede repetir: conserva el avance de las fichas |
| `node contenido/curso/generar-simulacros.mjs <preguntero.html>` | Rearmar los dos simulacros a partir del preguntero de EPAM |

## Estado

| | |
|---|---|
| ✅ Hecho | Descargar eligiendo notas, cargar desde Notion, carpeta espejo `data/notas`, `contenido/` y `data/` privados; fork, ficha de las notas, panel de control, cajas del curso, entrevistas habladas, puntaje de exámenes, colores para más lenguajes, tema neón con fuentes, guía y ejemplos de fábrica, **material del curso de Python e IA** (`contenido/curso/`, privado, **en inglés**, con los rótulos de las notas en inglés), pruebas (56) |
| ⏭ **Próximo paso** | **Librerías de IA en el navegador**: numpy, pandas, matplotlib y scikit-learn en los bloques ```` ```python ````. Está pendiente; el detalle de cómo encararlo está en [AGENTS.md](AGENTS.md#próximo-paso-librerías-de-ia-en-el-navegador). |
| 🕓 Después | Adaptar `deploy/` y `DEPLOY.md` (hoy son los de estudiar-basicas). Sumar el material del programa de EPAM a medida que llegue (meses 5 y 6). |

## Estructura

Lo propio del fork está en **negrita**.

| Archivo | Qué hace |
|---|---|
| `server.js` | Servidor HTTP: archivos, API JSON (incluye **`GET /api/panel`**), imágenes, login y cabeceras de seguridad |
| `src/db.js` | Árbol de notas en SQLite (`node:sqlite`); **`tree()` trae tipo y estado, `panel()` junta las fichas** |
| `src/auth.js` | Login de un solo usuario (scrypt + cookie firmada + límite de intentos) |
| `src/seed/` | Notas de una base vacía: **guía del curso**, guía de matemática y **ejemplos** |
| **`public/js/meta.js`** | **La ficha `---`: lectura y normalización (corre en Node y en el navegador)** |
| **`public/js/panel.js`** | **El panel de control** |
| **`public/js/codehighlight.js`** | **Colores para los lenguajes que no son Python y el bloque ```arbol** |
| `public/js/render.js` | Markdown: fórmulas, pasos, cajas (**+ las del curso**), **ficha**, bloques de código |
| `public/js/enhance.js` | Paso a paso, plegables, preguntas, **puntaje, entrevistas y criterios** |
| `public/js/pyrun.js`, `py-worker.js`, `pyhighlight.js` | Python: ejecutar en un worker con Pyodide, editar y colorear |
| `public/js/md-format.js` | Barra del editor y plantillas de bloques (**+ las del curso y la ficha**) |
| `public/js/app.js`, `tree.js` | Arranque, ruteo (`#/n/<id>`, **`#/panel`**), árbol (**ícono de tipo y punto de estado**) |
| `public/js/plot*.js`, `mathexpr.js`, `circuit*.js`, `field.js` | Gráficos 2D/3D, circuitos y campos (heredados) |
| `public/js/export.js`, `bundle.js` | Descarga del mapa completo en un HTML (**incluye el tema neón con sus fuentes**) |
| `public/styles.css`, `math.css`, `themes.css` | Estilos base, de lo matemático y los temas día y noche |
| **`public/desarrollo.css`** | **Tema neón, fuentes, ficha, cajas nuevas, panel** |
| `public/vendor/` | MathJax, markdown-it, Pyodide y **`fonts/`**, copiados con `npm run vendor` |
| `contenido/` | Material cargable por script: **`curso/`** (el curso entero: simulacros, práctica, proyectos, IA y herramientas) y `python/` (el apunte de teoría, que el curso incluye) |
| `test/` | Pruebas (**`desarrollo.test.js`**: ficha, panel y resaltado) |
| `deploy/` | Instalación en un VPS (todavía la de estudiar-basicas) |
