# Goals del sistema de vídeo

Qué significa «extremadamente bueno», cómo se mide y por dónde vamos. Se trabaja por ciclos: en cada uno se mide, se
ataca lo que más lejos está de su nivel, se vuelve a medir y se anota aquí. Un goal cumplido sube de nivel o se queda
como **guardia**: una comprobación automática que impide volver atrás.

Mandan siempre las reglas de contenido de `README.md`: texto literal de la biblioteca, el matiz siempre sale y, ante la
duda, no se saca la pieza.

## Tablero (26 de diciembre de 2026)

| # | Goal | Cómo se mide | Al empezar | Ahora | Nivel exigido |
|---|---|---|---|---|---|
| 1 | **No enseñar nada falso** | `revision`: piezas de la cola cuyo texto actual es, frase a frase, el que se revisó | no se medía; bastaba con que hubiera un informe con el nombre del libro | 71 de 280 con la regla más estricta de `revision` (28-dic, versiones unidas; con la anterior, 75 de 282) desde que la biblioteca ganó 211 ideas clave el 26-dic (antes, 157); las otras 209 no se pueden subir | 100 % de la cola |
| 2 | **Todo se lee** | `revisar_visual --registrados`: piezas con texto tapado, cortado o que no cabe | 140 de 203 (44 libros) | 0 de 291 (65 libros); guardia en el render | 0, siempre |
| 3 | **Se lee en el móvil** | la misma orden: piezas con algún texto por debajo de 30 px | 84 de 291 (mínimo, 22,5 px) | 0 de 291 (15.835 fotogramas); ningún rótulo puede encoger por debajo | 0, siempre |
| 4 | **Cada frase tiene su momento** | páginas que mezclan el final de una frase con el principio de otra, y cortes de página a media cláusula, en la cola | 577 de 10.498; 1.940 | 0 de 7.919; 359 (4,5 %) | 0; menos del 5 % |
| 5 | **La voz dice el guion entero** | `verificar --piezas --marcar`: escucha atada al vídeo y al guion exactos | valía si el archivo pesaba lo mismo | atada por huella; guardia en la subida | 100 % de lo que se publica |
| 6 | **Rápido** | *Drive*, pieza larga 02 (4 min 20 s), sistema original y actual medidos uno detrás de otro | 460 s | 131 s (3,5 veces más rápido) | cumplido (3 veces); que no baje de 3 |
| 7 | **Un lote, una orden** | órdenes a mano por lote de diez libros, y que se pueda cortar y retomar | una docena, según `docs/prompts` | 1: `python -m tools.video.cli lote libros.txt`; con *Drive* entero, cortado y retomado | probada con un lote de diez libros |
| 8 | **El esquema acompaña a la voz** | en la cola: piezas del esquema que se iluminan alguna vez mientras se explica, y vídeos en los que no se ilumina ninguna | 281 de 560 (50 %); 40 de 192 vídeos sin luz | 447 de 564 (79 %); 0 de 192 | 75 %, sin ningún falso acierto en una muestra de 50 revisada a mano |
| 9 | **Se revisa de un vistazo** | `pagina`, que escribe `cli lote`: página con fotogramas, avisos y motivos de retención | no existía | hecha y vista con los 4 vídeos de *Drive* | Alejandro la usa y le basta para decidir |
| 10 | **El horizontal aprovecha la pantalla** | `revisar_visual`: pantallas con el esquema al lado pegadas arriba (el hueco de abajo pasa al de arriba en un 30 % del alto) y saltos del esquema dentro de una escena | 267 de 732 (7 libros) | 0 de 6.563 (65 libros), y 0 saltos | 0 y 0, siempre |
| 11 | **La imagen cuenta, el texto apoya** | `medir_dibujo`: en los vídeos largos, palabras que se dicen con un esquema, una lista o una cifra dibujados a lo grande | 0 % (el 53 % iba con el esquema pequeño, a un lado) | 68 %; otro 28 % con el emblema del momento | 75 % |
| 12 | **Nada se queda quieto** | segundos del vídeo con un dibujo en movimiento, según el propio render (*Drive* 02) | solo al cambiar de pieza, en el recorrido del esquema (8 % de las palabras) | 246 de 264 s (93 %) | 95 % |
| 13 | **Engancha desde el primer segundo** | `medir_dibujo`: vídeos largos que abren con su esquema dibujándose mientras se dice la idea, y miniaturas con dibujo | 0 y 0 de 200 | 165 y 138 de 200 | 180 y 160 |
| 14 | **Se dibuja lo que se nombra** | vídeos largos: veces que cambia el dibujo por cada 100 palabras; parte de la locución en tramos de más de 30 palabras sin que cambie; iconos distintos por vídeo | 4,3 · 68 % · 6 | 8,2 · 36 % · 17 | 9 · 25 % · 15 |
| 15 | **Ningún vídeo repite siempre el mismo dibujo** | vídeos largos: formas distintas de dibujar por vídeo; parte de la locución con la más usada; transiciones distintas entre secciones | 4,5 · 26 % · 1 | 10,4 · 9 % · 5 | 10 · 10 % · 5 |
| 16 | **Lo explica el dibujo, no el texto** | vídeos largos: palabras de la frase a la vista, de media y en el 95 % de los momentos; parte de la locución con el dibujo a todo el escenario | 11,3 · 20 · 0 % | 6,4 · 9 · 97 % | 6 · 9 · 95 % |
| 17 | **Ningún dibujo se queda sin motivo** | palabras seguidas con el mismo dibujo, en el tramo más largo de cada vídeo (media); vídeos con un tramo de más de 100 | 155 · 77 % | 71 · 11 % | 60 · 5 % |

Matices de las cifras:

- **2.** El «antes» son los 44 libros que dio tiempo a medir. En muchas piezas el fallo era un solo fotograma, el del
  crédito del libro. Las graves tenían el esquema encima del texto durante toda la explicación (*Drive* 02: el panel
  «Autonomía» tapaba el principio de las líneas).
- **2 y 3.** Se mide el fotograma con cada página de texto entera, no los intermedios. El render sí mide todos los estados.
- **4.** La lista de palabras que «piden otra detrás» es la misma que usa el reparto (`_ENLAZA`).
- **6.** Con la voz ya guardada en los dos. La velocidad de la máquina cambia mucho de un rato a otro (el mismo vídeo ha
  tardado de 81 a 142 s), así que solo vale comparar medidas seguidas; las cifras sueltas de ciclos anteriores no sirven.
- **6.** Desde el 28-dic las imágenes van a ffmpeg por una tubería: ya no hacen falta los 6 GB de disco libre.
- **8.** Antes se medía por tramos de texto, con las listas de ámbitos incluidas (426 de 1.025). Se cambió porque muchos
  párrafos no hablan de ninguna pieza y no deben iluminar nada. Solo con esquemas de verdad, por tramos se pasa de 275 a
  372 de 744 (ciclo 10). Muestra del ciclo 9 revisada por Claude: 50 aciertos nuevos, ninguno claramente falso.

- **1.** El 26-dic la biblioteca estrenó `idea_clave` en 211 lecciones de estos libros. Los vídeos ya dicen esas frases y nadie las ha
  revisado dentro del guion: por eso 91 piezas pasan a «cambiada». No es un fallo del sistema, es la guardia haciendo su trabajo.
- **11.** El 32 % que falta es sobre todo el matiz, que lleva emblema y texto: solo recupera el esquema si nombra dos de sus piezas.
- **12.** Entre un cambio y otro se filman 15 fotogramas por segundo, y 30 junto a cada cambio. Filmar alarga el
  proceso: *Drive* 02 tardó 220 s en esta sesión, frente a los 131 s del goal 6, que **deja de estar cumplido** hasta volver a medirlo
  bien (seguido del sistema original, sin otra carga).

## Siguiente ciclo, por orden

0. **Goal 11, iconos.** Hecho: 474 iconos aprobados por el dueño el 31-dic-2026, para los esquemas de 53 libros. Los vídeos de
   esos libros hay que rehacerlos para que salgan. 13 rótulos se quedan con número a propósito: nombres propios (Aristóteles y Platón), las
   dos Nogales, los niveles de *Factfulness* y «Patéame».
1. **Goal 1.** Volver a revisar las 209 piezas retenidas de 280 (31-dic, `revision`): 204 con texto cambiado o sin el texto que se
   revisó, y 5 con algún hallazgo abierto. Solo si el dueño da el sí a lanzar revisores. `revision --frases` enumera las frases.
2. **Goal 7.** Probar un lote de diez libros, cortándolo a mitad.
3. **Hechos de los esquemas nuevos.** De las 12 piezas que estrenan esquema, 9 conservan la revisión vigente (sus textos son
   frases ya revisadas), 1 tiene una frase por revisar (The Righteous Mind, fondo-02) y 2 ya estaban retenidas por falta de
   guion archivado (Hábitos Atómicos fondo-01 y A Short History fondo-02). Van con el goal 1.
4. **Frases larguísimas.** Las de más de 60 palabras siguen ocupando varias páginas; solo se arreglan partiéndolas en la biblioteca.

## Diario

- **24-dic-2026, ciclos 1 a 7.** Revisión de hechos por frases; escucha atada por SHA-256; medida de cada fotograma en la
  propia página y bloqueo del render; arreglo del horizontal; reparto de páginas sin cortes tras artículo o preposición;
  voz, capturas y transiciones en paralelo; página de revisión; letra mínima de 30 px; lote en una orden. La locución de *Drive*, *Fluir* y *Fooled by Randomness*
  (11 piezas) es idéntica antes y después.
- **24-dic-2026, ciclo 8.** En horizontal, el esquema y el texto van centrados en el alto y el texto es más grande. Las marcas
  de página quedan fijas abajo, y si una página no cabe encoge solo su texto, para que el esquema no se mueva. En los
  mismos 7 libros, el alto vacío medio baja del 30 % al 25 %.
- **24-dic-2026, ciclo 9.** Una pieza se ilumina también cuando una frase cuenta lo mismo con otras palabras, si varias de
  ellas son solo de esa pieza y ninguna otra le disputa la frase (`frases_que_cuentan`). No cambia ni una palabra narrada.
- **24-dic-2026, ciclo 10.** También se ilumina una pieza si la voz dice su nombre corto, cuando todas lo tienen («Cheng» en
  «Cheng: fuerza directa»), o una línea entera de su descripción. Muestra de 60 revisada por Claude, sin falsos claros.
- **24-dic-2026, ciclo 11.** Una página puede llevar dos palabras más si así acaba en un signo de puntuación.
- **24-dic-2026, ciclo 12.** Las imágenes de paso ya no se comprimen: el vídeo sale
  idéntico byte a byte y tarda entre un 20 % y un 30 % menos (177 y 183 s frente a 142 y 127 s, por turnos).
- **24-dic-2026, ciclo 13.** Doce esquemas propuestos para los vídeos sin luz, con texto literal de cada lección; probados sin
  tocar la biblioteca, se encienden todos sus rótulos. Al dibujarlos apareció un defecto que la revisión no veía: palabras largas
  que dejan una o dos letras en otra línea («especializació/n»). Ahora se mide y bloquea («partida»), el texto encoge hasta que
  la palabra cabe y un rótulo con barra se parte por la barra.
- **25-dic-2026, ciclo 14.** Aplicados los 12 esquemas, con el visto bueno del dueño. Ya no queda ningún vídeo sin luz. Tres se
  ajustaron al límite de la app (`agregar.mjs`): un título más corto en Start With Why y un elemento literal más en The Righteous
  Mind (religión) y Made to Stick.
- **26-dic-2026, ciclo 15.** A petición del dueño, el texto va por frases. Cada una tiene su página (las cortas y seguidas la comparten,
  en bloques aparte), cada cláusula su línea, y una marca abajo por frase. Entra por cláusulas; lo que suena va en color y lo dicho,
  apagado. La pantalla se vacía antes de la frase siguiente y la voz calla al menos 0,7 s entre frases (antes, 0,36 s de mediana).
  La narración no cambia: los hechos revisados siguen valiendo, pero todos los vídeos anteriores hay que rehacerlos.
- **26-dic-2026, ciclo 16.** A petición del dueño, más movimiento y más a menudo, y menos peso del texto. El esquema pasa de un lado a
  ocupar el escenario, con un dibujo por tipo (`assets/escena.js`): campos que se ganan terreno, camino con luz que avanza, anillo,
  ramas, burbujas, línea entre polos. Es función del tiempo: se filma con los segundos reales de la voz (`renderer._filmar_vivas`) y se
  monta sobre los fotogramas de texto, así que el ritmo de las frases no cambia. También se recorre así el propio esquema.
- **26-dic-2026, ciclo 17.** Más cosas dibujadas, siempre con palabras del texto: las series («…: tarea, tiempo, técnica y equipo»), que
  entran con la frase que las presenta; los porcentajes, con cien puntos; el relato de un caso, como ruta con sus años; las ideas de un
  libro, como paradas. Lo que no tiene dibujo propio lleva el emblema de su momento, con un anillo que se completa frase a frase.
  Una lista cuyos puntos solo se podían llamar «Primero» y «Segundo» ya no se dibuja.
- **26-dic-2026, ciclo 18.** El arranque: la idea se dice con el esquema dibujándose desde el segundo cero, y la miniatura lleva el tema
  en grande y el dibujo en lugar de la frase entera. Si la idea recorre el esquema, el dibujo sustituye a la foto de ambiente.
- **26-dic-2026, ciclo 19.** Mirando los tres vídeos de muestra salieron tres fallos que la auditoría no veía, porque mide fotogramas
  sueltos y no la película: el emblema duplicado en vertical (el texto lo movía de sitio y se filma en un recorte fijo), una pieza
  destacada mientras la voz ya hablaba de otra, y dos frases superpuestas unas décimas en cada fundido. Corregidos los tres. La
  auditoría cuenta ahora cuántas veces cambia de sitio cualquier dibujo filmado, en todos los formatos. Lo destacado dura la frase que
  nombra la pieza y la siguiente. Quedan 4 arranques del tipo «Para la emoción, …» que encienden su pieza, revisados uno a uno. Con ese control: 291 vídeos,
  0 defectos; 6 cambios de un dibujo a otro, que son correctos, y 1 desplazamiento real de 16 px en una ruta, corregido.
- **28-dic-2026, unión de las dos versiones.** Se juntan esta rama y `claude/funny-brown-gz9q2u`. El aspecto, el ritmo y los
  dibujos son los de aquí; la revisión de hechos (`revision`), la vigencia (`vigencia`), el lote (`cli lote`), la escucha, el
  registro y las guardias de subida, los de la otra. En los 280 vídeos de la cola, la locución, las páginas de texto y sus
  tiempos salen iguales que antes; en 12 se ilumina alguna pieza más del esquema (rótulos partidos). *Drive* 02 hecho con las dos:
  mismo sonido y mismos subtítulos; en la imagen solo cambian 45 de 8.840 fotogramas, por un fotograma de diferencia dentro de
  las transiciones. Tarda lo mismo (276 y 263 s). Las fichas de `referencia/` son del estilo anterior y hay que
  volver a congelarlas.
- **31-dic-2026, ciclo 20.** Al dueño le gusta el estilo. Iconos: contadas una vez y sin los ámbitos (que son etiquetas y no llevan número),
  faltaban 487 piezas de 65 libros, no las 2.229 que salían al contar cada aparición. Se eligen leyendo el texto de la pieza, sin repetir
  icono dentro de un mismo esquema, y sin mezclar iconos y números en él.
- **31-dic-2026, ciclo 21.** El dueño pide más iconos, dibujos y dinamismo. Diccionario de palabras dibujables
  (`iconos_palabras.json`, aprobado por él el mismo día). Una página que nombra de dos a
  cuatro cosas las dibuja una a una, con su palabra tal cual, y cada una se enciende justo cuando la voz la dice; si nombra una sola, el
  emblema se transforma en ella. El esquema no se tapa cuando se estrena ni cuando la voz nombra una pieza suya; las preguntas no se
  dibujan, para no dar la respuesta. Las listas y los ámbitos llevan icono si lo tienen todos sus rótulos. Las expresiones hechas
  («en lugar de», «todo el mundo») no cuentan. El texto, las páginas y la locución no cambian. La revisión de hechos queda en pausa.
  Auditoría de los 65 libros con el diccionario puesto: 289 vídeos, 0 defectos, 0 saltos. El contador de saltos compara ahora solo
  fotogramas con el mismo dibujo (antes contaba como salto pasar de uno a otro). Muestras: Moonwalking 01, Supercommunicators 01 y
  Zero to One 01 en vertical; la voz se oye entera en las tres (0,94 a 0,97).
- **31-dic-2026, ciclo 22.** «Más tipos de dibujos, de esquemas, de secuencias, saltos, etcétera.» Cada esquema se puede dibujar de varias
  maneras que dicen lo mismo (`compartir.FORMAS`, `escena.js`): un contraste, como campos, balanza o camino que se bifurca; unos pasos,
  como camino, escalera, engranajes o secuencia en primer plano; un tema y sus partes, como ramas o panal; lo que la voz nombra, en
  discos, cartas que se dan la vuelta, dibujos a trazo o secuencia; el emblema, con anillo, hexágono o rayos. Se turnan solas
  (`variar_formas`): un esquema conserva la suya en su sección, o dos escenas seguidas si es larga. Forma nueva, además, para «no es A,
  sino B» (`giro`): A se tacha y entra B cuando la voz dice «sino»; 75 casos en los 65 libros, leídos uno a uno. Cinco transiciones entre
  secciones, de la misma duración que la única que había. Ni el texto, ni las páginas, ni la voz cambian.
- **31-dic-2026, ciclo 23.** «Que se vea explicado más en formato visual que no tanto en formato de texto, porque para el texto ya tenemos
  nuestra página.» El dibujo ocupa todo el escenario y crece con él, y el texto pasa a subtítulo: solo la cláusula que suena
  (`_stage_visual`). El emblema, que iba al lado del texto, va al centro y lleva debajo la palabra que dibuja. Una cifra se enseña en
  grande con lo que cuenta («200 rondas», `dato`). En el recorrido del esquema se ve una línea por pieza y el resto se oye. Las preguntas
  siguen en grande, porque hay que leerlas. La voz, los tiempos y los subtítulos (.srt), que llevan el texto entero, no cambian.
  Al mirar la primera muestra (*Factfulness* 1) salió otro fallo: el mismo esquema seguía puesto minuto y medio aunque la voz hablase de
  otra cosa. Ahora solo se queda en las páginas que nombran una de sus piezas (heredar la encendida no cuenta); en las demás se dibuja lo que
  se nombra, y el esquema vuelve. Cambios de dibujo por 100 palabras: 8,2 → 10,8. Siguiente: los tramos de más de 100 palabras que quedan son
  páginas sin nada del diccionario (*Confesiones* 10), y el rótulo de arriba cambia a la vez que el dibujo, quizá demasiado.
  Otro que solo se vio mirando *Grit*: el rótulo largo de arriba se partía en dos y pisaba la barra de avance (3 páginas en 16:9 y 81 en
  9:16 de 141). `unaLinea` lo junta y `revisar` ya lo detecta. Repaso final: 289 vídeos, 0 defectos, 0 saltos. Muestras: *Factfulness* 1,
  *Grit* 1 y *El príncipe* 4 (vertical).
- **1-ene-2027, ciclo 24.** «Se usan los dibujos de una forma redundante y a veces se muestra un dibujo con una palabra abajo a su lado que
  no tiene relevancia ninguna para potenciar el argumento.» El fallo era de base: se dibujaba lo que la voz **nombra** («libro», «capítulo»,
  «escribe»), no lo que **sostiene**. Ahora hay un guion de dibujos por lección (`guion_visual.py`, `guiones_visuales/<libro>.json`): cada
  tramo dice qué relación enseña, con palabras literales que se comprueban, y una frase sin relación va sola, sin adorno. Dibujos nuevos:
  `causa` (con `duda`, si no está probada), `medida` (tantos de tantos), `deriva` (errores repartidos o hacia un lado), `curvas` (se mantiene,
  se rompe, se apaga, crece, vuelve a cero), `desvio`, `extremos` y `junta`. El rótulo de arriba ya no cambia con cada dibujo.
  Hechos: *Factfulness* 1, *Grit* 1 y *El príncipe* 4. **Sin guion**, las palabras con icono solo salen si son parte de la idea y van al menos
  dos, el emblema de adorno desaparece y casi todo queda en texto (59 % de la locución): `cli` avisa, y no conviene renderizar así.
  Siguiente, si a Alejandro le gusta: escribir los guiones del resto de piezas.
- **1-ene-2027, ciclo 25.** El dueño elige «Empezar por 10 libros»: verlos antes de seguir con el resto. Guiones de las 34 lecciones largas de
  *Hábitos Atómicos*, *El hombre en busca de sentido*, *The Psychology of Money*, *The Lean Startup*, *El arte de la guerra*, *Meditaciones*,
  *Why We Sleep*, *Antifragil*, *Thinking, Fast and Slow* y *Cómo Ganar Amigos*. Locución que va solo en texto: 59 % → 34 % (sin esperar más de ocho palabras con el dibujo vacío). Para no escribir
  el JSON a mano, `escribir_guion.py`: una línea por dibujo, y el programa encuentra dónde empieza. Dibujos nuevos: `cola` (la mayoría en nada y
  unos pocos con casi todo), barras de tanto por ciento en `medida`, `ciclo`, y cinco curvas (meseta, se dispara, campana, se agota y se
  recupera, crece poco). Las listas de cosas concretas llevan icono, o todas las piezas o ninguna. Leídos los 34 uno a uno, lo que había que
  corregir: «no en la mañana» salía resaltado (en un contraste, lo descartado ya no le quita el sitio a lo defendido); «no solo A» no es
  tachar A; una flecha no vale para dos cosas que solo van juntas; y el visto bueno de «sino B» es una advertencia si B es malo.
  Siguiente, si le gustan: las lecciones que quedan, con la misma herramienta.
