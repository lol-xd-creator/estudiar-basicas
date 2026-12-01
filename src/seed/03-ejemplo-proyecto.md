<!-- hija -->
# Proyecto: clasificador de reseñas

---
tipo: proyecto
estado: en curso
mes: 2
semana: 7
entrega: 2027-02-15
horas: 9
stack: Python, FastAPI, scikit-learn, pytest
repo: https://github.com/usuario/clasificador-resenas
---

## Resumen

::: objetivo
API que recibe una reseña y devuelve si es positiva o negativa, con su confianza.
:::

## Estructura

```arbol
clasificador-resenas/
  src/
    api/main.py
    modelo/entrenar.py
  tests/
  README.md
```

## Decisiones

::: decision Regresión logística con TF-IDF como primer modelo
**Elegí:** un modelo simple y explicable para tener una línea base antes de probar transformers.
:::

## Entregables

::: criterios
- [x] Dataset limpio
- [x] Modelo base entrenado
- [ ] API con tests
- [ ] README y demo
:::
