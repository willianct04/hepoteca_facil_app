# HipotecaFácil · Selección de automatización v1.5

## Criterios y supuestos

La matriz adapta el taller de DMC (Fundamentos de Automatización, pp. 7–12) al piloto hipotecario. Cada caso tiene una capa principal recomendada y puede tener controles complementarios. Las cifras describen el diseño, no equivalen a contar pruebas unitarias aisladas. El ejecutor de Node además reproduce las acciones por HTTP.

**Puntaje sobre 100** = 7 × impacto + 6 × frecuencia + 4 × estabilidad + 3 × viabilidad. Escala de 1 a 5. Los factores pesan 35 %, 30 %, 20 % y 15 %. Se desempata por riesgo descendente y luego por ID. Es una estimación de conveniencia, sin retorno monetario medido.

- Impacto heredado de la matriz de riesgos. Frecuencia deseada estimada por prioridad, con 5 para P1, 4 para P2, 3 para P3 y 2 para P4. No hay histórico de despliegues.
- Estabilidad estimada en 5 para reglas puras y 4 para contratos o pantallas. Viabilidad de 5 en reglas locales, 4 en servicios, 3 en interacción o concurrencia y 2 en suspensión nativa.
- La visibilidad de una acción, los diálogos y el ciclo de vida justifican cobertura web aun con menor viabilidad. TC-116 conserva el primer lugar de ejecución RBT por aislamiento de datos. La matriz de automatización ordena la inversión, no sustituye esa prioridad.
- Dejar la estética, comprensión de mensajes, teclado y exploración abierta a la revisión humana. Evitar automatizar pantallas en rediseño y verificaciones de una sola vez sin beneficio de regresión.

## Inventario de ocho flujos

| Flujo | Dominio | API | Web | Total | Primer candidato |
|---|---:|---:|---:|---:|---|
| Identidad y alta | 7 | 4 | 0 | 11 | TC-002 |
| Datos y edición | 30 | 3 | 3 | 36 | TC-045 |
| Producto y calificación | 0 | 2 | 6 | 8 | TC-049 |
| Errores y recuperación | 8 | 7 | 1 | 16 | TC-057 |
| Vigencia crediticia | 19 | 1 | 2 | 22 | TC-073 |
| Reevaluación y concurrencia | 21 | 8 | 2 | 31 | TC-095 |
| Cierre de campaña | 6 | 4 | 0 | 10 | TC-126 |
| Alternativas y verificación | 1 | 15 | 1 | 17 | TC-145 |

## Tres candidatos web prioritarios

- **TC-049** · Evaluar CH-BT por campaña C15 · 90/100. TitularPage.buscar, ProductoPage.elegir y ResultadoPage.evaluar, mediante etiquetas y rol de botón.
- **TC-051** · Evaluar CDH por campaña C15 · 90/100. TitularPage.buscar, ProductoPage.elegir y ResultadoPage.evaluar, mediante etiquetas y rol de botón.
- **TC-053** · Evaluar PPGH por campaña C15 · 90/100. TitularPage.buscar, ProductoPage.elegir y ResultadoPage.evaluar, mediante etiquetas y rol de botón.

## Separación de responsabilidades

```mermaid
classDiagram
  class Especificaciones {
    +expect()
  }
  class TitularPage {
    +buscar(dni)
    +editar()
    +guardar()
    +salir(descartar)
  }
  class ProductoPage {
    +elegir(codigo)
  }
  class ResultadoPage {
    +solicitudes()
    +evaluar()
    +reintentar()
    +regular()
    +intentarAvance()
  }
  class Piloto {
    +preparar(flow)
    +config(datos)
    +intentos()
  }
  Especificaciones --> TitularPage
  Especificaciones --> ProductoPage
  Especificaciones --> ResultadoPage
  Especificaciones --> Piloto
  TitularPage --> Page
  ProductoPage --> Page
  ResultadoPage --> Page
  Piloto --> APIRequestContext
```

Los Page Objects encapsulan acciones y localizadores. Las expectativas se mantienen en los archivos spec.ts. Cada prueba crea un servidor en memoria con puerto independiente y lo cierra al terminar. No afecta a los datos de la instancia utilizada desde VS Code.
