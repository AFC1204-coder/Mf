# Continuar la mejora del sistema de vídeos de «Mente Fría»

> Prompt para una sesión nueva con acceso al repositorio `AFC1204-coder/Mf` y a Supabase. Cópialo desde la línea de abajo hasta el final. La sección «Qué autorizo» habla en nombre del dueño: cámbiala antes de enviarlo si no estás de acuerdo.

---

Continúa la mejora del generador de vídeos de **Mente Fría** (`tools/video/`), una biblioteca en español de libros convertidos en lecciones. El generador hace vídeos verticales y horizontales con el texto de esas lecciones. Ya existe un diagnóstico con plan y un piloto editorial; ahora toca construir. Escríbeme en español, claro y sin jerga.

**Qué quiero conseguir:** que hacer un lote de diez libros sea un solo comando que se pueda interrumpir y retomar, que tarde un tercio de lo que tarda hoy y que sea imposible dar por buena una pieza que no se ha revisado tal como va a salir. Por encima de todo: **no transmitir conceptos erróneos**. Ante la duda, mejor no sacar la pieza que sacarla mal.

## Qué autorizo

- Las entregas 0 a 5 del plan, en ese orden, sin pedirme permiso entre una y otra. Trabaja por tu cuenta y avísame al cerrar cada una.
- La entrega 6 (lo que se ve) hasta enseñarme fotogramas de antes y después; espera mi visto bueno para darla por hecha.
- De la entrega 7, solo la simulación. Nada de subidas.

**Pregúntame antes de:** cambiar cualquier texto de la biblioteca, `datos/diagramas.json` o `datos/mapas.json`; subir audios a R2; abrir o fusionar un PR; publicar en cualquier red; borrar vídeos, auditorías o ramas; gastar dinero.

## Dónde está cada cosa (comprobado el 22 de diciembre de 2026)

Vuelve a comprobarlo al empezar: otras sesiones trabajan en el mismo repositorio.

- **`codex/piloto-editorial-mf`** es la más completa para vídeo: contiene toda `claude/video-compartible` salvo este documento, más el plan (`tools/video/PLAN-MEJORA.md`) y el piloto (`tools/video/editorial/`). Sus 268 pruebas pasan en un entorno limpio. **Crea tu rama desde aquí.**
- **`main` no tiene este sistema de vídeo**, sino uno anterior. Lo lleva el **PR #112** (borrador, `claude/nice-mendel-3pfhdi` → `main`), que hoy tiene conflictos en `datos/diagramas.json`, `datos/mapas.json` y `sw.js`. No incluye el plan ni el piloto, pero la rama del piloto se fusiona con la suya sin conflictos. No lo resuelvas por tu cuenta: dime si te estorba.
- **Los vídeos ya renderizados no están en Git.** `publicados.csv` registra 548 piezas de 65 libros, ninguna con enlace de YouTube, y en el contenedor de hoy no hay ni un MP4. No des por hecho que existan.
- **Audios:** los 15 del sexto lote ya están en el índice de `main`. En cambio, 101 lecciones activas tienen un audio que ya no coincide con su texto y otras 169 no tienen ninguno. De esas 101, 74 vienen de la reescritura de matices del 22 de diciembre (`docs/auditoria/2026-12-22-matiz/` en `main`).
- **Esa reescritura caduca revisiones:** 9 de las lecciones con audio desfasado son de 7 libros de la cola de YouTube (Meditaciones, Range, The Righteous Mind, The Road to Character, Influencia, Made to Stick, Hábitos Atómicos). Sus informes de hechos se hicieron sobre el texto anterior. Es el caso real perfecto para probar la entrega 1.

## Qué leer

`PLAN-MEJORA.md` primero, entero. Después `README.md`, `DISEÑO-COMPARTIBLE.md`, `REVISION-HECHOS.md` y `LOTE.md`, en `tools/video/`. Para ver un lote real de principio a fin, `docs/auditoria/2026-12-13-videos-lote-6/`. El encargo original está en `docs/prompts/mejora-sistema-videos.md` (rama `claude/video-compartible`); donde el plan lo corrija con datos, vale el plan.

El plan se escribió sin acceso a la base de datos, a Edge TTS ni a Chromium, así que sus medidas son parciales. Tú deberías tenerlos: trata sus hallazgos como hipótesis buenas que hay que reproducir.

## Las entregas

El plan da los criterios de aceptación completos. Lo que importa de cada una:

0. **Referencia.** Congela *Drive*, *Fluir* y *Fooled by Randomness* (guiones, subtítulos, huellas de voz, hojas de fotogramas) y mide el tiempo de cada fase. Sin esto no se puede afirmar luego que nada mejoró ni que nada se rompió.
1. **Verificación ligada al contenido.** La más importante. Hoy `voz_al_dia` (`tools/audio/verificar.py`) da por buena una escucha si el vídeo *pesa* lo mismo, y `cola_youtube --sin-revision` solo mira que exista un informe con el nombre del libro. La escucha y el informe deben quedar atados al contenido exacto: si cambia el guion, el vídeo o el texto de la lección, dejan de valer y la pieza se retiene. Decide y explícame qué hacer con los informes antiguos, que no llevan huella: ni darlos por buenos en silencio ni obligar a revisar todo si se puede demostrar que el texto no cambió.
2. **Audio recuperable.** Si falla una grabación, hoy la lección sale del índice y se borra su MP3. Debe conservarse la última versión válida, marcada como desactualizada si lo está.
3. **Lote reanudable.** `python -m tools.video.cli lote libros.txt`: guion → revisión de hechos → voz → render → escucha → registro → propuesta de cola. Si a un libro le falta la revisión, ese espera y los demás siguen. Relanzarlo sin cambios no rehace nada.
4. **Selección y cola.** Que ninguna pieza excluida, desactivada o sobrante llegue al registro ni a la cola. Lo dudoso se aparta, no se borra.
5. **Velocidad.** Render en un tercio del tiempo, misma máquina y misma selección. Mide antes de elegir dónde optimizar: ya hay caché de fotogramas y cuatro capturas en paralelo, así que puede que lo lento sea otra cosa.
6. **Lo que se ve y cómo se revisa.** Una página HTML por lote con miniatura, fotogramas, duración, escucha y avisos de cada pieza. Más piezas del esquema iluminadas, solo si el acierto es inequívoco.
7. **Publicación en simulación.**

**El piloto editorial** (Monty Hall) es una vía aparte: explica una idea con texto propio, no literal. Mantenlo aislado, no lo amplíes y no dejes que sus piezas entren en `tools/video/output` ni en la cola.

## Reglas de contenido

Mandan sobre cualquier mejora técnica.

- La voz y la pantalla solo dicen **texto literal de la biblioteca**, por frases o párrafos enteros, más las fórmulas fijas declaradas en el código. Ningún modelo redacta, resume ni retoca lo que se dice o se ve. Una pieza que no pasa `lint.py` no se renderiza.
- `cita_memorable` no es una cita: ni comillas ni autor. El matiz (`autocorreccion`) siempre sale.
- Nada de atribuciones, cifras, nombres o ejemplos que no estén en el texto.
- Los esquemas y mapas son los de `datos/`, dibujados con `lib/diagram.js`. Si no está claro qué pieza iluminar, ninguna.
- Texto legible en el móvil: unos 30 px como mínimo a 1080×1920.
- La revisión de hechos la hace un agente distinto del que escribió o corrigió el texto. Para eso puedes lanzar subagentes.
- El camino por defecto es gratis y sin claves. Imágenes y sonidos, solo dominio público, CC0 o CC BY.
- Si un sitio bloquea el acceso, se anota y se sigue; no se rodea.

## Cómo trabajar

- **Instala un entorno virtual** con `tools/video/requirements.txt`, más `pytest`, `pillow` y, para la escucha, `faster-whisper`. Sin `edge_tts` las pruebas ni arrancan. Chromium y ffmpeg ya están en la nube.
- **El contenedor es temporal.** Los renders duran horas y se pueden cortar: lánzalos en segundo plano, haz que se puedan retomar y guarda en Git todo lo que importe. Un script imprescindible no puede vivir en una carpeta temporal; ya se perdió así el que escuchaba los vídeos.
- **Prueba con los tres libros de referencia**, no con la biblioteca entera. Los cambios técnicos no deben alterar ni una palabra del guion ni de los subtítulos.
- **Una rama y commits pequeños**, con pruebas nuevas para lo que cambies y las 268 en verde. Para la entrega 1, incluye los casos que hoy se cuelan: mismo tamaño con otro contenido, y lección corregida después de su informe. No debilites una prueba para que pase.
- Documenta cada comando nuevo en `README.md` o `LOTE.md` y actualiza `PLAN-MEJORA.md` con lo hecho y lo medido.
- Sin secretos ni datos personales en el código, los commits o las peticiones a servicios externos. Las credenciales nunca se piden por chat.

## Qué espero de ti

Al cerrar cada entrega, un mensaje corto: qué funciona ahora que antes no, cómo lo comprobaste, números de antes y después si los hay, y qué decisión necesitas de mí, con tu recomendación. Si algo no salió o no lo pudiste comprobar, dilo tal cual.

El proyecto termina cuando un lote real de diez libros pasa de principio a fin con el comando nuevo, sobrevive a una interrupción a mitad, y tengo la página de revisión y la tabla de antes y después.

## Decisiones mías que siguen abiertas

No las resuelvas; recuérdamelas cuando toquen.

- *Superforecasting* (03ab5d36): un «90 %» sin fuente. *Drive* (746a1fd7): una frase sobre Sapolsky sin revisar. *Compórtate* (3374dc05): una frase atribuida a Stalin.
- *Fooled by Randomness* (46366fe8): fuera del vídeo hasta revisarla con el libro.
- *Verbal Judo* y *El Pensamiento Económico Antes de Adam Smith*: fuera de la cola.
- Volver a grabar los audios desfasados y los que faltan.
- El PR #112 y el permiso de YouTube.

**Empieza** comprobando el estado de las ramas y reproduciendo el fallo de `voz_al_dia`. Luego entrega 0.
