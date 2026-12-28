# Revisión de hechos antes de publicar un vídeo

La voz lee el texto de la biblioteca tal cual, así que un error de la lección sale dicho en un vídeo público.
Ningún control mecánico lo ve: hace falta un revisor independiente que contraste el guion con fuentes.
En la primera pasada (25 libros, diciembre de 2026) encontró 11 errores y 42 dudas; 6 libros tenían al menos un error
(`docs/auditoria/2026-12-04-videos-libros-en-cola`, `docs/auditoria/2026-12-05-videos-libros-originales-en-cola`
y las correcciones en `docs/auditoria/2026-12-05-correcciones-biblioteca.md`).

**Regla: un libro no entra en `cola_youtube.txt` sin pasar esta revisión.**
Lo comprueba `python -m tools.video.cola_youtube --sin-revision` (y un test): cada libro de la cola necesita un informe
válido en `docs/auditoria/`. Un archivo vacío o sin la huella del guion no cuenta.

**El informe vale para un texto exacto, no para un libro.** Cada pieza se compara frase a frase con lo que leyó el revisor
(`revision.py`): lo que se oye y lo que solo se ve, como el pie de un esquema. Si la lección cambia después, la pieza queda
apartada de la cola y de la subida hasta que alguien revise lo que cambió. Para verlo:

    python -m tools.video.revision "Drive" --frases     # qué está al día y, si no, qué frases lo impiden
    python -m tools.video.revision                      # toda la cola

| Estado | Qué significa | Qué hacer |
|---|---|---|
| al día | todas sus frases se revisaron, o son un cambio que aprobó el dueño después del informe | nada |
| texto cambiado | tiene frases que nadie revisó, o falta alguna que sí se revisó | revisar solo esas (`--pendientes`, abajo) |
| hallazgo abierto | el informe señaló una frase que sigue en el guion | corregirla en la biblioteca o decidir que se queda |
| sin revisión | no hay informe válido del libro | revisión completa |

«Que se queda» lo decide el dueño y se anota en `tools/video/decisiones-hechos.csv`
(`libro,frase,decision,motivo,fecha`, con `se queda` en `decision`).

**Informes anteriores a esta regla.** No llevan huella. Se admiten los de una lista cerrada,
`docs/auditoria/huellas-antiguas.json`, y se comparan igual, frase a frase: con el guion que quedó archivado o, si no quedó,
con el que se pudo reconstruir (`docs/auditoria/2026-12-23-huellas/LEEME.md`). A la lista no se añade nada nuevo.

**Y cada frase narrada tiene que ser la revisada.** `python -m tools.video.revision` compara el guion de hoy con el
`.md` archivado junto al informe y con las correcciones aprobadas. Si el informe no guardó su guion (los del 4 y 5 de
diciembre), no se puede demostrar qué se revisó y la pieza queda retenida: hay que volver a revisarla. **Archiva siempre el
`.md` al lado del informe.**

## Pasos

1. Vuelca el guion que saldría hoy (no hace falta renderizar): `python -m tools.video.guion_para_revision --salida docs/auditoria/<fecha>-<lote> "Título"`.
   Con `--pendientes` salen solo las piezas que no están al día, con lo nuevo marcado con «▶» y lo que ha desaparecido con «−».
   Deja un `.md` para el revisor y un `.guion.json` con las mismas frases y su huella: los dos se guardan.
2. Encarga la revisión a un agente **distinto** del que escribió o corrigió el texto, con búsqueda web, unos cinco libros
   por agente, con el encargo de abajo. Solo lee e informa.
3. Guarda los informes en esa misma carpeta, junto a su `.guion.json`. Si el guion archivado no da la huella del informe, el informe no vale.
4. **Error**: se corrige en la biblioteca con el cambio mínimo (la frase antigua como condición del `update`), junto con las
   preguntas y esquemas que repitan el dato; se regeneran el vídeo y el audio de la lección; el libro entra en la cola.
   **Duda** sobre una cifra, un nombre o una atribución concreta: se retira o se suaviza igual. **Duda** opinable: se anota.
   Si las dudas afectan a la estructura de varias lecciones y no se resuelven sin el libro delante, el libro no entra.
5. Límite conocido: el revisor trabaja con búsqueda web y memoria, casi nunca con el texto del libro. Cada informe dice
   en «comprobado» qué quedó solo de memoria.

## Encargo para el revisor

> Eres un revisor independiente de hechos. No escribiste estos textos y no tienes que defenderlos. Objetivo único del dueño: que el oyente NO adquiera conceptos erróneos.
> 
> Cada fichero .md que se te asigna contiene, de un libro, el guion literal que una voz va a leer en vídeos públicos de YouTube (resúmenes de lecciones de la app «Mente Fría»; texto en español). Cada sección «## pieza — título (lesson_id …)» es un vídeo. El texto del «fondo-NN» es la lección completa (cuerpo, idea clave y matiz/autocorrección); «presentacion» y «caso» reutilizan frases de las lecciones.
> 
> Si un guion lleva frases marcadas con «▶», las demás ya se revisaron: comprueba las marcadas, y también si cambian el sentido de lo que las rodea. Las que empiezan por «−» ya no salen: di si al faltar queda algo falso o engañoso. Lo que va bajo «Solo en pantalla» también se publica: compruébalo igual.
> 
> Para cada fichero comprueba, con BÚSQUEDA WEB siempre que sea posible (no solo memoria):
> 1. Atribuciones: ¿el libro/autor defiende de verdad lo que se le atribuye? ¿Se atribuye al libro algo que es de otro autor o una interpretación posterior?
> 2. Datos concretos: cada cifra, año, nombre propio, experimento, anécdota biográfica: ¿es correcto?
> 3. Citas entrecomilladas o en latín/inglés atribuidas a alguien: ¿son reales y están bien atribuidas?
> 4. El matiz/crítica que se menciona: ¿es real y está bien descrito?
> 
> Severidad:
> - ERROR: afirmación falsa, atribución falsa, cifra/fecha/nombre/cita incorrectos (con fuente que lo demuestre).
> - DUDA: no se puede confirmar ni refutar tras buscar, o es una exageración/simplificación que puede inducir a error.
> No informes de lo que está bien, ni de estilo, ni de matices opinables. Sé estricto pero no inventes problemas: cada hallazgo necesita evidencia.
> 
> NO modifiques ningún fichero del repositorio ni ninguna base de datos. Solo escribe tu informe.
> 
> Salida: escribe un fichero JSON por libro en la misma carpeta, con nombre <nombre-del-md>.informe.json:
> {"libro":"…","huella_guion":"la que pone en la cabecera del .md, copiada exacta","hallazgos":[{"pieza":"fondo-03","lesson_id":"…","severidad":"ERROR|DUDA","frase":"la frase literal afectada, copiada exacta","problema":"…","correcto":"qué dice la fuente","evidencia":"url"}],"comprobado":"una línea: qué se verificó con web y qué solo de memoria"}
> Y devuelve como respuesta final solo un resumen de 10 líneas como máximo: nº de ERROR y DUDA por libro y los ERROR más graves.
