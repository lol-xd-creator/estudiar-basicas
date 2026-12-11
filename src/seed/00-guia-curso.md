# Guía: el curso de Python e IA

---
tipo: material
mes: 1
semana: 1
estado: hecho
horas: 0.5
inicio: 2026-12-01      # el curso arranca en diciembre: mes 1
---

Esta plataforma es el **panel de control** del curso de 6 meses: el material de estudio, los desafíos, los exámenes, las entrevistas habladas y los proyectos viven acá como notas del árbol, y el **▦ Panel** (arriba a la izquierda, o `Ctrl+Shift+P`) junta todo: cuánto avanzaste, qué vence y cómo te fue.

Pasá a **Editar** para ver cómo está escrita esta guía. La otra guía, [[Guía: cómo escribir matemática acá]], sigue sirviendo para fórmulas y gráficos.

## La ficha de cada nota

Cada nota puede llevar arriba una **ficha** entre `---`. Es lo que lee el panel. En el editor, **Ficha…** la pone sola.

```yaml
---
tipo: proyecto        # modulo, material, desafio, examen, entrevista o proyecto
estado: en curso      # pendiente, en curso, hecho o entregado
mes: 2                # del 1 al 6
semana: 7
entrega: 2027-02-15
horas: 12
nota: 8.5             # o 17/20
stack: Python, FastAPI, scikit-learn
repo: https://github.com/usuario/proyecto
demo: https://…
---
```

- En la vista, la ficha se ve como una tarjeta arriba de la nota.
- En el árbol, cada nota muestra el ícono de su tipo (◆ módulo, ▤ material, ⚑ desafío, ✎ examen, ◉ entrevista, ▣ proyecto) y un punto con el color del estado.
- Con `inicio: 2026-12-01` en la ficha del curso (o de cualquier nota), el panel marca en qué mes estás.

## Desafíos

::: desafio Invertir una cadena sin usar [::-1]
Escribí `invertir(s)` que devuelva la cadena al revés.

```python
def invertir(s: str) -> str:
    ...

print(invertir("python"))  # nohtyp
```

::: pista
Recorré la cadena y armá el resultado agregando cada letra adelante.
:::

::: solucion
```python
def invertir(s: str) -> str:
    out = ""
    for c in s:
        out = c + out
    return out

print(invertir("python"))
```
:::
:::

Los bloques ```` ```python ```` se pueden **ejecutar** y **editar** en la página (botón ▶).

## Exámenes

Un examen es una nota con `tipo: examen` y varias preguntas de opción múltiple. Con dos o más preguntas, abajo aparece el **puntaje** y, al terminar, la nota sobre 10 (anotala en la ficha para que la vea el panel).

::: pregunta ¿Qué devuelve `len({1, 1, 2})`?
- [ ] 3
- [x] 2
- [ ] Da error

::: solucion
Un `set` no guarda repetidos: queda `{1, 2}`.
:::
:::

::: pregunta ¿Cuáles son inmutables?
- [x] `tuple`
- [ ] `list`
- [x] `str`
- [ ] `dict`
:::

## Entrevistas habladas

::: entrevista ¿Qué es el overfitting y cómo lo detectás? ⏱ 2 min
::: respuesta
Es cuando el modelo aprende el ruido del entrenamiento: anda muy bien con los datos que vio y mal con datos nuevos. Se detecta comparando el error de entrenamiento con el de validación: si el de validación sube mientras el de entrenamiento baja, está sobreajustando. Se combate con más datos, regularización, modelos más simples o *early stopping*.
:::

::: criterios
- [ ] Lo definí con mis palabras
- [ ] Dije cómo se detecta (entrenamiento vs. validación)
- [ ] Nombré al menos dos formas de evitarlo
- [ ] Respondí en menos de 2 minutos
:::
:::

- **🔊 Escuchar** lee la pregunta en voz alta (con la voz en castellano que tenga el sistema).
- **⏱ Responder** arranca el cronómetro; se pone naranja si pasás el tiempo del título (`⏱ 2 min`).
- **🎙 Grabar** graba tu respuesta para escucharla y autoevaluarte con los criterios. La grabación queda solo en el navegador (se puede descargar).
- Los **criterios** se tildan y se recuerdan.

## Proyectos presentados como trabajo

Un proyecto es una nota con `tipo: proyecto`, documentado como en un trabajo real: qué resuelve, cómo está armado, qué se decidió y qué se entregó.

::: objetivo
Una API que clasifica reseñas en positivas o negativas, con el modelo versionado y tests.
:::

```arbol
clasificador-resenas/
  README.md
  pyproject.toml
  src/
    api/
      main.py        # FastAPI
    modelo/
      entrenar.py
      predecir.py
  tests/
    test_api.py
  data/              # no va al repo
```

::: decision Usar FastAPI y no Flask
**Contexto:** hace falta validar la entrada y documentar la API.

**Elegí:** FastAPI, porque valida con tipos (Pydantic) y genera la documentación sola.

**Consecuencias:** hay que aprender `async`; a cambio, menos código.
:::

::: problema El modelo tardaba 3 s en la primera predicción
**Causa:** se cargaba en cada pedido. **Arreglo:** cargarlo una vez al arrancar la app.
:::

::: entregable
- Repo con README, instrucciones y tests
- Demo grabada de 2 minutos
:::

::: aprendizaje
Separar entrenamiento y predicción desde el principio ahorra rehacer la estructura.
:::

## Código en otros lenguajes

Además de Python, se colorean bash, PowerShell, JavaScript / TypeScript, JSON, SQL, YAML, TOML / `.env`, Dockerfile, HTML y diff:

```bash
python -m venv .venv && source .venv/bin/activate
pip install fastapi "uvicorn[standard]" scikit-learn
uvicorn src.api.main:app --reload --port 8000
```

```sql
SELECT modelo, AVG(precision) AS media
FROM experimentos
WHERE fecha >= '2027-01-01'
GROUP BY modelo
ORDER BY media DESC;
```

```json
{ "texto": "Muy buena atención", "prediccion": "positiva", "confianza": 0.93 }
```

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["uvicorn", "src.api.main:app", "--host", "0.0.0.0"]
```

## Tema neón

El botón **◆** (arriba, al lado de ☀ y ☾) pone el tema neón: cian `#50e8f4` sobre petróleo `#001619`, texto `#c7f8fe`, con **Space Grotesk** en los títulos, **IBM Plex Sans** en el texto y **JetBrains Mono** en el código.

## Lectura con gramática (idiomas)

Para leer un texto en otro idioma viendo cómo está armado. Cada pedazo se marca con `[texto]{etiquetas: nota}`, y las marcas se pueden anidar. Arriba de la caja se filtra por categoría (Ctrl+clic deja solo esa); al pasar el mouse, el panel de al lado explica la marca (clic la fija, Esc la suelta).

::: lectura The Umbrella
She [was walking]{past-continuous} home when it [started]{past-simple} [to rain]{infinitive}. [If she [had checked]{past-perfect} the forecast, she [would have taken]{modal} an umbrella]{third-conditional: a regret about the past}. [Luckily]{adverb}, a stranger [held out]{phrasal-separable past-simple} his own.
:::

```markdown
[had checked]{past-perfect}                      un tiempo verbal
[held out]{phrasal-separable past-simple}        dos etiquetas a la vez
[If …, she [would have taken]{modal} …]{third-conditional: una nota}
```

Las etiquetas (tiempos verbales, condicionales, modales, pasiva, phrasal verbs, gerundios e infinitivos, subordinadas, sujetos, adverbios, conectores, expresiones y vocabulario) están en `public/js/gramatica.js`.
