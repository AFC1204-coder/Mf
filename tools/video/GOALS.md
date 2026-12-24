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
| 4 | **El texto se sigue sin esfuerzo** | saltos de página que caen justo tras un artículo, preposición o similar, en la cola | 1.567 de 8.765 | 1 de 8.786 | 0; y menos del 25 % a media cláusula (hoy, 36 %) |
| 5 | **La voz dice el guion entero** | `verificar --piezas --marcar`: escucha atada al vídeo y al guion exactos | valía si el archivo pesaba lo mismo | atada por huella; guardia en la subida | 100 % de lo que se publica |
| 6 | **Rápido** | *Drive*, pieza larga 02 (4 min 20 s), en la misma máquina de 4 núcleos | 284 s | 105 s | menos de 95 s (un tercio) |
| 7 | **Un lote, una orden** | órdenes a mano por lote de diez libros, y que se pueda cortar y retomar | una docena, según `docs/prompts` | 1: `python -m tools.video.lote`; con *Drive* entero, cortado y retomado | probada con un lote de diez libros |
| 8 | **El esquema acompaña a la voz** | en la cola: piezas del esquema que se iluminan alguna vez mientras se explica, y vídeos en los que no se ilumina ninguna | 281 de 560 (50 %); 40 de 192 vídeos sin luz | 370 de 560 (66 %); 20 de 192 | 75 %, sin ningún falso acierto en una muestra de 50 revisada a mano |
| 9 | **Se revisa de un vistazo** | `revision_lote`: página con fotogramas, avisos y motivos de retención | no existía | hecha y vista con los 4 vídeos de *Drive* | Alejandro la usa y le basta para decidir |
| 10 | **El horizontal aprovecha la pantalla** | `revisar_visual`: pantallas con el esquema al lado pegadas arriba (el hueco de abajo pasa al de arriba en un 30 % del alto) y saltos del esquema dentro de una escena | 267 de 732 (7 libros) | 0 de 6.563 (65 libros), y 0 saltos | 0 y 0, siempre |

Matices de las cifras:

- **2.** El «antes» son los 44 libros que dio tiempo a medir. En muchas piezas el fallo era un solo fotograma, el del
  crédito del libro. Las graves tenían el esquema encima del texto durante toda la explicación (*Drive* 02: el panel
  «Autonomía» tapaba el principio de las líneas).
- **2 y 3.** Se mide el fotograma con cada página de texto entera, no los intermedios. El render sí mide todos los estados.
- **4.** La lista de palabras que «piden otra detrás» es la misma que usa el reparto (`_ENLAZA`).
- **8.** Antes se medía por tramos de texto, con las listas de ámbitos incluidas (426 de 1.025). Se cambió porque muchos
  párrafos no hablan de ninguna pieza y no deben iluminar nada. Solo con esquemas de verdad, por tramos se pasa de 275 a
  348 de 744. Muestra revisada por Claude: 50 aciertos nuevos, ninguno claramente falso.
- **6.** De los 284 s iniciales, unos 14 eran de pedir la voz, que en la segunda medida ya estaba guardada.

## Siguiente ciclo, por orden

1. **Goal 1.** Volver a revisar las 124 piezas retenidas: 116 son de los primeros libros, cuyo informe no guardó el
   texto revisado, y 8 tienen frases que cambiaron después. `revision_hechos --frases` las enumera.
2. **Goal 8.** Mirar los 20 vídeos en los que no se ilumina nada: si el esquema no tiene que ver con lo que se explica, el
   problema es el esquema, y cambiarlo necesita el visto bueno del dueño.
3. **Goal 6.** Lo que queda es ffmpeg (50 s) y dibujar transiciones (35 s).
4. **Goal 7.** Probar un lote de diez libros, cortándolo a mitad.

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
