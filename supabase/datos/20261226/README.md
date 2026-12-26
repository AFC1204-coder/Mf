# Contenido corregido el 26-12-2026

| Fichero | Qué cambia | Formato |
|---|---|---|
| `ideas.json` | «Idea clave» de las 1.476 lecciones que no la tenían (`lecciones.idea_clave`) | `[lección, idea]` |
| `claves.json` | 230 preguntas cuya respuesta marcada como buena era falsa (`preguntas.correcta`) | `[pregunta, clave antigua, clave nueva]` |
| `enlaces.json` | Preguntas que estaban sueltas, unidas a su lección (`preguntas.leccion_id`) | `[pregunta, lección]` |

**Cómo se comprobó.** Ideas: escritas a partir de cada lección, revisadas por otro lector y muestra final de 150 (146 bien; las 4 restantes, corregidas).
Claves: dos lecturas independientes de acuerdo en la nueva, al menos una a ciegas; en 660 preguntas al azar del resto no apareció ninguna mala.

**Aplicar:** `aplicar.sql`. Solo escribe donde sigue estando el valor de partida, así que repetirlo no cambia nada. **Deshacer:** `revertir.sql`.
Los dos leen estos ficheros de GitHub con `pg_net` y comprueban su huella antes de escribir.
