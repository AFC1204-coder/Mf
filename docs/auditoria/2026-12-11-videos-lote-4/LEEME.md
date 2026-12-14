# Vídeos, lote 4: revisión de hechos y correcciones

Diez libros pasaron la puerta de `tools/video/REVISION-HECHOS.md` (guion `*.md`, informe del revisor independiente `*.informe.json`).
Los revisores no pudieron abrir los libros ni varios sitios de consulta: parte de los hallazgos se apoya en resultados de búsqueda y memoria (cada informe lo dice en «comprobado»).

| Libro | ERROR | DUDA | Cambios |
|---|---|---|---|
| The Selfish Gene | 0 | 1 | 2 |
| El Cisne Negro | 1 | 10 | 28 |
| Never Split the Difference | 0 | 2 | 7 |
| Why We Sleep | 3 | 6 | 18 |
| Mindset | 0 | 1 | 1 |
| Los 7 hábitos de la gente altamente efectiva | 0 | 2 | 2 |
| The Psychology of Money | 2 | 6 | 21 |
| Las 48 Leyes del Poder | 2 | 2 | 5 |
| The Structure of Scientific Revolutions | 1 | 8 | 11 |
| Thinking in Systems | 1 | 6 | 18 |

Con el visto bueno del dueño (11 dic 2026) se aplicaron 113 sustituciones: 75 campos de la biblioteca (lecciones y preguntas), nueve rótulos de esquema y uno de mapa. `propuesta.md` las explica una a una (antes → después y motivo); `correcciones-aplicadas.json` es el registro (tabla, id, campo y pares antes/después).

## Criterios

- Cifras dudosas: se retiran en vez de sustituirlas por otra.
- Conexiones con otros autores cuya atribución no se sostiene: se retiran enteras (y el autor sale de `autores_relacionados` si ya no se menciona).
- Lo que era interpretación de la app y se atribuía al autor: pasa a «Lectura nuestra» o «Propuesta nuestra».

## Lo que queda a decisión del dueño

- *Thinking in Systems*, lección de las fronteras del sistema: el texto decía lo contrario que Meadows. Corregido, pero el matiz cambia de sentido y la respuesta correcta de la pregunta d08d6315 queda más débil.
- *The Structure of Scientific Revolutions*: una `cita_memorable` («Lo que un paradigma hace mejor…») es síntesis de la app y se dejó como está.
- *Why We Sleep*: la pregunta 0acc5028 parte de una premisa falsa; ya estaba inactiva y debe seguir así.
- Los números de las leyes 3 y 30 de Greene se contrastaron solo de memoria.
