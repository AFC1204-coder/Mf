# Vídeos, lote 6: revisión de hechos y correcciones

Diez libros pasaron la puerta de `tools/video/REVISION-HECHOS.md` (guion `*.md`, informe del revisor independiente `*.informe.json`).
Los revisores no pudieron abrir los libros: parte de los hallazgos se apoya en resultados de búsqueda y memoria (cada informe lo dice en «comprobado»).

| Libro | ERROR | DUDA | Cambios |
|---|---|---|---|
| Digital Minimalism | 0 | 0 | 0 |
| So Good They Can't Ignore You | 0 | 0 | 0 |
| Getting to Yes | 0 | 0 | 0 |
| Stumbling on Happiness | 0 | 0 | 0 |
| The Lean Startup | 0 | 0 | 0 |
| Drive | 1 | 1 | 3 |
| Fooled by Randomness | 0 | 3 | 9 |
| Extreme Ownership | 2 | 1 | 4 |
| Made to Stick | 1 | 4 | 6 |
| Superforecasting | 4 | 7 | 16 |

Con el visto bueno del dueño (13 dic 2026) se aplicaron los 38 cambios de `propuesta.md` (antes → después y motivo de cada uno): 32 en la base (lecciones, preguntas y el autor de *Superforecasting*, que pasa a «Philip Tetlock y Dan Gardner»), 5 en esquemas (`datos/diagramas.json`) y 1 en el mapa de *Superforecasting* (`datos/mapas.json`). Además se desactivó la pregunta 23339f32. `correcciones-aplicadas.json` es el registro.

*Fooled by Randomness*: la lección 46366fe8 («La falacia narrativa…») queda fuera del vídeo (`tools/video/seleccion.csv`, decisión `no`). El término «falacia narrativa» y el trabajo de Gazzaniga que cita son de *The Black Swan*, no de este libro; hay que revisarla con el libro delante antes de volver a usarla.

Las lecciones corregidas se regrabaron (15 audios; *Made to Stick* entero, porque aún tenía la voz anterior) y Whisper los oye enteros. Los vídeos de los diez libros se rehicieron sin errores y se escucharon con Whisper. Los audios están en el índice de la rama, pero **no se han subido a R2** ni a `main`: eso espera el visto bueno del dueño.

## Sin tocar (anotado en la propuesta)

- *Made to Stick* (43700332): «cualquier estadística» y «Estadísticas incluidas» quedan como están (anotar, no cambiar).
- *Superforecasting* (03ab5d36): el «90% de los proyectos similares» del cuerpo es una cifra sin fuente que el informe no señaló; queda a criterio del dueño.
- *Drive* (746a1fd7): la frase sobre el «sustrato neurológico» que documenta Sapolsky no la revisó el informe; queda a criterio del dueño.
- *Compórtate* (3374dc05) atribuye a Stalin, sin matiz, «una muerte es una tragedia…» (en *Made to Stick* se retiró). Es otro libro: queda para su propio lote.

Criterios: los de `../2026-12-11-videos-lote-4/LEEME.md`. `cita_memorable` no se atribuye ni se entrecomilla; ningún cambio la toca.
