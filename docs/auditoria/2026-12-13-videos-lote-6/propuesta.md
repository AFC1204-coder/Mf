# Propuesta de correcciones mínimas — lote 6 (2026-12-13)

Propuesta, no aplicada. Cada «antes» aparece exactamente una vez en el valor actual del campo (verificado por script contra la base en vivo y contra `datos/diagramas.json` / `datos/mapas.json`). Varios cambios sobre un mismo campo se aplican en el orden listado y se comprobó que cada «antes» sigue siendo único tras aplicar los anteriores. En esquemas, mapas y `autores_relacionados`, «antes» es el fragmento literal del JSON. Criterios: los de `../2026-12-11-videos-lote-4/LEEME.md`. `cita_memorable` es una idea de la app: no se le añaden atribuciones ni comillas.

Solo cinco de los diez informes del lote tienen hallazgos; Digital Minimalism, Getting to Yes, So Good They Can't Ignore You, Stumbling on Happiness y The Lean Startup salen limpios.

| Libro | ERROR | DUDA | Cambios | Anotar | Decisión del dueño |
|---|---|---|---|---|---|
| Drive | 1 | 1 | 3 | 0 | 0 |
| Fooled by Randomness | 0 | 3 | 9 | 0 | 1 |
| Extreme Ownership | 2 | 1 | 4 | 0 | 0 |
| Made to Stick | 1 | 4 | 6 | 1 | 0 |
| Superforecasting | 4 | 7 | 16 | 0 | 0 |
| **Total** | 8 | 16 | 38 | 1 | 1 |

## Drive

2 hallazgos · 3 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-05)

Frase del informe: «El experimento clásico es el de Mark Lepper con niños que dibujaban espontáneamente con crayones — actividad que realizaban con alta motivación intrínseca.»

- **lecciones.cuerpo** — lección «El Efecto Sawyer: Cuando las Recompensas Destruyen la Pasión» (`03df1489`)
  - Antes: El experimento clásico es el de Mark Lepper con niños que dibujaban espontáneamente con crayones
  - Después: El experimento clásico es el de Lepper, Greene y Nisbett con niños que dibujaban espontáneamente con rotuladores
  - Motivo: El estudio es de Lepper, Greene y Nisbett (1973), no solo de Lepper, y los niños dibujaban con rotuladores, no con crayones.
  - Nota: El resto del párrafo (premio prometido, inesperado y sin premio; menos interés semanas después) coincide con el informe. La lección 8683bfca («el overjustification effect de Lepper») y la pregunta a0d51f42 («según Lepper») nombran el concepto, que sí se asocia a Lepper; no se tocan. «Crayones» no aparece en ningún otro libro.

### Hallazgo 1 — DUDA (fondo-05)

Frase del informe: «El efecto Sawyer es el mecanismo dopaminérgico de la destrucción de la motivación intrínseca — la actividad se convierte en comportamiento de búsqueda de recompensa, con el mismo patrón de dependencia y pérdida de disfrute intrínseco que Lembke documenta en las adicciones.»

- **lecciones.conexion_cruzada** — lección «El Efecto Sawyer: Cuando las Recompensas Destruyen la Pasión» (`03df1489`)
  - Antes: El efecto Sawyer como destrucción de la motivación intrínseca mediante recompensas externas conecta con el balance placer-dolor de Lembke (Dopamine Nation): cuando se introduce una recompensa externa en una actividad, el sistema dopaminérgico recalibra hacia la anticipación de la recompensa externa, desplazando la dopamina que antes se liberaba por el proceso intrínseco de la actividad. El efecto Sawyer es el mecanismo dopaminérgico de la destrucción de la motivación intrínseca — la actividad se convierte en comportamiento de búsqueda de recompensa, con el mismo patrón de dependencia y pérdida de disfrute intrínseco que Lembke documenta en las adicciones.
  - Después: (se retira)
  - Motivo: Se presentaba como hecho una especulación propia: ni Pink ni Lembke dicen que el efecto de socavamiento sea un mecanismo dopaminérgico con el patrón de dependencia de las adicciones. La literatura lo explica con la teoría de la evaluación cognitiva (Deci y Ryan) y la neuroimagen (Murayama et al., 2010) no muestra nada parecido a una adicción. Conexión que no se sostiene: se retira entera.
  - Nota: La conexion_cruzada de la lección queda vacía. Su autores_relacionados es null, así que no hay autor que quitar.
- **lecciones.conexion_cruzada** — lección «El Problema con las Recompensas: Por Qué el Dinero No Motiva lo que Creemos» (`746a1fd7`)
  - Antes:  Lembke (Dopamine Nation) añade que este mismo mecanismo — la dopamina como motor de búsqueda más que de disfrute — explica por qué los incentivos externos pueden destruir la motivación intrínseca que existía antes de su introducción: el sistema dopaminérgico reencuadra la actividad de fin en sí mismo a medio para obtener la recompensa.
  - Después: (se retira)
  - Motivo: Repite la misma atribución a Lembke de un mecanismo dopaminérgico para la pérdida de la motivación intrínseca, que ni Lembke ni Pink sostienen. Se retira esa frase.
  - Nota: Queda la frase sobre Sapolsky («tiene el sustrato neurológico que Sapolsky documenta…»), que el informe no revisó; también es una lectura neurológica fuerte y el dueño puede querer mirarla. autores_relacionados es null. Lembke sigue en la conexion_cruzada de e73c7d52 con otra afirmación (la estimulación sin esfuerzo y el flow), que el informe no menciona.

## Fooled by Randomness

3 hallazgos · 9 cambios · 0 anotar · 1 decisión del dueño

### Hallazgo 0 — DUDA (fondo-02)

Frase del informe: «El pavo que ha sido alimentado cada día durante 1000 días desarrolla la expectativa inductiva de que mañana también será alimentado — y es correcto 999 veces.»

- **lecciones.cuerpo** — lección «El Problema de la Inducción y los Cisnes Negros Embrionarios» (`4f493cbb`)
  - Antes: El pavo que ha sido alimentado cada día durante 1000 días desarrolla la expectativa inductiva de que mañana también será alimentado — y es correcto 999 veces.
  - Después: Taleb lo ilustrará en su libro posterior, El Cisne Negro, con un pavo: alimentado cada día durante 1000 días, desarrolla la expectativa inductiva de que mañana también será alimentado — y acierta cada uno de esos días.
  - Motivo: La parábola del pavo de los 1000 días y Acción de Gracias es de The Black Swan (2007, cap. 4), no de Fooled by Randomness (2001). Además «es correcto 999 veces» no cuadra con 1000 días de comida. Se aclara de qué libro es el pavo y se quita la cuenta.
  - Nota: La cita_memorable («El pavo que fue alimentado cada día durante mil días…») es una idea de la app: no atribuye el pavo a nadie y la cuenta (mil días, falla el mil uno) es coherente, así que no se toca. La aplicacion_practica habla del «día de Acción de Gracias» como metáfora, sin atribuirla, y tampoco se toca. El pavo también aparece en otros cuatro libros de la biblioteca (lecciones b946eed9, 75db56e8, 6177ce83, e7e01051); no se revisan aquí.
- **lecciones.cuerpo** — lección «El Problema de la Inducción y los Cisnes Negros Embrionarios» (`4f493cbb`)
  - Antes: La distinción crucial que Taleb introduce entre el pavo y el estadístico
  - Después: La distinción crucial entre el pavo y el estadístico
  - Motivo: Con el pavo fuera de este libro, la distinción pavo/estadístico no se puede presentar como algo que Taleb «introduce» aquí.
- **preguntas.texto** — pregunta: ¿Cómo ilustra Taleb el problema de la inducción con la metáfora del pavo? (`23339f32`, lección `4f493cbb`)
  - Antes: ¿Cómo ilustra Taleb el problema de la inducción con la metáfora del pavo?
  - Después: ¿Cómo ilustra la metáfora del pavo el problema de la inducción?
  - Motivo: Ya no atribuye a Taleb, en este libro, la metáfora del pavo (es de The Black Swan).
  - Nota: La opción correcta (índice 0) y la explicación no cambian y siguen siendo la única respuesta coherente. Aun así, es una pregunta del quiz de Fooled by Randomness sobre una parábola de otro libro: el dueño puede preferir desactivarla.
- **preguntas.texto** — pregunta: ¿Qué distingue al pavo del estadístico bien calibrado en la formulación de … (`3abc359b`, lección `4f493cbb`)
  - Antes: ¿Qué distingue al pavo del estadístico bien calibrado en la formulación de Taleb?
  - Después: ¿Qué distingue al pavo del estadístico bien calibrado?
  - Motivo: Ya no atribuye a Taleb, en este libro, la formulación del pavo.
  - Nota: La opción correcta (índice 0) no cambia y sigue siendo la única coherente.

### Hallazgo 1 — DUDA (fondo-05)

Frase del informe: «El mecanismo cognitivo que Taleb identifica es la activación del sistema narrativo del hemisferio izquierdo que Gazzaniga documentó en los estudios de cerebro dividido: el intérprete construye una historia causal coherente con los datos disponibles, ignorando la información que no encaja.»

- **lecciones.cuerpo** — lección «La Falacia Narrativa: Cómo el Cerebro Convierte el Azar en Historia» (`46366fe8`)
  - Antes: El mecanismo cognitivo que Taleb identifica es la activación del sistema narrativo del hemisferio izquierdo que Gazzaniga documentó
  - Después: En su libro siguiente, El Cisne Negro, Taleb liga este mecanismo al sistema narrativo del hemisferio izquierdo que Gazzaniga documentó
  - Motivo: El término «falacia narrativa» y la discusión de los cerebros divididos de Gazzaniga están en The Black Swan (cap. 6), no en Fooled by Randomness. Se indica en qué libro hace Taleb esa conexión.
  - Nota: La conexion_cruzada de la lección liga el intérprete a Wright y Gazzaniga, no a Taleb, y no se toca. La pregunta 693ff631 («el mecanismo (Gazzaniga/Wright)») tampoco lo atribuye a Taleb.
- **preguntas.texto** — pregunta: ¿Qué mecanismo neurológico identifica Taleb como productor de la falacia … (`ccad2aa8`, lección `46366fe8`)
  - Antes: ¿Qué mecanismo neurológico identifica Taleb como productor de la falacia narrativa?
  - Después: ¿Con qué mecanismo neurológico se asocia la falacia narrativa?
  - Motivo: El término «falacia narrativa» y la discusión de los cerebros divididos de Gazzaniga están en The Black Swan (cap. 6), no en Fooled by Randomness. Se indica en qué libro hace Taleb esa conexión.
  - Nota: La correcta (índice 3, el intérprete del hemisferio izquierdo de Gazzaniga) no cambia y sigue siendo la única coherente.
- **preguntas.explicacion** — pregunta: ¿Qué mecanismo neurológico identifica Taleb como productor de la falacia … (`ccad2aa8`, lección `46366fe8`)
  - Antes: Taleb identifica el intérprete del hemisferio izquierdo
  - Después: Se trata del intérprete del hemisferio izquierdo
  - Motivo: El término «falacia narrativa» y la discusión de los cerebros divididos de Gazzaniga están en The Black Swan (cap. 6), no en Fooled by Randomness. Se indica en qué libro hace Taleb esa conexión.
- **decisión del dueño** — lección «La Falacia Narrativa: Cómo el Cerebro Convierte el Azar en Historia» (`46366fe8`) — Según el informe, el término «falacia narrativa» lo acuña Taleb en The Black Swan. Toda la lección está montada sobre él: título, primera frase del cuerpo («El capítulo … es el que Taleb dedica a la falacia narrativa»), el esquema («La falacia narrativa») y el nodo del mapa del libro («La falacia narrativa»).
  - Nota: Sin cambio propuesto: no se arregla con un cambio mínimo sin el libro delante. Fooled by Randomness sí trata el sesgo retrospectivo y la tendencia a explicar el azar. Opciones: dejarla con una aclaración en el cuerpo, renombrarla (p. ej. a sesgo retrospectivo) o sacarla del vídeo del libro.

### Hallazgo 2 — DUDA (fondo-05)

Frase del informe: «Taleb distingue entre dos tipos de explicación del éxito: la explicación determinista narrativa ("Amazon tuvo éxito porque Bezos tuvo la visión de que el comercio electrónico cambiaría el retail") y la explicación probabilística calibrada ("Amazon fue una de las muchas empresas que intentaron el comercio electrónico en los años 90; el timing y factores de suerte significativos produjeron un resultado en el que Amazon fue el superviviente principal").»

- **lecciones.cuerpo** — lección «La Falacia Narrativa: Cómo el Cerebro Convierte el Azar en Historia» (`46366fe8`)
  - Antes: Taleb distingue entre dos tipos de explicación del éxito: la explicación determinista narrativa (
  - Después: Taleb distingue entre dos tipos de explicación del éxito. Con un ejemplo nuestro: la explicación determinista narrativa (
  - Motivo: No se ha encontrado el ejemplo de Amazon y Bezos en Fooled by Randomness; es una ilustración de la app y no debe ir entre comillas como si fuera de Taleb. La distinción entre los dos tipos de explicación se mantiene.
- **preguntas.explicacion** — pregunta: ¿Qué distingue la explicación determinista narrativa de la explicación … (`1bd8d9c6`, lección `46366fe8`)
  - Antes: Taleb contrasta la narrativa determinista (Amazon
  - Después: Taleb contrasta la narrativa determinista (en nuestro ejemplo, Amazon
  - Motivo: No se ha encontrado el ejemplo de Amazon y Bezos en Fooled by Randomness; es una ilustración de la app y no debe ir entre comillas como si fuera de Taleb. La distinción entre los dos tipos de explicación se mantiene.
  - Nota: La correcta (índice 0) no menciona Amazon y no cambia.

## Extreme Ownership

3 hallazgos · 4 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-01)

Frase del informe: «Willink lo descubre durante la Batalla de Ramadi cuando fuego amigo de sus propios SEALs casi mata a un soldado iraquí aliado.»

- **lecciones.cuerpo** — lección «Extreme Ownership: El Líder Es Responsable de Todo» (`47a6ccae`)
  - Antes: fuego amigo de sus propios SEALs casi mata a un soldado iraquí aliado
  - Después: fuego amigo de sus propios SEALs mata a un soldado iraquí aliado
  - Motivo: En el incidente de fuego amigo de Ramadi (2006) murió un soldado iraquí aliado; no «casi» murió. Según el libro, además hubo otros iraquíes heridos y un SEAL herido.
  - Nota: La pregunta 7ab55ddb habla del «incidente de fuego amigo en Ramadi» sin dar bajas y no se toca.

### Hallazgo 1 — ERROR (fondo-01)

Frase del informe: «Ramadi. Fuego amigo casi mata a un soldado iraquí aliado.»

- **diagramas.datos** — esquema de la lección «Extreme Ownership: El Líder Es Responsable de Todo» (`47a6ccae`)
  - Antes: "Fuego amigo casi mata a un soldado iraquí aliado"
  - Después: "Fuego amigo mata a un soldado iraquí aliado"
  - Motivo: En el incidente de fuego amigo de Ramadi (2006) murió un soldado iraquí aliado; no «casi» murió. Según el libro, además hubo otros iraquíes heridos y un SEAL herido.

### Hallazgo 2 — DUDA (fondo-06)

Frase del informe: «Willink describe situaciones donde su unidad enfrentaba fuego enemigo desde múltiples direcciones, un hombre herido que necesitaba evacuación, comunicaciones degradadas con el puesto de mando y la necesidad de coordinar apoyo aéreo.»

- **lecciones.cuerpo** — lección «Priorizar y Ejecutar: El Algoritmo del Caos» (`20b89873`)
  - Antes: Willink describe situaciones donde su unidad enfrentaba fuego enemigo desde múltiples direcciones, un hombre herido que necesitaba evacuación, comunicaciones degradadas con el puesto de mando y la necesidad de coordinar apoyo aéreo.
  - Después: En el libro, Babin narra una situación así en Ramadi, con varios problemas graves a la vez.
  - Motivo: El relato de combate del capítulo «Prioritize and Execute» lo narra Leif Babin, no Willink, y lo sitúa en un edificio de Ramadi. En los resúmenes no constan el apoyo aéreo ni las comunicaciones degradadas: la escena parece recompuesta. Se corrige quién narra y se retiran los detalles que no constan.
  - Nota: «El protocolo que Willink desarrolló» se deja: el informe no lo discute y el principio es de los dos autores. Las preguntas b086763b y 2086529d no repiten la escena.
- **diagramas.datos** — esquema de la lección «Priorizar y Ejecutar: El Algoritmo del Caos» (`20b89873`)
  - Antes: "Fuego desde varias direcciones, un herido, comunicaciones degradadas"
  - Después: "Varios problemas graves a la vez"
  - Motivo: El relato de combate del capítulo «Prioritize and Execute» lo narra Leif Babin, no Willink, y lo sitúa en un edificio de Ramadi. En los resúmenes no constan el apoyo aéreo ni las comunicaciones degradadas: la escena parece recompuesta. Se corrige quién narra y se retiran los detalles que no constan.

## Made to Stick

5 hallazgos · 6 cambios · 1 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-03-concrete-y-credible-por-que-el-cerebro-recue)

Frase del informe: «Los Heath distinguen entre credibilidad externa (autoridad, estadísticas, endorsements) y credibilidad interna (detalles concretos que demuestran conocimiento de primera mano).»

- **lecciones.cuerpo** — lección «Concrete y Credible: Por Qué el Cerebro Recuerda Imágenes, No Abstracciones» (`43700332`)
  - Antes: credibilidad externa (autoridad, estadísticas, endorsements) y credibilidad interna (detalles concretos que demuestran conocimiento de primera mano)
  - Después: credibilidad externa (autoridad, endorsements) y credibilidad interna (detalles concretos que demuestran conocimiento de primera mano, estadísticas a escala humana)
  - Motivo: En el libro, las estadísticas (llevadas a escala humana) son una fuente de credibilidad interna, no externa.
  - Nota: La autocorreccion («credibilidad externa — autoridad, prueba social, endorsements») no incluye estadísticas y no se toca.
- **lecciones.cuerpo** — lección «Concrete y Credible: Por Qué el Cerebro Recuerda Imágenes, No Abstracciones» (`43700332`) — *anotar, sin cambio*
  - Motivo: Sin cambio. El cierre del párrafo («de forma más persuasiva que cualquier estadística») y el esquema de la lección («Abstracciones … Estadísticas incluidas») contraponen los detalles a las estadísticas. Hablan de memoria y concreción, no de qué tipo de credibilidad son, así que no contradicen la corrección de forma directa.
  - Nota: Si el dueño quiere total coherencia con el libro, que pide llevar las estadísticas a escala humana, podría suavizar «cualquier estadística» (p. ej. «una estadística abstracta»).

### Hallazgo 1 — DUDA (fondo-02-simple-y-unexpected-la-brecha-de-curiosidad)

Frase del informe: «El ejemplo más desarrollado es el de los mejores profesores: los estudios de los Heath muestran que los profesores más efectivos no son los que explican mejor — son los que crean más hábilmente la sensación de que algo importante está a punto de revelarse.»

- **lecciones.cuerpo** — lección «Simple y Unexpected: La Brecha de Curiosidad como Motor de Atención» (`2097deb8`)
  - Antes: El ejemplo más desarrollado es el de los mejores profesores: los estudios de los Heath muestran que los profesores más efectivos no son los que explican mejor — son los que crean más hábilmente la sensación de que algo importante está a punto de revelarse. 
  - Después: (se retira)
  - Motivo: No se localizan «estudios de los Heath» sobre profesores eficaces. El ejemplo desarrollado del capítulo Unexpected es otro (los anillos de Saturno, relatado por Cialdini, junto con la brecha de Loewenstein). Se retira la frase.
  - Nota: El párrafo queda en «La brecha de curiosidad mantiene la atención que el contenido solo no puede sostener.»

### Hallazgo 2 — DUDA (fondo-03-concrete-y-credible-por-que-el-cerebro-recue)

Frase del informe: «El ejemplo paradigmático de los Heath es la diferencia entre "Tenemos que mejorar la precisión de la cadena de suministro" y "Vamos a lograr que las zapatillas correctas estén en la tienda correcta en el momento en que el cliente llega a buscarlas."»

- **lecciones.cuerpo** — lección «Concrete y Credible: Por Qué el Cerebro Recuerda Imágenes, No Abstracciones» (`43700332`)
  - Antes: El ejemplo paradigmático de los Heath es la diferencia
  - Después: Un ejemplo nuestro: la diferencia
  - Motivo: El ejemplo de la cadena de suministro y las zapatillas no aparece en el libro ni en los resúmenes (los ejemplos del capítulo Concrete son otros: el hombre en la Luna, el Boeing 727, Esopo). Se mantiene como ilustración de la app, sin atribuirlo a los Heath.
  - Nota: Los ejemplos del párrafo anterior («responder al teléfono antes del tercer tono», «devolver … durante 90 días») tampoco se atribuyen a los Heath y no se tocan.

### Hallazgo 3 — DUDA (fondo-04-emotional-apelar-al-individuo-no-a-las-masas)

Frase del informe: «La investigación del neurocientífico Antonio Damasio que los Heath citan — pacientes con daño en la corteza prefrontal ventromedial que pierden la capacidad de sentir emociones y simultáneamente pierden la capacidad de tomar decisiones — establece que la emoción no es el opuesto de la razón sino una condición necesaria para la acción.»

- **lecciones.cuerpo** — lección «Emotional: Apelar al Individuo, No a las Masas» (`78682247`)
  - Antes: La investigación del neurocientífico Antonio Damasio que los Heath citan —
  - Después: Lectura nuestra: la investigación del neurocientífico Antonio Damasio —
  - Motivo: No se ha podido confirmar que Made to Stick cite a Damasio. El capítulo Emotional se apoya en el estudio de Rokia, la cita de la Madre Teresa, la campaña Truth y el interés propio. La conexión con Damasio pasa a ser lectura de la app.
- **diagramas.pie** — esquema de la lección «Emotional: Apelar al Individuo, No a las Masas» (`78682247`)
  - Antes: "Los Heath citan a Damasio."
  - Después: "Los Heath: apelar al individuo, no a las masas."
  - Motivo: No se ha podido confirmar que Made to Stick cite a Damasio. El capítulo Emotional se apoya en el estudio de Rokia, la cita de la Madre Teresa, la campaña Truth y el interés propio. La conexión con Damasio pasa a ser lectura de la app.
  - Nota: El nuevo pie repite el título de la lección y un nodo del propio esquema.

### Hallazgo 4 — DUDA (fondo-04-emotional-apelar-al-individuo-no-a-las-masas)

Frase del informe: «"Un millón de muertos es una estadística; una muerte es una tragedia" (atribuida a Stalin, usada por los Heath para ilustrar la psicología, no la moral).»

- **lecciones.cuerpo** — lección «Emotional: Apelar al Individuo, No a las Masas» (`78682247`)
  - Antes:  Los grandes comunicadores humanitarios lo saben empíricamente: "Un millón de muertos es una estadística; una muerte es una tragedia" (atribuida a Stalin, usada por los Heath para ilustrar la psicología, no la moral).
  - Después: (se retira)
  - Motivo: No consta que los Heath usen esta frase (la que usan es la de la Madre Teresa) y su atribución a Stalin es apócrifa (Quote Investigator: la primera vinculación conocida es una columna de 1947). Se retira la frase.
  - Nota: El párrafo termina en «…necesario para la acción.» El imagen_caption («Si salvas a una persona eres heroe; si salvas millones eres estadistica») no cita a nadie y no se toca. Fuera de este lote: la lección 3374dc05 de Compórtate atribuye la frase a Stalin sin matiz («Stalin lo entendió con precisión cuando dijo…»).

## Superforecasting

11 hallazgos · 16 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-08-el-torneo-iarpa-como-se-descubrieron-los-sup)

Frase del informe: «El torneo nació de un fracaso institucional masivo: las agencias de inteligencia habían fallado en predecir eventos como la Primavera Árabe de 2011, la crisis financiera de 2008, y la ausencia de armas de destrucción masiva en Iraq.»

- **lecciones.cuerpo** — lección «El torneo IARPA — cómo se descubrieron los Superforecasters» (`56e7cb61`)
  - Antes: habían fallado en predecir eventos como la Primavera Árabe de 2011, la crisis financiera de 2008, y la ausencia de armas de destrucción masiva en Iraq
  - Después: habían fallado en predecir la ausencia de armas de destrucción masiva en Iraq
  - Motivo: Anacronismo: el programa ACE de IARPA se convocó en junio de 2010, antes de la Primavera Árabe. En el libro el detonante es el error de inteligencia sobre las armas de destrucción masiva de Iraq; la crisis de 2008 tampoco figura como motivo. Se deja solo lo que da el libro.
- **diagramas.datos** — esquema de la lección «El torneo IARPA — cómo se descubrieron los Superforecasters» (`56e7cb61`)
  - Antes: "Primavera Árabe, crisis de 2008, Iraq"
  - Después: "Las armas de destrucción masiva de Iraq"
  - Motivo: Anacronismo: el programa ACE de IARPA se convocó en junio de 2010, antes de la Primavera Árabe. En el libro el detonante es el error sobre las armas de Iraq.

### Hallazgo 1 — ERROR (fondo-01-la-prediccion-es-una-habilidad-entrenable-no)

Frase del informe: «superó consistentemente a analistas profesionales de la CIA con acceso a información clasificada en la predicción de eventos geopolíticos en horizontes de 1-3 años.»

- **lecciones.cuerpo** — lección «La predicción es una habilidad entrenable, no un talento innato» (`55d8dc77`)
  - Antes: superó consistentemente a analistas profesionales de la CIA con acceso a información clasificada en la predicción de eventos geopolíticos en horizontes de 1-3 años.
  - Después: superó consistentemente a analistas profesionales de inteligencia con acceso a información clasificada en la predicción de eventos geopolíticos a menos de un año vista.
  - Motivo: Las preguntas del torneo tenían horizontes de más de un mes y menos de un año, no de 1 a 3 años. La comparación fue con analistas de la comunidad de inteligencia en general, no específicamente de la CIA.
  - Nota: La comparación con los analistas procede de una filtración de prensa (Ignatius, 2013); ver el hallazgo 5.
- **diagramas.datos** — esquema de la lección «La predicción es una habilidad entrenable, no un talento innato» (`55d8dc77`)
  - Antes: "Analistas de la CIA"
  - Después: "Analistas de inteligencia"
  - Motivo: Las preguntas del torneo tenían horizontes de más de un mes y menos de un año, no de 1 a 3 años. La comparación fue con analistas de la comunidad de inteligencia en general, no específicamente de la CIA.

### Hallazgo 2 — ERROR (fondo-06-el-inside-view-y-el-outside-view-la-trampa-d)

Frase del informe: «El propio Tetlock reconoce que su metodología funciona mejor en horizontes de 1-3 años y en dominios con histórico suficiente.»

- **lecciones.autocorreccion** — lección «El inside view y el outside view — la trampa de la narrativa propia» (`03ab5d36`)
  - Antes: en horizontes de 1-3 años
  - Después: en horizontes cortos
  - Motivo: Tetlock no fija un horizonte de 1 a 3 años. El torneo evaluó horizontes de menos de un año y, según el libro, la precisión cae hacia el azar a partir de unos cinco años vista. Se quita la cifra.

### Hallazgo 3 — ERROR (fondo-08-el-torneo-iarpa-como-se-descubrieron-los-sup)

Frase del informe: «El horizonte de 1-3 años del torneo no prueba nada sobre la predecibilidad de eventos a largo plazo.»

- **lecciones.autocorreccion** — lección «El torneo IARPA — cómo se descubrieron los Superforecasters» (`56e7cb61`)
  - Antes: El horizonte de 1-3 años del torneo
  - Después: El horizonte de menos de un año del torneo
  - Motivo: Las preguntas del torneo se resolvían a más de un mes y menos de un año vista.
  - Nota: La aplicacion_practica («horizonte de 1-3 meses») es un consejo de la app para el lector, no un dato del torneo, y no se toca.

### Hallazgo 4 — DUDA (fondo-01-la-prediccion-es-una-habilidad-entrenable-no)

Frase del informe: «aunque los superpronosticadores tenían un CI promedio de 120, por encima de la media pero no excepcional»

- **lecciones.cuerpo** — lección «La predicción es una habilidad entrenable, no un talento innato» (`55d8dc77`)
  - Antes: (aunque los superpronosticadores tenían un CI promedio de 120, por encima de la media pero no excepcional)
  - Después: (aunque los superpronosticadores puntuaban por encima de la media en tests de inteligencia, sin ser excepcionales)
  - Motivo: El libro no da un CI promedio de 120: dice que los superpronosticadores puntuaban por encima de aproximadamente el 80 % de la población en tests de inteligencia y conocimiento. Se retira la cifra en vez de sustituirla.
  - Nota: La explicación de la pregunta eaaaaa3e («no se distinguían por CI excepcional») no da cifra y es coherente.

### Hallazgo 5 — DUDA (fondo-08-el-torneo-iarpa-como-se-descubrieron-los-sup)

Frase del informe: «el equipo de Tetlock, compuesto por voluntarios reclutados por internet sin acceso a ninguna información clasificada, superó a los analistas profesionales en un 30% en precisión calibrada medida por Brier scores.»

- **lecciones.cuerpo** — lección «El torneo IARPA — cómo se descubrieron los Superforecasters» (`56e7cb61`)
  - Antes: superó a los analistas profesionales en un 30% en precisión calibrada
  - Después: superó a los analistas profesionales en precisión calibrada
  - Motivo: El 30 % viene de una columna de David Ignatius (2013) que cita a un participante, y se refiere a los superpronosticadores (no a todo el equipo) frente a la media de los analistas. El margen oficial sigue clasificado. Se retira la cifra.
  - Nota: No hay otras apariciones del 30 % referidas al torneo (el «30% de probabilidad de lluvia» de 24a812d5 es otro ejemplo).

### Hallazgo 6 — DUDA (fondo-08-el-torneo-iarpa-como-se-descubrieron-los-sup)

Frase del informe: «Estudios de Sherman Kent en los años 60 mostraron que analistas distintos asignan rangos de probabilidad completamente diferentes a los mismos términos. Probable puede significar desde 55% hasta 90% dependiendo del analista.»

- **lecciones.detalles** — lección «El torneo IARPA — cómo se descubrieron los Superforecasters» (`56e7cb61`)
  - Antes: Estudios de Sherman Kent en los años 60 mostraron que analistas distintos asignan rangos de probabilidad completamente diferentes a los mismos términos. Probable puede significar desde 55% hasta 90% dependiendo del analista.
  - Después: Sherman Kent comprobó que analistas distintos asignan rangos de probabilidad completamente diferentes a los mismos términos.
  - Motivo: La constatación de Kent es de 1951 (la «serious possibility», que sus analistas leían entre el 20 % y el 80 %) y la tabla es del ensayo de 1964. El rango del 55 al 90 % para «probable» no aparece en Kent. Se retiran la fecha y el rango.
  - Nota: El cuerpo («Sherman Kent intentó resolver esto en los años 60 proponiendo rangos numéricos…, pero la CIA nunca adoptó su propuesta») se refiere al ensayo de 1964 y no se toca.
- **preguntas.explicacion** — pregunta: Un forecaster dice que la probabilidad de que el partido gobernante gane … (`78324204`, suelta)
  - Antes: el término probable puede significar desde 55% hasta 90% dependiendo del analista que lo usa
  - Después: un mismo término verbal puede significar probabilidades muy distintas dependiendo del analista que lo usa
  - Motivo: La constatación de Kent es de 1951 (la «serious possibility», que sus analistas leían entre el 20 % y el 80 %) y la tabla es del ensayo de 1964. El rango del 55 al 90 % para «probable» no aparece en Kent. Se retiran la fecha y el rango.
  - Nota: Pregunta suelta. La correcta (índice 1: «analistas distintos asignan rangos de probabilidad completamente diferentes al mismo término») no cambia y sigue siendo la única coherente.

### Hallazgo 7 — DUDA (fondo-06-el-inside-view-y-el-outside-view-la-trampa-d)

Frase del informe: «Si preguntas cuántas startups de software sobreviven 5 años, la tasa base es aproximadamente 10-15%.»

- **lecciones.detalles** — lección «El inside view y el outside view — la trampa de la narrativa propia» (`03ab5d36`)
  - Antes: Si preguntas cuántas startups de software sobreviven 5 años, la tasa base es aproximadamente 10-15%.
  - Después: Si preguntas si tu startup de software sobrevivirá 5 años, la tasa base es la proporción de startups similares que lo lograron.
  - Motivo: La cifra no tiene fuente. Según la BLS, en torno a la mitad de los negocios nuevos sobrevive cinco años, y el «90 % fracasa» de las startups financiadas usa otra definición. Justo donde se explica qué es una tasa base, enseñaría una tasa base dudosa. Se retira la cifra en vez de sustituirla.
  - Nota: El cuerpo de la lección («ignora que el 90% de los proyectos similares también tenían planes detallados y también se retrasaron») trae otra cifra sin fuente que el informe no señala; queda a criterio del dueño.

### Hallazgo 8 — DUDA (fondo-06-el-inside-view-y-el-outside-view-la-trampa-d)

Frase del informe: «Pero la evidencia empírica del torneo IARPA es contundente: invertir el orden — empezar por el outside view y ajustar con el inside view — mejora la calibración de las predicciones de manera sistemática y sustancial.»

- **lecciones.cuerpo** — lección «El inside view y el outside view — la trampa de la narrativa propia» (`03ab5d36`)
  - Antes: Pero la evidencia empírica del torneo IARPA es contundente: invertir el orden — empezar por el outside view y ajustar con el inside view — mejora la calibración de las predicciones de manera sistemática y sustancial.
  - Después: Pero Tetlock recomienda invertir el orden — empezar por el outside view y ajustar con el inside view — para mejorar la calibración de las predicciones.
  - Motivo: El torneo no aisló de forma experimental el orden outside→inside. Lo que mostró es que una formación breve en razonamiento probabilístico, que incluye las clases de referencia, mejoró la precisión en torno a un 10 % (Mellers et al., 2014). Se queda la recomendación y se retira la evidencia exagerada.
  - Nota: La pregunta 3296dd0d («Los superforecasters establecen el outside view como ancla … primero») describe la práctica sin invocar el torneo como prueba y no se toca.

### Hallazgo 9 — DUDA (fondo-01-la-prediccion-es-una-habilidad-entrenable-no)

Frase del informe: «Deutsch da el marco epistémico: las buenas predicciones son difíciles de variar y tienen criterios concretos de falsación.»

- **lecciones.conexion_cruzada** — lección «La predicción es una habilidad entrenable, no un talento innato» (`55d8dc77`)
  - Antes: Deutsch da el marco epistémico: las buenas predicciones son difíciles de variar y tienen criterios concretos de falsación. 
  - Después: (se retira)
  - Motivo: Deutsch aplica el criterio de «difícil de variar» a las buenas explicaciones, no a las predicciones, y distingue explicación de predicción. Conexión que no se sostiene: se retira entera.
  - Nota: Quedan las frases sobre Soros y Weinstein. La conexión de 7e76bc8d («la buena explicación de Deutsch … difícil de variar») aplica bien el criterio a las explicaciones y no se toca.
- **lecciones.autores_relacionados** — lección «La predicción es una habilidad entrenable, no un talento innato» (`55d8dc77`) — *quitar autor*
  - Antes: "David Deutsch", 
  - Después: (se retira)
  - Motivo: Coherencia con la retirada de la frase sobre Deutsch: la lección ya no lo menciona.

### Hallazgo 10 — DUDA (libro)

Frase del informe: «Superforecasting, de Philip Tetlock, en 5 ideas.»

- **libros.autor** — ficha del libro
  - Antes: Philip Tetlock
  - Después: Philip Tetlock y Dan Gardner
  - Motivo: El libro es de Philip E. Tetlock y Dan Gardner (Superforecasting: The Art and Science of Prediction, 2015). La ficha del libro, de la que salen la presentación y cada pieza del vídeo, omite al coautor.
  - Nota: Mismo formato que «Chip Heath y Dan Heath». El cuerpo de las lecciones habla de «Tetlock» como investigador del Good Judgment Project, lo que es correcto, y no se toca.
- **mapas.autor** — mapa del libro
  - Antes: "Philip Tetlock"
  - Después: "Philip Tetlock y Dan Gardner"
  - Motivo: El libro es de Philip E. Tetlock y Dan Gardner (Superforecasting: The Art and Science of Prediction, 2015). La ficha del libro, de la que salen la presentación y cada pieza del vídeo, omite al coautor.

## Lo que queda a decisión del dueño

- *Fooled by Randomness*, lección 46366fe8 («La Falacia Narrativa»): según el informe, el término y su base en Gazzaniga son de The Black Swan. Toda la lección (título, primera frase, esquema y nodo del mapa) se apoya en ese término. Sin cambio mínimo: dejarla con la aclaración propuesta, renombrarla o sacarla del vídeo del libro.
- *Fooled by Randomness*, pregunta 23339f32: con el cambio deja de atribuir el pavo a este libro, pero sigue preguntando por una parábola de El Cisne Negro. Se puede desactivar.
- *Drive*: la conexion_cruzada de 03df1489 queda vacía. En 746a1fd7 sigue la frase sobre Sapolsky («sustrato neurológico»), que el informe no revisó.
- *Superforecasting*: el cambio de autor («Philip Tetlock y Dan Gardner») toca la ficha del libro y su mapa, y afecta a la presentación y a todas las piezas del vídeo. Queda sin tocar el «90% de los proyectos similares» del cuerpo de 03ab5d36, una cifra sin fuente que el informe no señala.
- *Made to Stick*: el cierre «más persuasiva que cualquier estadística» y el nodo «Estadísticas incluidas» del esquema de 43700332 se dejan (ver «anotar»).
- Fuera de este lote, sin cambio: *Compórtate* (3374dc05) atribuye a Stalin, sin matiz, «una muerte es una tragedia…».
