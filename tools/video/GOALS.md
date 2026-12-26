# Goals del sistema de vídeo

Qué significa «extremadamente bueno», cómo se mide y por dónde vamos. Se trabaja por ciclos: en cada uno se mide, se
ataca lo que más lejos está de su nivel, se vuelve a medir y se anota aquí. Un goal cumplido sube de nivel o se queda
como **guardia**: una comprobación automática que impide volver atrás.

Mandan siempre las reglas de contenido de `README.md`: texto literal de la biblioteca, el matiz siempre sale y, ante la
duda, no se saca la pieza.

## Tablero (24 de diciembre de 2026)

| # | Goal | Cómo se mide | Al empezar | Ahora | Nivel exigido |
|---|---|---|---|---|---|
| 1 | **No enseñar nada falso** | `revision_hechos`: piezas de la cola cuyo texto actual es, frase a frase, el que se revisó | no se medía; bastaba con que hubiera un informe con el nombre del libro | 158 de 282; las otras 124 no se pueden subir | 100 % de la cola |
| 2 | **Todo se lee** | `revisar_visual --registrados`: piezas con texto tapado, cortado o que no cabe | 140 de 203 (44 libros) | 0 de 291 (65 libros); guardia en el render | 0, siempre |
| 3 | **Se lee en el móvil** | la misma orden: piezas con algún texto por debajo de 30 px | 84 de 291 (mínimo, 22,5 px) | 0 de 291 (15.835 fotogramas); ningún rótulo puede encoger por debajo | 0, siempre |
| 4 | **Cada frase tiene su momento** | páginas que mezclan el final de una frase con el principio de otra, y cortes de página a media cláusula, en la cola | 577 de 10.498; 1.940 | 0 de 7.919; 359 (4,5 %) | 0; menos del 5 % |
| 5 | **La voz dice el guion entero** | `verificar --piezas --marcar`: escucha atada al vídeo y al guion exactos | valía si el archivo pesaba lo mismo | atada por huella; guardia en la subida | 100 % de lo que se publica |
| 6 | **Rápido** | *Drive*, pieza larga 02 (4 min 20 s), sistema original y actual medidos uno detrás de otro | 460 s | 131 s (3,5 veces más rápido) | cumplido (3 veces); que no baje de 3 |
| 7 | **Un lote, una orden** | órdenes a mano por lote de diez libros, y que se pueda cortar y retomar | una docena, según `docs/prompts` | 1: `python -m tools.video.lote`; con *Drive* entero, cortado y retomado | probada con un lote de diez libros |
| 8 | **El esquema acompaña a la voz** | en la cola: piezas del esquema que se iluminan alguna vez mientras se explica, y vídeos en los que no se ilumina ninguna | 281 de 560 (50 %); 40 de 192 vídeos sin luz | 447 de 564 (79 %); 0 de 192 | 75 %, sin ningún falso acierto en una muestra de 50 revisada a mano |
| 9 | **Se revisa de un vistazo** | `revision_lote`: página con fotogramas, avisos y motivos de retención | no existía | hecha y vista con los 4 vídeos de *Drive* | Alejandro la usa y le basta para decidir |
| 10 | **El horizontal aprovecha la pantalla** | `revisar_visual`: pantallas con el esquema al lado pegadas arriba (el hueco de abajo pasa al de arriba en un 30 % del alto) y saltos del esquema dentro de una escena | 267 de 732 (7 libros) | 0 de 6.563 (65 libros), y 0 saltos | 0 y 0, siempre |

Matices de las cifras:

- **2.** El «antes» son los 44 libros que dio tiempo a medir. En muchas piezas el fallo era un solo fotograma, el del
  crédito del libro. Las graves tenían el esquema encima del texto durante toda la explicación (*Drive* 02: el panel
  «Autonomía» tapaba el principio de las líneas).
- **2 y 3.** Se mide el fotograma con cada página de texto entera, no los intermedios. El render sí mide todos los estados.
- **4.** La lista de palabras que «piden otra detrás» es la misma que usa el reparto (`_ENLAZA`).
- **6.** Con la voz ya guardada en los dos. La velocidad de la máquina cambia mucho de un rato a otro (el mismo vídeo ha
  tardado de 81 a 142 s), así que solo vale comparar medidas seguidas; las cifras sueltas de ciclos anteriores no sirven.
- **6.** Pide unos 6 GB de disco libre mientras monta cada vídeo; si no los hay, trabaja como
  antes, más despacio y con el mismo resultado.
- **8.** Antes se medía por tramos de texto, con las listas de ámbitos incluidas (426 de 1.025). Se cambió porque muchos
  párrafos no hablan de ninguna pieza y no deben iluminar nada. Solo con esquemas de verdad, por tramos se pasa de 275 a
  372 de 744 (ciclo 10). Muestra del ciclo 9 revisada por Claude: 50 aciertos nuevos, ninguno claramente falso.

## Siguiente ciclo, por orden

1. **Goal 1.** Volver a revisar las 124 piezas retenidas (125 desde el ciclo 14): 116 son de los primeros libros, cuyo informe no guardó el
   texto revisado, y 9 tienen frases que cambiaron después. `revision_hechos --frases` las enumera.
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
