# Para Claude

- El usuario habla castellano rioplatense. Respuestas cortas; avisar explícitamente cuando algo está terminado.
- Commit solo cuando lo pida.
- Interfaz sobria y elegante: dos temas, `dia` (papel crema, nada de blanco) y `noche` (gris azulado con dorado); texto de las notas en serif.
- El contenido de las notas sale **solo del apunte**, sin inventar. Las correcciones van en una caja `::: aclaracion` ("Aclaración fuera del apunte").
- Le gusta que le cuente las decisiones de diseño mientras trabajo.
- Correr: `npm start` (puerto 8091). Pruebas: `npm test`. Sin dependencias en runtime; `public/vendor/` ya trae MathJax y markdown-it.
- Respaldo de todas las bases (esta SQLite y los volúmenes Docker de forja y biblioteca) en `backups/bases-de-datos-2026-11-27/`; cómo restaurar: `RESTAURAR.md` de esa carpeta.
