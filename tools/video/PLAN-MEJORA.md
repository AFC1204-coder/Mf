# Mente Fría · Plan de mejora del vídeo

> Diagnóstico del 16 de diciembre. Lo que ya se ha resuelto y lo que falta está en [GOALS.md](GOALS.md).

16 de diciembre de 2026 · Fase 1 parcial · Base `claude/video-compartible` en `7e37217ed6db1fad70f05fe8af55d50207742927`.

> **Actualización del 23 de diciembre de 2026.** Las entregas 0 a 6 están hechas y de la 7, la simulación; ver la sección 6. Lo que sigue es el diagnóstico de partida y se conserva como estaba.

**Primera prioridad.** Vincular cada decisión editorial y cada escucha al material exacto que se va a publicar. El sistema puede aceptar una escucha antigua. La prueba descrita abajo lo reproduce. No hay evidencia de que se haya publicado una pieza incorrecta.

**Decisión pendiente.** Completar la referencia de Drive con acceso al corpus, Edge y Chromium antes de modificar el generador. No empezar la fase 2 sin aprobación del dueño. Este documento es el único cambio en Git.

## 1. Qué se midió

Las copias locales encontradas pertenecían a otras revisiones. Para evitar mezclarlas se extrajeron los módulos desde GitHub a un directorio temporal del Mac y se verificaron los identificadores Git de los módulos Python de primer nivel de tools/video. Se usaron entornos existentes y fuentes locales. La extracción es parcial, sin la colección completa de datos ni de auditorías. Las pruebas siguientes son independientes y sus tiempos **no se suman**. Hubo actividad concurrente.

| Operación | Muestra y resultado | Tiempo de pared | CPU y memoria |
|---|---|---:|---|
| Guion y control | Libro de prueba de tests/fixtures.py, plan_libro por defecto y lint_pieza, 7 piezas, 40 escenas, 0 errores | 0,042 s | Proceso con importaciones, 0,409 s de CPU y 40,3 MiB de pico |
| Voz local | Primera locución de la pieza libro validada, Kokoro em_alex en frío, 2,30 s de audio | 13,27 s | Proceso completo hasta ese punto, 11,70 s de CPU y 1.139 MiB de pico |
| Captura vertical | 87 estados y 7 portadas, 94 solicitudes, 92 HTML distintos, 0 PNG. Chrome y Brave cerraron antes de abrir CDP. La ruta clásica también falló | 6,36 s hasta el fallo en Brave | Python 0,85 s CPU y 52,9 MiB de pico, hijos 1,06 s CPU |
| Codificación aislada | Primeros 30 s de un MP4 local anterior de Fluir, 1080×1920, 30 fps, sin audio, libx264 veryfast CRF 21 a salida nula. Incluye decodificación | 10,526 s | 42,806 s de CPU, ocupación media equivalente a 4,07 núcleos. Unidad de memoria de ffmpeg ambigua en macOS, descartada |
| Transcripción | Fluir, 8 MP3 locales, 1.098,78 s de audio. faster-whisper 1.2.1 base, CPU int8, español fijado, 5,1 veces tiempo real | 215,66 s sin carga del modelo, 217,33 s con arranque | 794,77 s de CPU, 3,66 núcleos medios. Sin pico fiable por restricción de sysctl |

La transcripción terminó en las ocho lecciones. El medidor externo devolvió error al consultar el reloj del sistema. No se contrastó el texto de esas grabaciones con el corpus. El verificador normal usa small por defecto y comprueba el idioma. Kokoro no representa el coste ni las marcas de Edge.

**Drive.** En el lote 6 hay una presentación y tres fondos (02, 03 y 05). El guion archivado contiene 2.179 palabras sin encabezados. El informe registró un error y una duda, y el resumen recoge tres cambios. Queda a criterio del dueño la atribución sobre Sapolsky en la lección 746a1fd7. El archivo previo a las correcciones no sirve como referencia vigente. La ejecución con --script-only falló al resolver el servidor de Supabase. No se llegó a Edge. No hay tiempo completo, uso conjunto de recursos ni capturas reales de Drive.

**Pruebas.** Python 3.14, `python -m unittest discover -s tools/video/tests`, 256 pruebas en 3,254 s. 254 pasaron y dos dieron error de conexión al cargar Decisive en test_cola_youtube (lo retenido y lo ya subido). No había pytest en ese entorno. La comprobación de la cola sin su fichero real puede pasar vacía. Repetir con el árbol completo y `python -m pytest -q tools/video`. La cifra de 254 no certifica el estado de la rama.

**Registro y revisión.** publicados.csv contiene 548 filas de 65 libros y cero enlaces YouTube. No acredita el estado de la cuenta ni del token. Los resúmenes de los lotes 2 a 6 reúnen 40 libros, 34 errores y 119 dudas registradas antes de resolverlas. En el sexto lote se aprobaron 38 cambios y se excluyó una lección de Fooled by Randomness. Es un caso útil para comprobar que una retirada se respeta aunque queden vídeos en disco.

## 2. Flujo vigente

Desde la raíz, con el entorno de vídeo activo. Ejemplo para un libro. Los comandos que generan índices o medios se ejecutan en una copia de trabajo aislada. Esta lista documenta el flujo y no autoriza una publicación.

1. Preparar la selección existente y los guiones. La opción --seleccionadas toma una pieza de libro, largos elegidos y casos aprobados. Comprobar manualmente que el volcado contiene todas las claves y el título exacto. guion_para_revision busca el primer script.json coincidente entre aspectos, por lo que puede tomar otro anterior.

```sh
python -m tools.video.cli libro "Drive" --format compartir --seleccionadas --script-only
python -m tools.video.guion_para_revision --salida /tmp/mf-revision "Drive"
```

2. Seguir REVISION-HECHOS.md. El revisor independiente entrega el informe por libro con evidencia y límites. Registrar la decisión del dueño sobre cada hallazgo. Si el dueño aprueba cambios, aplicarlos por separado en la biblioteca, conservar el historial, regenerar el guion y revisar las diferencias. Regrabar solo las lecciones afectadas. ID representa el identificador real.

```sh
python -m tools.audio.generar_audiolibro "Drive" --lecciones "$ID"
python -m tools.audio.verificar "Drive" --lecciones "$ID"
```

3. Generar los vídeos. Para reproducir la presentación vertical y los fondos horizontales de Drive se pueden usar estos filtros. Si el lote pide también fondos verticales, omitir --piezas en el primer comando. Fijar esta elección antes de comparar tiempos.

```sh
python -m tools.video.cli libro "Drive" --format compartir --seleccionadas --aspecto 9:16 --piezas presentacion
python -m tools.video.cli libro "Drive" --format compartir --seleccionadas --aspecto 16:9 --piezas fondo
python -m tools.audio.verificar --piezas tools/video/output/drive --marcar --pendientes
```

4. Revisar voz.json, vídeo, subtítulos, miniatura y manifiestos. Registrar con publicados y comprobar el resultado por aspecto. El registro puede actualizar datos/videos.json. La cola de títulos se mantiene a mano tras la revisión. Comprobar informes, pendientes, retenidas y simulación. No ejecutar el envío real. La simulación puede recorrer otros libros registrados.

```sh
python -m tools.video.cli publicados
python -m tools.video.cola_youtube --sin-revision
python -m tools.video.cola_youtube --plan --max 40
python -m tools.video.subir_youtube --simular
python -m pytest -q tools/video
```

## 3. Hallazgos que cambian el orden de trabajo

- **Escucha caducada.** En tools/audio/verificar.py, voz_al_dia compara video_bytes con el tamaño del archivo. En un directorio temporal se cambió abcd por efgh con una marca positiva de cuatro bytes. La función devolvió la marca positiva. Es una prueba del criterio de vigencia, sin decodificar vídeo. Cambiar solo el guion tampoco invalida esa marca. subir_youtube consume este control cuando se exige voz.
- **Informe antiguo.** cola_youtube.sin_revision reconoce nombres de informe, incluso recortados. No verifica contenido, resolución ni versión. Un nombre coincidente no demuestra que se haya revisado la narración actual.
- **Pérdida de audio.** generar_audiolibro ya distingue texto y receta de voz. Ante una excepción retira la lección del índice y elimina el MP3. Hay que conservar la última versión válida por separado y evitar presentar una versión anterior como vigente.
- **Trabajo ya resuelto en parte.** Edge intenta hasta seis veces con esperas de 3, 6, 12, 24 y 48 s. CachedTTS reutiliza locuciones y process_compartir aísla fallos. El verificador de vídeos ya está integrado en el repositorio. Falta coordinar estados y comprobar que la voz efectiva invalida correctamente cada salida.
- **Captura.** frames.py deduplica por HTML y dependencias. cdp.py comparte navegador y usa por defecto cuatro trabajadores por tanda. renderer.py mantiene estados estáticos con duraciones. La cifra impresa de fotogramas principales excluye portada e intermedios. El directorio _work se elimina normalmente al terminar. Medir también las caídas a captura clásica, transiciones y ffmpeg antes de elegir una optimización.
- **Restos.** publicados lee manifiestos y filtra estados. Una carpeta suelta no implica por sí sola que se encole. Sí hay riesgo al reutilizar guiones entre aspectos, recorrer archivos para escuchar o conservar manifiestos viejos. process_pieza escribe el guion antes del lint y puede quedar al lado de un MP4 previo. Separar borradores y artefactos aprobados.

## 4. Entregas propuestas tras la aprobación

Cada fila corresponde a una entrega pequeña con pruebas y documentación en README.md y LOTE.md. Dividir en commits independientes si hay varios cambios.

| Orden e impacto | Riesgo y protección | Criterio para aceptar |
|---|---|---|
| 0 · Referencia y medidas, alto | Comparar lotes distintos ocultaría regresiones. Congelar Drive, Fluir y Fooled by Randomness con selección y versiones revisadas | Conservar script.json, guion.md, SRT, huellas de voz, hojas de fotogramas y tiempos por etapa. 256 pruebas existentes en verde en entorno completo |
| 1 · Verificación, crítico | Reutilizar aprobaciones caducadas. Vincular informe y decisiones a la huella de las fuentes y del guion. Escucha ligada a SHA-256 del medio, guion, modelo y configuración | Igual tamaño con bytes distintos, cambio de guion o informe incompleto bloquean el paso. Cero envíos o registros como aptos ante error, idioma dudoso u omisión pendiente |
| 2 · Audio recuperable, alto | Perder una versión válida o introducir otra voz. Generar en temporal, verificar y sustituir de forma atómica. Guardar última válida y marcar desactualizada si procede | Fallo inyectado conserva copia e índice coherente. Cambiar receta invalida solo los audios afectados. Fallos transitorios recuperables se resuelven sin relanzar y los permanentes quedan explicados |
| 3 · Lote reanudable, alto | Saltarse la revisión o mezclar versiones. Estado por libro, pieza, aspecto y fase, escrito de forma atómica. Bloqueo por pieza y huellas de entrada y salida | Interrumpir después de cada fase, relanzar y obtener el mismo resultado. Segunda ejecución intacta con cero síntesis, capturas, codificaciones o escuchas nuevas. Un fallo no detiene otros libros |
| 4 · Selección y cola, alto | Borrar históricos o admitir restos. Comparar plan activo con manifiestos y disco. Excluir primero, mostrar motivos y mantener cuarentena reversible. Proteger publicaciones y auditorías | Probar retirada, desactivación, borrador, duplicado por aspecto y vídeo sin huella. Cero huérfanas en registro nuevo o cola. Nunca eliminar enlaces existentes |
| 5 · Rendimiento, alto | Saturación de CPU y memoria o cambios de sincronía. Probar por separado caché persistente, 1 y 2 piezas simultáneas, límites de ffmpeg, reaprovechamiento de Chrome y reintento solo de capturas pendientes | Mediana de render como máximo un tercio de la inicial en igual máquina y selección. Sin cambios de narración, guion ni SRT de referencia, sin pérdidas de fotogramas ni cortes |
| 6 · Presentación y revisión, medio | Inventar texto o señalar mal. Auditar nodos visibles y procedencia por estado, tipografía real, recortes y tiempos. Ampliar guia.py solo con coincidencias inequívocas y evidencia por palabra | Cero texto sin origen, matices omitidos o nuevas iluminaciones erróneas en muestra revisada. Medir cobertura antes y después. Avisar por debajo de 30 px a 1080×1920. HTML local con miniatura, hoja, duración, aspecto, Whisper y avisos de cada pieza |
| 7 · Preparación de publicación, alto | Subida accidental o exposición de secretos. Separar cola propuesta de cualquier cola que consuma Actions. Simulación por defecto. Credenciales solo del dueño | Simulación excluye publicadas, retenidas y pendientes. Verificar el archivo exacto que se subiría. Cero llamadas de subida sin orden expresa |

El futuro comando `python -m tools.video.cli lote libros.txt` leería un título exacto o ID por línea. Resolvería ambigüedades antes de trabajar. Seguiría el orden guion y lint → revisión y decisión → voz → captura y montaje → escucha → registro → propuesta de cola. Al faltar revisión, dejaría ese libro en espera y seguiría con el resto. Al final distinguiría hechos, reutilizados, retenidos, fallidos y pendientes con la causa y la acción necesaria.

Mantener las fórmulas y rótulos declarados, idea_clave y autocorreccion. Nunca entrecomillar ni atribuir cita_memorable. Conservar esquemas y mapas originales con lib/diagram.js, sin redacción generativa ni cambios automáticos del corpus. Ante ambigüedad, dejar el esquema sin resaltar. Solo medios con procedencia y licencia permitida. Mantener el camino gratuito sin claves y registrar los bloqueos externos sin sortearlos.

## 5. Comparación pendiente y prueba final

Fijar primero el mismo equipo, versión de navegador, ffmpeg, voz, modelo local, carga de fondo y número de piezas por aspecto. Registrar tres pasadas de Drive antes y después con cachés de fotogramas vacías y audio idéntico. Medir por separado la generación fría de voz y el relanzamiento sin cambios. Contar solicitudes, PNG generados, aciertos, intermedios y portadas. Medir tiempo de pared, CPU y pico de memoria del árbol de procesos. No sumar duraciones que se solapan. Separar la espera humana del tiempo automático.

| Indicador | Antes | Después y objetivo |
|---|---|---|
| Render de diez libros | Más de 5 h comunicadas por el dueño, sin medición comparable aquí | Pendiente, ≥3× sobre referencia comparable |
| Fallos transitorios recuperados | Seis intentos de Edge, tasa real desconocida | Recuperados / transitorios por servicio y pruebas con fallos inyectados |
| Intervenciones por lote | Aproximadamente doce comandos según el dueño | Un comando repetible y decisiones humanas contadas aparte |
| Bloques con iluminación | Aproximadamente la mitad según el dueño | Medir bloques con acierto / bloques con esquema aplicable y revisar falsos positivos |
| Huérfanas | Sin inventario del disco de producción | Total por causa y cero aceptadas en cola |

La prueba histórica de DISEÑO-COMPARTIBLE.md produjo 280 piezas en otra máquina y con otra selección. No usarla como denominador. Tras validar los tres libros, ejecutar en fase 3 diez libros reales con la misma selección de referencia antes y después, entregar el HTML y la tabla completa, y dejar la publicación desactivada.

**Decisiones del dueño.** Recomiendo validar inicialmente presentación vertical y fondos horizontales, conservar las versiones antiguas en cuarentena sin borrado automático y exigir revisión expresa de las dudas pendientes de Drive antes de habilitar su cola. Si se necesitan también fondos verticales, incluirlos en ambas mediciones desde el principio.

## 6. Hecho y medido, 23 de diciembre de 2026

Rama `claude/funny-brown-gz9q2u`. Máquina de la nube con 4 núcleos y 15 GB de memoria, Chromium 1 por núcleo, ffmpeg 6.1.1, voz Edge y Whisper `small`.

| Entrega | Qué hay ahora | Cómo se comprobó |
|---|---|---|
| 0 · Referencia | `referencia.py` y `referencia/`: Drive, Fluir y Fooled by Randomness tal como salían (guion, subtítulos, huella del sonido, 24 fotogramas y tiempos) | Mover el instante de los fotogramas 0,9 s se detecta en 14 de 24 celdas |
| 1 · Verificación | `revision.py` y `vigencia.py`: el informe vale para un texto exacto, frase a frase. La escucha y la subida, para un archivo exacto (SHA-256) | Mismo tamaño con otro contenido y lección corregida tras su informe dejan de valer |
| 2 · Audio | Una grabación que falla conserva la anterior, marcada como desactualizada si lo está | Fallos inyectados en cada paso |
| 3 · Lote | `cli lote libros.txt`, se corta y se retoma | Prueba automática que corta en cada pieza y en cada paso, y dos cortes en seco (`kill -9`) y uno ordenado en el lote real |
| 4 · Selección | El registro solo admite piezas elegidas hoy: quedan 289 filas y 259 pasan a `publicados-apartadas.csv` con su motivo. `retirada` en `seleccion.csv` quita una lección de todas las piezas | Ninguna fila del registro queda fuera de la selección de hoy |
| 5 · Velocidad | Tabla de abajo | Guion, subtítulos y sonido idénticos a la referencia, y los mismos fotogramas |
| 6 · Página | `index.html` de cada lote | Enlaces comprobados, también con vídeos que cambiaron |
| 6 · Esquemas | Regla nueva para rótulos partidos (`ROTULOS_PARTIDOS`), activada el 23 de diciembre con el visto bueno del dueño. Cambia 12 vídeos a fondo de la cola, ninguno del lote de prueba | 15 rótulos más encendidos en los libros de la cola (281 → 296 de 560). Revisados uno a uno, sin error |
| 7 · Publicación | `subir_youtube` simula salvo que se pida `--subir` | Prueba con la red cortada: cero llamadas |

### Render

*Drive*, `fondo-03`, 246 s de vídeo, voz en caché, tres pasadas alternas sin otra carga:

| Fase | Antes (mediana) | Ahora (mediana) |
|---|---|---|
| Captura | 127,6 s | 23,5 s |
| Transiciones y codificación | 215,5 s | 48,8 s |
| Voz y sonidos | 3,2 s | 3,0 s |
| **Total** | **348 s** | **75 s** |

De dónde salía el tiempo: comprimir en PNG cada fotograma de transición para que ffmpeg lo abriera después, convertir el color 30 veces por segundo en imágenes quietas, y capturar con cuatro pestañas de un solo Chrome, que dibujan por turnos.

### Escucha

Al medir apareció un fallo que ya estaba: con siete segundos de voz en silencio, el reconocedor inventaba unas palabras en el hueco y el vídeo pasaba. Ahora una frase dudosa solo se acepta si se oyen al menos siete de cada diez de sus palabras, en su sitio. Las escuchas con el criterio anterior dejan de valer. Además, solo se vuelve a oír el tramo dudoso: ese vídeo pasa de 154 a 75 s.

### Lote real de diez libros

`python -m tools.video.cli lote tools/video/lotes/2026-12-23-prueba.txt`: 40 piezas; 33 listas y 7 esperando una decisión sobre sus hechos. Se cortó tres veces (dos con `kill -9`, una de forma ordenada) y se siguió con la misma orden. Como mucho se repitió la pieza que estaba a medias. Relanzado al final sin cambios: 0 locuciones, 0 vídeos, 0 escuchas, 20 s.

| | Antes | Ahora |
|---|---|---|
| Render de las 8 piezas comunes con la referencia, sin contar la voz (28 min de vídeo) | 2.364 s | 568 s (4,2 veces menos) |
| Render de las 33 piezas (114 min de vídeo) | no se midió | 2.260 s |
| Escucha de las 33 piezas | no se midió | 1.241 s |
| Pruebas | 268 | 346 |

La voz estaba ya en caché. Grabarla por primera vez se suma a esos tiempos y depende del servicio. Los tiempos de «antes» de esta tabla se tomaron con algo de carga ajena; la medida limpia es la de *Drive* `fondo-03`.

Las 8 piezas comunes son iguales a la referencia en guion, subtítulos, sonido y fotogramas. Las otras 3 de la referencia no se generan hoy: `fondo-07` de *Fluir* y `fondo-02` de *Fooled by Randomness* esperan una decisión, y la presentación de este último incluía una lección retirada.

### Lo que no está comprobado

- La escucha solo señala huecos de seis palabras o más. El criterio nuevo se probó silenciando siete segundos en dos vídeos, no con todos los tipos de fallo.
- La revisión de hechos de este lote se hizo con resúmenes de búsqueda, sin abrir los libros.
- Las pruebas de JavaScript no se ejecutaron en esta máquina. No se tocó ese código.
- La subida real a YouTube no se ha probado, solo su simulación.

## Adenda · piloto editorial, 16 de diciembre

Se ha desarrollado una [rama experimental de selección y demostración](editorial/README.md) a petición del dueño. Es independiente del render literal y de la cola de publicación. Incluye memoria SQLite, contraste semántico opcional, tres fichas y un ensayo completo sobre dos variantes de Monty Hall. En el entorno de revisión se completaron 268 pruebas, las 256 anteriores más 12 nuevas. No se han activado envíos, gastos recurrentes ni cambios del corpus.

Las mediciones de este ensayo no sustituyen la referencia de Drive del circuito anterior. La aceleración, el lote integral, la producción creativa autónoma y la calibración de autorizaciones siguen pendientes.
