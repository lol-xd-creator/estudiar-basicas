# Para Claude

@AGENTS.md

Lo específico de Claude Code:

- Respuestas cortas; avisar explícitamente cuando algo está terminado.
- Commit solo cuando el usuario lo pida.
- Al nombrar archivos, dar la ruta completa en disco.
- **Nunca commitear `data/` ni `contenido/`**: son privados del usuario (ver "Datos privados" en AGENTS.md). Ojo con `git add -A`.
- **Antes de tocar nada, mirar en qué rama está la carpeta** (`git branch --show-current`). En `C:\PROYECTOS\estudiar-basicas` conviven las dos apps: la de matemática (`main`) y la del curso (`estudiar-desarrollo`). Ver "Dónde vive cada cosa" en AGENTS.md.
- **Probar en el navegador:**
  - En la compu donde los proyectos están en `D:\PROYECTOS`, usar `preview_start` con `desarrollo`, que está en `D:\PROYECTOS\.claude\launch.json`.
  - En `C:\PROYECTOS\estudiar-basicas` no hay `launch.json`: arrancar en segundo plano con `DATA_DIR=data/desarrollo node server.js` y abrir <http://localhost:8092> con el navegador de la app.
  - Para pruebas que escriben en la base, usar una copia en una carpeta temporal y el puerto 8093, nunca `data/`.
