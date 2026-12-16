# Proyecto: gran mejora del sistema de vídeos de «Mente Fría»

> Prompt para un agente de programación con acceso al repositorio `AFC1204-coder/Mf` (rama de trabajo nueva a partir de `claude/video-compartible`). Cópialo entero.

---

## Quién eres y qué se te pide

Eres el ingeniero principal de un proyecto de mejora del generador de vídeos de **Mente Fría**, una biblioteca en español de libros resumidos en lecciones (unos 520 libros, ~3700 lecciones). El generador convierte esa biblioteca, de forma automática, en vídeos verticales y horizontales para redes (YouTube Shorts, TikTok, Reels) y vídeos «a fondo» de 3-5 minutos.

Funciona, pero es lento, frágil en lotes largos y le cuesta varios pasos manuales cada tanda de diez libros. Tu trabajo es convertirlo en un sistema **rápido, robusto, verificable de punta a punta y mejor de ver**, **sin romper ni una de sus reglas de contenido**, que son la razón de que exista.

Trabaja por fases (abajo). No escribas código hasta terminar la fase 1 y que el dueño apruebe el plan.

## Lo primero: lee esto

Antes de proponer nada, lee y entiende:

- `tools/video/README.md`: qué genera, los formatos (`clase`, `corto`, `compartir`) y los tipos de pieza (`idea`, `fondo`, `recorrido`, `pregunta`, `practica`, `caso`, `libro`).
- `tools/video/DISEÑO-COMPARTIBLE.md`: el porqué de cada decisión de diseño.
- `tools/video/REVISION-HECHOS.md`: la puerta de revisión de hechos que pasa cada libro antes de publicarse.
- `tools/video/LOTE.md` y `tools/video/REVISION-PLATAFORMAS.md`.
- El código: `cli.py`, `scriptwriter.py`, `compartir.py`, `compartir_frames.py`, `frames.py`, `renderer.py`, `guia.py`, `lint.py`, `corpus.py`, `seleccion.py`, `cola_youtube.py`, `publicados.py`, `subir_youtube.py`, `tts/`, y los tests de `tools/video/tests/` (hoy pasan 256).
- El verificador de audio con Whisper: `tools/audio/verificar.py`.
- Las auditorías por lotes en `docs/auditoria/*-videos-lote-*/`: verás el ciclo real (guion → informe del revisor → propuesta de correcciones → corrección en la biblioteca → regrabar → rehacer vídeos → escuchar con Whisper → cola de YouTube).

## Reglas que no se pueden romper

Estas reglas mandan sobre cualquier mejora. Si una idea choca con ellas, la idea se descarta.

1. **La voz y el texto en pantalla solo dicen texto literal de la biblioteca**, cortado por frases o párrafos enteros, más unas pocas fórmulas fijas declaradas (`FORMULAS`, `ROTULOS`). Ningún modelo de lenguaje redacta, resume, parafrasea ni «mejora» lo que se dice o se ve. Cada tramo declara su origen y el control de calidad (`lint.py`) comprueba que es literal; **una pieza con errores no se renderiza**.
2. **El contenido de la biblioteca solo cambia con el visto bueno del dueño.** El sistema puede detectar y proponer, nunca corregir por su cuenta.
3. `cita_memorable` **no es una cita**: nunca va entre comillas ni se atribuye a nadie. `idea_clave` es la frase de la lección; `autocorreccion` es el matiz y debe salir.
4. Solo se atribuye una tesis a un autor si el texto lo hace. Nada de cifras, nombres, fechas ni ejemplos añadidos.
5. El esquema que se muestra es el de `datos/diagramas.json` (y el mapa, el de `datos/mapas.json`), dibujado con el motor de la app (`lib/diagram.js`).
6. Texto en pantalla corto y legible en un móvil: unos 30 px como mínimo a 1080×1920.
7. **Repetible:** huellas y cachés; si nada cambió, nada se rehace; una pieza que falla no para el lote.
8. **Sin dependencias de pago ni claves obligatorias.** El camino por defecto (Edge TTS, Chromium sin interfaz, ffmpeg, faster-whisper local) tiene que seguir siendo gratis. Imágenes y sonidos solo de dominio público, CC0 o CC BY (no CC BY-SA); nada de música ni fotos con derechos dudosos.
9. Ante la duda, **informar menos antes que informar mal**: una pieza del esquema sin iluminar es aceptable; una iluminada en el momento equivocado, no.
10. No te saltes protecciones de sitios web (Cloudflare, bloqueos): si un sitio no deja, se anota y se sigue.

## Lo que hoy duele (observado en seis lotes)

Úsalo como punto de partida y compruébalo tú en el código y midiendo:

- **Lentitud.** Renderizar los vídeos de 10 libros (unas 40 piezas, verticales y «a fondo» 16:9) lleva **más de 5 horas** y se corta varias veces por límite de tiempo; hay que relanzarlo a mano hasta que terminan todos. Los fotogramas HTML se capturan uno a uno con Chromium sin interfaz.
- **Fragilidad de la voz.** Edge TTS falla a veces (`NoAudioReceived`); hoy se arregla relanzando. Una lección que falla en el audiolibro desaparece del índice hasta que alguien la repite.
- **Orquestación manual.** Cada lote son una docena de comandos sueltos (guion para revisión, revisión, correcciones, regrabar audios, verificar con Whisper, renderizar, escuchar los vídeos con Whisper, `publicados`, cola de YouTube, tests, informe). El script que escucha los vídeos con Whisper ni siquiera está en el repositorio: vive en una carpeta temporal.
- **Restos obsoletos.** Una ejecución «solo guion» deja carpetas de piezas que luego no se renderizan (o que se excluyeron, como una lección retirada de la selección). Nada las limpia; se pueden colar en la cola.
- **Cambio de voz caro.** Cambiar de voz obliga a regrabar libros enteros; la huella del audio solo cubre título, cuerpo y matiz.
- **El esquema se ilumina en la mitad de los bloques.** El emparejamiento de `guia.py` es léxico y prudente; se podría hacer más, siempre que siga siendo verificable y conservador.
- **Publicación parada.** Hay 548 piezas registradas y 0 publicadas; la subida a YouTube depende de un token caducado. La cola (`cola_youtube.txt`) se mantiene a mano.
- **Revisión visual a ciegas.** No hay una forma rápida de ver un lote entero (hojas de fotogramas, duraciones, piezas sin esquema, texto demasiado pequeño) antes de publicarlo.

## Objetivos (en orden de prioridad)

1. **Fiabilidad de contenido intacta o mejor.** Todo lo que cambie tiene que pasar el `lint` actual y, además, añadir comprobaciones donde hoy no las hay (por ejemplo, que el texto renderizado en cada fotograma sea un subconjunto del guion validado; que la transcripción de Whisper case con el guion).
2. **Un solo comando para un lote**, reanudable e idempotente: `python -m tools.video.cli lote <fichero-de-libros>` que haga guion → (pausa para la revisión de hechos si falta el informe) → voz → render → escucha → registro → cola, y que al relanzarlo continúe donde se quedó sin rehacer nada. Con un resumen final claro (qué salió, qué falló y por qué, qué falta).
3. **Velocidad: dividir al menos por 3** el tiempo de render de un lote, midiéndolo antes y después en la misma máquina. Ideas a evaluar, no a imponer: paralelismo por pieza y por fotograma, reutilizar una página de Chromium, capturar solo los fotogramas que cambian y dejar que ffmpeg sostenga los estáticos, animaciones en CSS/WebCodecs o en ffmpeg en vez de captura fotograma a fotograma, caché de fotogramas por huella.
4. **Robustez:** reintentos con espera para la voz y la captura; una pieza que falla queda marcada y el lote sigue; los fallos transitorios se reintentan solos; los permanentes se explican.
5. **Verificación integrada:** la escucha con Whisper de vídeos y audios dentro del repositorio, como parte del lote, con su resultado en el manifiesto de cada pieza.
6. **Limpieza:** detectar y retirar piezas huérfanas (excluidas en `seleccion.csv`, de lecciones desactivadas o restos de «solo guion») antes de registrar y encolar.
7. **Mejor de ver y de aprender, dentro de las reglas:** más piezas del esquema iluminadas en el momento justo (con un criterio que se pueda auditar y tests), mejor legibilidad, transiciones más limpias, miniaturas más claras, subtítulos `.srt` exactos. Nada que añada texto que no esté en la biblioteca.
8. **Revisión de un vistazo:** una página HTML estática por lote con las miniaturas, hojas de fotogramas, duración, resultado de Whisper y avisos de cada pieza.
9. **Publicación:** dejar la subida a YouTube lista para cuando el dueño renueve el token (secretos solo como secretos del repositorio o variables de entorno que pone el dueño; nunca en el código), con la cola generada a partir de los informes y no a mano, y sin publicar nada sin una orden explícita.

## Cómo trabajar

### Fase 1 — Diagnóstico y plan (sin tocar código)

- Mide un libro de referencia (por ejemplo, *Drive*): tiempo por fase (guion, voz, captura, codificación, escucha), número de fotogramas capturados, uso de CPU y memoria.
- Documenta el flujo real de un lote, paso a paso, con los comandos que existen hoy.
- Entrega `tools/video/PLAN-MEJORA.md` con: hallazgos medidos, cambios propuestos ordenados por impacto y riesgo, qué regla podría poner en peligro cada uno y cómo lo evitas, criterios de aceptación medibles y un plan por entregas pequeñas.
- **Para aquí y espera la aprobación del dueño.**

### Fase 2 — Entregas pequeñas

- Una mejora por commit (o por rama corta), con tests nuevos y los 256 existentes en verde (`python -m pytest -q tools/video`).
- Antes de cambiar el render, guarda una **referencia dorada**: los `script.json`, `guion.md`, `.srt` y unas hojas de fotogramas de 3 libros. Después de cada cambio, el guion y lo que se dice tienen que salir **idénticos**; lo visual puede cambiar solo donde lo pretendías, y lo enseñas con hojas de fotogramas antes/después.
- No regrabes ni re-renderices la biblioteca entera para probar: usa 2-3 libros.
- Documenta en `README.md` y `LOTE.md` cada comando nuevo.

### Fase 3 — Prueba real

- Pasa un lote real de 10 libros con el comando nuevo, de principio a fin, y entrega el informe de la página de revisión, los tiempos comparados y la lista de lo que queda.

## Lo que no debes hacer

- No uses ningún modelo de lenguaje para generar, resumir o reformular lo que se dice o se ve.
- No cambies el contenido de la base de datos (Supabase), `datos/diagramas.json` ni `datos/mapas.json`: propones, el dueño decide.
- No añadas servicios de pago, claves obligatorias ni recursos con licencias dudosas.
- No publiques en YouTube ni en ninguna red, no fusiones en `main` y no abras pull requests sin que el dueño lo pida.
- No pongas secretos, correos ni datos personales en el código, en commits ni en peticiones a servicios externos.
- No borres piezas ya publicadas ni el historial de auditorías.

## Qué entregar al final

- El código y los tests, en commits pequeños y explicados.
- `tools/video/PLAN-MEJORA.md` actualizado con lo hecho, lo medido y lo pendiente.
- Una tabla de antes y después: tiempo por lote, fallos transitorios recuperados solos, pasos manuales por lote, porcentaje de bloques con pieza del esquema iluminada, piezas huérfanas detectadas.
- Una lista corta de decisiones que necesitan al dueño, cada una con su recomendación.

Escribe la documentación y los mensajes al dueño en español, claros y sin jerga innecesaria.
