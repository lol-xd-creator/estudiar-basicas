<!-- hija -->
# Desafío: contar palabras

---
tipo: desafio
estado: hecho
mes: 1
semana: 2
horas: 1
---

::: desafio Las 3 palabras más frecuentes
Escribí `top3(texto)` que devuelva las tres palabras más frecuentes, sin distinguir mayúsculas.

```python
def top3(texto: str) -> list[str]:
    ...

print(top3("el gato y el perro y el loro"))  # ['el', 'y', 'gato']
```

::: pista
`collections.Counter` tiene un método `most_common`.
:::

::: solucion
```python
from collections import Counter

def top3(texto: str) -> list[str]:
    return [p for p, _ in Counter(texto.lower().split()).most_common(3)]

print(top3("el gato y el perro y el loro"))
```
:::
:::
