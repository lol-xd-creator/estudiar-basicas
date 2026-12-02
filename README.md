# Estudiar matemática

Árbol de notas para estudiar análisis matemático y cálculo. Las notas son Markdown con fórmulas en LaTeX (MathJax), hechas para que los desarrollos largos se lean mejor que en un apunte en PDF:

- **Pasos alineados** (`::: pasos`): una igualdad por renglón, los `=` en columna y, al lado de cada paso, por qué se hace.
- **Demostraciones** que se pueden seguir **paso a paso** (→ o espacio) o plegar, con teoremas numerados, hipótesis y tesis marcadas, y ∎ al final.
- **Ecuaciones numeradas** (`\label`) y citas (`\eqref`): al pasar el mouse por "(1)" aparece la ecuación.
- **Gráficos interactivos en R² y R³**, escritos como en el pizarrón: `y = 5 - x^2`, `x^2 <= y <= sqrt(x)`, `0 <= z <= 4 - x^2 - y^2, x^2 + y^2 <= 4`… Regiones, sólidos, cortes, prismas de Riemann. Se giran con el mouse.
- **Imágenes**: pegarlas o arrastrarlas al editor.
- Dos temas: **día** (papel, sin blanco) y **noche**.
- **⤓ Descargar** abre el árbol con casillas: elegís qué notas van a un solo HTML (con fórmulas, gráficos y los dos temas) que funciona sin internet.
- **⤒ Cargar** importa una exportación de **Notion** (*Markdown & CSV*), ya sea el `.zip` o la carpeta, o archivos `.md` y `.csv` sueltos. Mantiene la jerarquía, las bases de datos (como tablas, con una nota por fila), las imágenes y los links entre páginas.
- **Carpeta espejo `data/notas`**: todas las notas como archivos `.md`, en carpetas como el árbol (`01 Título.md` y sus subnotas en `01 Título/`). Se puede editar, agregar, renombrar o borrar desde el explorador, y la app se entera. Lo borrado queda copiado en `data/papelera`. Se configura con `NOTES_DIR` y se apaga con `MIRROR=0` (ver `src/espejo.js`).

La nota **"Guía: cómo escribir matemática acá"** (viene de fábrica) muestra toda la sintaxis con ejemplos.

## Uso

Requiere Node 24 o más nuevo. Sin dependencias para correr.

```bash
npm start
```

Abre en <http://localhost:8091> (o doble clic en `iniciar.cmd`). Todo lo tuyo es **privado de esta PC** y no se sube a GitHub: `data/` (la base `matematica.db`, la carpeta espejo `notas/`, la `papelera/` y las imágenes de `media/`) y `contenido/` (el material cargable por script). En el repo queda solo el código.

| Comando | Para qué |
|---|---|
| `npm start` | Arrancar la app |
| `npm run backup` | Copia de los datos en `backups/` |
| `npm run password` | Definir la contraseña (para abrirla desde otra máquina o en el VPS) |
| `npm test` | Pruebas |
| `npm install && npm run vendor` | Actualizar MathJax y markdown-it en `public/vendor/` (solo si hace falta) |

## Contenido

`contenido/` tiene el material cargable por script: una carpeta por tema, con su `cargar.mjs`, que usa `contenido/rama.mjs`. **Es privado: no está en git** (ver `contenido/LEEME.md`). Para cargar una rama, con la app corriendo:

```bash
node contenido/am2/cargar.mjs http://localhost:8091
```

Para pasar material de una PC a otra, copiá la carpeta a mano o usá ⤓ Descargar y ⤒ Cargar.

> **Ojo al hacer `git pull` en otra PC.** El commit que sacó `contenido/` de git borra del disco esos archivos en las PCs que todavía los tenían versionados. Antes del pull, copiá `contenido/` a otro lado y después volvé a ponerla. Si ya se borró, se recupera con `git checkout <commit-anterior> -- contenido` seguido de `git rm -r --cached contenido`.

## En un VPS

Ver [DEPLOY.md](DEPLOY.md). Puede convivir con estudiar-desarrollo en el mismo servidor.

## Estructura

| Archivo | Qué hace |
|---|---|
| `server.js` | Servidor HTTP: archivos, API JSON, imágenes, login y cabeceras de seguridad |
| `src/db.js` | Árbol de notas en SQLite (`node:sqlite`) |
| `src/espejo.js` | Carpeta espejo `data/notas`: notas ↔ archivos `.md`, en los dos sentidos |
| `public/js/dialogo.js` | Ventanas: elegir notas (⤓) y la de cargar |
| `public/js/importar.js`, `notion.js` | ⤒ Cargar: lee `.zip`, carpetas, `.md` y `.csv`; conversor de Notion |
| `src/auth.js` | Login de un solo usuario (scrypt + cookie firmada + límite de intentos) |
| `src/seed/` | Notas iniciales de una base vacía (la guía) |
| `public/js/render.js` | Markdown: fórmulas, pasos, cajas, números de ecuación, citas |
| `public/js/mathjax-config.js` | Configuración de MathJax y atajos de LaTeX (`\R`, `\sen`, `\dx`, `\eval`, `\hl`…) |
| `public/js/math.js` | Dibuja las fórmulas (marcadores → MathJax) con caché; copiar como LaTeX |
| `public/js/enhance.js` | Paso a paso, plegar demostraciones y popups de citas |
| `public/js/mathexpr.js` | Expresiones de los gráficos ("como en el pizarrón"), sin `eval` |
| `public/js/plotspec.js` | Lenguaje de los gráficos: deduce el tipo de cada renglón |
| `public/js/plot2d.js`, `plot3d.js` | Dibujo en el plano y en el espacio (canvas, colores del tema) |
| `public/js/plots.js` | Monta los gráficos y los reutiliza al editar |
| `public/js/export.js`, `bundle.js` | Descarga del mapa completo en un HTML |
| `public/math.css`, `themes.css` | Estilos de lo matemático y los dos temas |
| `deploy/` | Instalación y mantenimiento en el VPS |
