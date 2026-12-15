# Vídeos, lote 5: revisión de hechos y correcciones

Diez libros pasaron la puerta de `tools/video/REVISION-HECHOS.md` (guion `*.md`, informe del revisor independiente `*.informe.json`).
Los revisores no pudieron abrir los libros: parte de los hallazgos se apoya en resultados de búsqueda y memoria (cada informe lo dice en «comprobado»).

| Libro | ERROR | DUDA | Cambios |
|---|---|---|---|
| El poder de los hábitos | 0 | 0 | 0 |
| The Obstacle Is the Way | 0 | 0 | 0 |
| Zero to One | 0 | 0 | 0 |
| Guns, Germs, and Steel | 0 | 0 | 0 |
| Algorithms to Live By | 0 | 0 | 0 |
| The Intelligent Investor | 1 | 2 | 4 |
| Cómo Ganar Amigos e Influir sobre las Personas | 0 | 5 | 6 |
| Start With Why | 0 | 2 | 7 |
| Skin in the Game | 2 | 0 | 2 |
| The Righteous Mind | 3 | 6 | 15 |

Con el visto bueno del dueño (12 dic 2026) se aplicaron 34 sustituciones en 28 campos de la biblioteca (lecciones y preguntas) y se desactivó la pregunta 65060aaf. No hizo falta tocar esquemas ni mapas. `propuesta.md` explica cada cambio (antes → después y motivo); `correcciones-aplicadas.json` es el registro.

Las lecciones corregidas se regrabaron (24 audios, verificados con Whisper) y los vídeos de los diez libros se rehicieron sin errores.

Criterios: los de `../2026-12-11-videos-lote-4/LEEME.md`. `cita_memorable` no se atribuye ni se entrecomilla: en dos casos se descartó la propuesta del redactor de añadirle una atribución o sustituirla por una cita traducida.

## Decisiones del dueño (13 dic 2026: «lo que mejor consideres»)

- *Cómo Ganar Amigos*: la pregunta 65060aaf (lo que «añade» Dweck a Carnegie) sigue desactivada. Reescribirla sería contenido nuevo sin revisar.
- *The Coaching Habit* (45e70eb3) y *The Lucifer Effect* (125d5175): su `conexion_cruzada` atribuía «la teoría polivagal» a Van der Kolk (es de Porges) y la presentaba como base neurológica establecida. Se retiró entera, con el mismo criterio que en *The Righteous Mind* (4a0a942a); queda vacía. Estos libros no tienen vídeos y la conexión no entra en el audio, así que no hubo que regrabar nada. Registro en `correcciones-aplicadas.json`.
