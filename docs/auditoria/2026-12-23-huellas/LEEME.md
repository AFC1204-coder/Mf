# Qué se hizo con los informes de hechos que no llevaban huella

Hasta diciembre de 2026 un informe valía por el nombre del libro. Desde ahora vale para un texto exacto
(`tools/video/revision.py`). Quedaban 66 informes sin huella, y había dos salidas malas: darlos por buenos sin mirar, o tirar
revisiones que siguen siendo ciertas. Se hizo esto:

1. **Si quedó archivado el guion que leyó el revisor** (40 informes), se compara con él, frase a frase.
2. **Si no quedó** (24 informes del 4 y el 5 de diciembre), se reconstruyó: el generador tal como estaba en el commit de aquel
   día, sobre las lecciones que **se puede demostrar** que no han cambiado. La prueba es el número de transacción de cada
   fila en la base de datos (`xmin`), que solo cambia si se escribe en ella. Las lecciones y preguntas escritas después del
   informe están en `modificadas.json` y sus frases se quitaron de la reconstrucción: cuentan como no revisadas.
3. **Los cambios que aprobó el dueño después del informe** (`correcciones-aplicadas.json` de cada lote) cuentan como
   revisados, pero solo las frases que el cambio toca.
4. **Todo lo demás está sin revisar** hasta que lo lea alguien: el pie de los esquemas, por ejemplo, que sale en pantalla y
   nunca se le dio al revisor.

La lista de los admitidos es cerrada, con el SHA-256 de cada archivo: `../huellas-antiguas.json`. Quedan fuera
*El Pensamiento Económico Antes de Adam Smith* y *Verbal Judo*, que el dueño sacó de la cola.

Resultado sobre las 282 piezas elegidas de la cola, el 23 de diciembre de 2026: **111 al día, 162 con algún cambio (la mayoría,
de una a cinco frases) y 9 con una duda del informe sin decidir**. Se puede repetir con `python -m tools.video.revision`.

- `modificadas.json`: lo escrito en la base de datos después de los informes.
- `reconstruir.py`: rehace el guion de aquel día. `sellar.py`: escribe la lista cerrada.
- `*.guion.json`: los guiones reconstruidos.

Límite: que una fila no haya cambiado demuestra que el texto es el mismo, no que el informe acertara.
