# Propuesta de correcciones mínimas — lote 5 (2026-12-12)

Propuesta, no aplicada. Cada «antes» aparece exactamente una vez en el valor actual del campo (verificado contra la base en vivo y contra `datos/diagramas.json` / `datos/mapas.json`). Varios cambios sobre un mismo campo se aplican en el orden listado. Criterios: los de `../2026-12-11-videos-lote-4/LEEME.md`.

Solo cinco de los diez informes del lote tienen hallazgos; Algorithms to Live By, El poder de los hábitos, Guns, Germs, and Steel, The Obstacle Is the Way y Zero to One salen limpios.

| Libro | ERROR | DUDA | Cambios | Anotar | Decisión del dueño |
|---|---|---|---|---|---|
| The Intelligent Investor | 1 | 2 | 4 | 1 | 0 |
| Cómo Ganar Amigos e Influir sobre las Personas | 0 | 5 | 6 | 0 | 1 |
| Start With Why | 0 | 2 | 7 | 0 | 0 |
| Skin in the Game | 2 | 0 | 2 | 0 | 0 |
| The Righteous Mind | 3 | 6 | 15 | 0 | 0 |
| **Total** | 6 | 15 | 34 | 1 | 1 |

## The Intelligent Investor

3 hallazgos · 4 cambios · 1 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-03-el-sr-mercado-tu-socio-maniaco-depresivo)

Frase del informe: «El mercado, dice, está ahí para servirnos, no para guiarnos; lo útil es su cartera, no su sabiduría.»

- **lecciones.cuerpo** — lección «El Sr. Mercado: tu socio maníaco-depresivo» (`2baade3f`)
  - Antes: El mercado, dice, está ahí para servirnos
  - Después: Como lo resumió Buffett en su carta de 1987, el mercado está ahí para servirnos
  - Motivo: La frase «está ahí para servirnos, no para guiarnos; lo útil es su cartera, no su sabiduría» es de Buffett (carta a los accionistas de 1987), que comenta la alegoría de Graham; la idea está en Graham, la formulación no.
- **lecciones.cita_memorable** — lección «El Sr. Mercado: tu socio maníaco-depresivo» (`2baade3f`) — *anotar, sin cambio*
  - Motivo: cita_memorable es una idea de la app (se muestra como «Idea», nunca como cita ni atribuida) y la idea es de Graham; la formulación de Buffett se corrige en el cuerpo. Se descarta añadirle «(Buffett, …)».
  - Nota: idea_clave de la lección («El mercado está para servirte, no para guiarte: …») y la explicación de la pregunta 953fd965 repiten la idea sin atribuirla a nadie; como la idea es de Graham, no se tocan.

### Hallazgo 1 — DUDA (fondo-04-margen-de-seguridad-la-idea-central)

Frase del informe: «Graham lo justifica con ingeniería. Un puente se diseña para soportar mucho más que el peso máximo previsto, porque el diseñador sabe que se equivoca.»

- **lecciones.cuerpo** — lección «Margen de seguridad: la idea central» (`8a003e30`)
  - Antes: Graham lo justifica con ingeniería. Un puente
  - Después: La ingeniería lo ilustra bien: un puente
  - Motivo: No consta que Graham use la analogía del puente en The Intelligent Investor (en el cap. 20 explica el margen con la cobertura de intereses y el precio frente a activos o beneficios); suele citarse de Buffett (1984). Se presenta como ilustración, sin atribuirla a Graham.
  - Nota: El nodo «Como un puente» del esquema de la lección no atribuye la analogía y no se toca; el pie del esquema dice «Idea de Graham» refiriéndose al margen de seguridad, que sí lo es.
- **preguntas.texto** — pregunta: ¿Con qué analogía justifica el margen de seguridad? (`5964d6fe`, suelta)
  - Antes: ¿Con qué analogía justifica el margen de seguridad?
  - Después: ¿Con qué analogía se suele ilustrar el margen de seguridad?
  - Motivo: No consta que Graham use la analogía del puente en The Intelligent Investor (en el cap. 20 explica el margen con la cobertura de intereses y el precio frente a activos o beneficios); suele citarse de Buffett (1984). Se presenta como ilustración, sin atribuirla a Graham.
  - Nota: Pregunta suelta; la respuesta correcta (el puente, índice 1) no cambia y sigue siendo la única coherente. La explicación («Como el ingeniero que sabe que se equivoca…») no atribuye nada a Graham.

### Hallazgo 2 — DUDA (fondo-01-inversion-frente-a-especulacion)

Frase del informe: «Escribió antes de que existieran los fondos indexados (el primero se lanzó en 1976), de modo que su inversor «defensivo» tuvo que elegir acciones a mano, y hoy muchos recomendarían un índice.»

- **lecciones.autocorreccion** — lección «Inversión frente a especulación» (`1a294c91`)
  - Antes: Escribió antes de que existieran los fondos indexados (el primero se lanzó en 1976), de modo que su inversor «defensivo» tuvo que elegir acciones a mano, y hoy muchos recomendarían un índice.
  - Después: Escribió antes de que se popularizaran los fondos indexados, y hoy muchos recomendarían al inversor «defensivo» un índice.
  - Motivo: El primer fondo indexado (institucional) es de 1971, anterior a la edición de 1973; 1976 es el primero para el público. Y Graham ya ofrecía al defensivo la vía de los fondos de inversión, así que «tuvo que elegir acciones a mano» induce a error. Se retira la fecha en vez de sustituirla.
  - Nota: Lección 0069d43b, cuerpo: «Hoy el defensivo de Graham tiene herramientas que él no tuvo: fondos indexados, ETF…»; el primer fondo para el público (1976) coincide con su último año, así que se deja. La autocorrección de c7b7603a («quedó superada por los fondos indexados y los ETF») tampoco da fecha y no se toca.

## Cómo Ganar Amigos e Influir sobre las Personas

5 hallazgos · 6 cambios · 0 anotar · 1 decisión del dueño

### Hallazgo 0 — DUDA (fondo-06-como-manejar-el-desacuerdo-ganar-discusiones)

Frase del informe: «Kahneman en Pensar Rápido, Pensar Despacio formaliza el mecanismo: el Sistema 1 responde al desacuerdo como amenaza antes de que el Sistema 2 pueda evaluar el argumento.»

- **lecciones.conexion_cruzada** — lección «Cómo manejar el desacuerdo — ganar discusiones perdiendo y perder discusiones ganando» (`b2c5371d`)
  - Antes: Kahneman en Pensar Rápido, Pensar Despacio formaliza el mecanismo: el Sistema 1 responde
  - Después: Lectura nuestra con el marco de Kahneman (Pensar Rápido, Pensar Despacio): el Sistema 1 respondería
  - Motivo: Kahneman no plantea que el Sistema 1 trate el desacuerdo como amenaza; es una extrapolación de la app presentada como tesis suya.
  - Nota: Kahneman sigue mencionado, así que se queda en autores_relacionados.

### Hallazgo 1 — DUDA (fondo-06-como-manejar-el-desacuerdo-ganar-discusiones)

Frase del informe: «Carnegie formula una paradoja que la investigación posterior en psicología social confirmó: no se puede ganar una discusión.»

- **lecciones.cuerpo** — lección «Cómo manejar el desacuerdo — ganar discusiones perdiendo y perder discusiones ganando» (`b2c5371d`)
  - Antes: Carnegie formula una paradoja que la investigación posterior en psicología social confirmó: no se puede ganar una discusión.
  - Después: Carnegie formula una paradoja: no se puede ganar una discusión.
  - Motivo: Ninguna investigación «confirma» el aforismo; hay hallazgos afines (reactancia; el efecto contraproducente, en buena parte no replicado). Se retira la afirmación.
  - Nota: El esquema de la lección («Por qué no se puede ganar una discusión») y la pregunta 10a53c18 lo presentan como afirmación de Carnegie, sin respaldo científico: no se tocan. Fuera de este hallazgo, la explicación de la pregunta efa2c75b dice de la crítica directa «mecanismo que la neurociencia posterior a Carnegie confirmó formalmente» (con la amígdala): es un exceso parecido que el informe no señala; se deja a criterio del dueño.

### Hallazgo 2 — DUDA (fondo-07-hacer-que-el-otro-diga-si-la-inercia-del-acu)

Frase del informe: «El principio tiene un límite claro que Carnegie reconoce: los síes deben ser genuinos.»

- **lecciones.cuerpo** — lección «Hacer que el otro diga sí — la inercia del acuerdo» (`27b4d270`)
  - Antes: El principio tiene un límite claro que Carnegie reconoce:
  - Después: El principio tiene un límite claro, que Carnegie no desarrolla:
  - Motivo: Carnegie no desarrolla ese límite (ni el efecto inverso por percibir manipulación); la reactancia es un concepto posterior (Brehm, 1966). La cautela es de la lección, no de Carnegie.
  - Nota: La autocorrección de la lección ya dice que «Carnegie no provee criterios para distinguir la versión legítima… de la versión manipuladora»; ahora el cuerpo concuerda con ella.
- **preguntas.explicacion** — pregunta: ¿Cuándo fracasa el principio del sí-sí-sí? (`1db40d1c`, lección `27b4d270`)
  - Antes: Carnegie reconoce este límite: los síes deben ser genuinos.
  - Después: Es un límite que Carnegie no desarrolla: los síes deben ser genuinos.
  - Motivo: Carnegie no desarrolla ese límite (ni el efecto inverso por percibir manipulación); la reactancia es un concepto posterior (Brehm, 1966). La cautela es de la lección, no de Carnegie.
  - Nota: La pregunta no dice «según Carnegie»; la opción correcta (reactancia, índice 1) sigue siendo la única coherente.

### Hallazgo 3 — DUDA (fondo-07-hacer-que-el-otro-diga-si-la-inercia-del-acu)

Frase del informe: «Kahneman añade que el Sistema 1 usa el estado mental de acuerdo como heurístico — si he dicho sí varias veces, el siguiente sí es el camino de menor resistencia cognitiva.»

- **lecciones.conexion_cruzada** — lección «Hacer que el otro diga sí — la inercia del acuerdo» (`27b4d270`)
  - Antes: Kahneman añade que el Sistema 1 usa el estado mental
  - Después: Lectura nuestra con el marco de Kahneman: el Sistema 1 usaría el estado mental
  - Motivo: No consta que Kahneman proponga ese heurístico; pasa a interpretación de la app.
  - Nota: Kahneman sigue mencionado, así que se queda en autores_relacionados.

### Hallazgo 4 — DUDA (fondo-08-como-cambiar-a-las-personas-sin-generar-rese)

Frase del informe: «La psicología del feedback de Carol Dweck sobre mentalidad de crecimiento confirma el mecanismo de Carnegie: el feedback efectivo señala el comportamiento específico, no la identidad global — exactamente lo que Carnegie prescribe sin el vocabulario de Dweck.»

- **lecciones.conexion_cruzada** — lección «Cómo cambiar a las personas sin generar resentimiento — el elogio como punto de entrada» (`5bb6eeb0`)
  - Antes: confirma el mecanismo de Carnegie: el feedback efectivo señala el comportamiento específico, no la identidad global — exactamente lo que Carnegie prescribe sin el vocabulario de Dweck.
  - Después: coincide en parte con Carnegie: el feedback efectivo señala el comportamiento específico, no la identidad global; pero cuando Carnegie propone dar a alguien una reputación que mantener se acerca al elogio de la persona que Dweck desaconseja.
  - Motivo: Dweck no «confirma» a Carnegie: coinciden en el feedback específico, pero Dweck desaconseja elogiar rasgos de la persona y Carnegie prescribe etiquetas globales («una gran reputación que mantener»). Además, la replicabilidad de los efectos de mentalidad está discutida.
  - Nota: La frase final («La cadena Carnegie-Dweck-Dyer produce un marco completo…») es lectura de la app y no se toca.
- **decisión del dueño** — pregunta: ¿Qué añade Carol Dweck al principio de Carnegie de dar una reputación … (`65060aaf`, suelta) — El enunciado pide lo que Dweck añade al principio de «dar una reputación que proteger», que es justo el punto en que, según el informe, Dweck y Carnegie divergen. Su opción correcta (índice 2: «exactamente lo que Carnegie prescribe») y la explicación («convergen en el mismo punto») repiten la confirmación que se retira en la lección.
  - Nota: No tiene arreglo mínimo: cambiar la opción correcta para decir «coinciden en parte» deja la pregunta sin una única respuesta coherente con su enunciado. Propuesta: desactivarla (activa = false) o reescribirla entera; decide el dueño.

## Start With Why

2 hallazgos · 7 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — DUDA (fondo-01)

Frase del informe: «Sinek documenta que el cerebro procesa estas dos secuencias de comunicación en regiones distintas: el Qué y el Cómo activan el neocórtex, la región del pensamiento racional y el lenguaje. El Por Qué activa el sistema límbico — la región del cerebro responsable de las emociones, la confianza y la toma de decisiones — que carece de capacidad lingüística. Esta diferencia neurológica explica»

- **lecciones.cuerpo** — lección «El Círculo Dorado: Por Qué → Cómo → Qué» (`41273901`)
  - Antes: Sinek documenta que el cerebro procesa
  - Después: Sinek sostiene, con un esquema divulgativo que la neurociencia actual no respalda, que el cerebro procesa
  - Motivo: El reparto Qué/Cómo = neocórtex y Por Qué = sistema límbico es un esquema divulgativo de Sinek (simplificación del cerebro triuno de MacLean) sin estudios que lo respalden; la neurociencia actual no lo sostiene. La atribución a Sinek se mantiene; se quita que lo «documenta» y que sea una «diferencia neurológica».
- **lecciones.cuerpo** — lección «El Círculo Dorado: Por Qué → Cómo → Qué» (`41273901`)
  - Antes: Esta diferencia neurológica explica por qué
  - Después: Con ese esquema explica por qué
  - Motivo: El reparto Qué/Cómo = neocórtex y Por Qué = sistema límbico es un esquema divulgativo de Sinek (simplificación del cerebro triuno de MacLean) sin estudios que lo respalden; la neurociencia actual no lo sostiene. La atribución a Sinek se mantiene; se quita que lo «documenta» y que sea una «diferencia neurológica».
- **lecciones.cuerpo** — lección «El Círculo Dorado: Por Qué → Cómo → Qué» (`41273901`)
  - Antes: El Por Qué no se procesa con palabras — se siente.
  - Después: Para Sinek, el Por Qué no se procesa con palabras — se siente.
  - Motivo: El reparto Qué/Cómo = neocórtex y Por Qué = sistema límbico es un esquema divulgativo de Sinek (simplificación del cerebro triuno de MacLean) sin estudios que lo respalden; la neurociencia actual no lo sostiene. La atribución a Sinek se mantiene; se quita que lo «documenta» y que sea una «diferencia neurológica».
- **preguntas.explicacion** — pregunta: ¿Por qué el Why activa decisiones de forma que el What no puede según … (`80f84e56`, suelta)
  - Antes: Sinek simplifica la neurociencia pero el principio es válido:
  - Después: El reparto cerebral es un esquema de Sinek que la neurociencia actual no respalda; su idea de fondo es que
  - Motivo: El reparto Qué/Cómo = neocórtex y Por Qué = sistema límbico es un esquema divulgativo de Sinek (simplificación del cerebro triuno de MacLean) sin estudios que lo respalden; la neurociencia actual no lo sostiene. La atribución a Sinek se mantiene; se quita que lo «documenta» y que sea una «diferencia neurológica».
  - Nota: Pregunta suelta. El enunciado ya dice «según Sinek», así que la opción correcta (índice 3, sistema límbico frente a neocórtex) sigue siendo la única coherente como descripción de lo que él sostiene.
- **preguntas.explicacion** — pregunta: ¿Cuál es el modelo del Círculo Dorado de Sinek? (`7a76dfd2`, lección `41273901`)
  - Antes: lo que activa la respuesta límbica de pertenencia e identificación
  - Después: lo que, según él, apela a la pertenencia y la identificación
  - Motivo: El reparto Qué/Cómo = neocórtex y Por Qué = sistema límbico es un esquema divulgativo de Sinek (simplificación del cerebro triuno de MacLean) sin estudios que lo respalden; la neurociencia actual no lo sostiene. La atribución a Sinek se mantiene; se quita que lo «documenta» y que sea una «diferencia neurológica».
  - Nota: Las opciones no hablan del cerebro; la correcta (índice 0) no cambia.

### Hallazgo 1 — DUDA (fondo-01)

Frase del informe: «el elefante — el sistema emocional e intuitivo — es exactamente el sistema límbico al que el Por Qué apela. El jinete — el neocórtex racional — procesa el Qué y el Cómo.»

- **lecciones.conexion_cruzada** — lección «El Círculo Dorado: Por Qué → Cómo → Qué» (`41273901`)
  - Antes: El sistema límbico como receptor del Por Qué que Sinek describe tiene sustrato directo en Haidt (The Righteous Mind): el elefante — el sistema emocional e intuitivo — es exactamente el sistema límbico al que el Por Qué apela. El jinete — el neocórtex racional — procesa el Qué y el Cómo.
  - Después: Lectura nuestra con la metáfora de Haidt (The Righteous Mind): el elefante — el procesamiento automático e intuitivo — es lo que el Por Qué mueve, y el jinete — el razonamiento controlado — procesa el Qué y el Cómo; Haidt no asocia ninguno de los dos a una región del cerebro.
  - Motivo: Haidt no identifica el elefante con el sistema límbico ni el jinete con el neocórtex; la equivalencia anatómica es de la app y refuerza el esquema anterior. Se mantiene la metáfora como lectura propia, con las definiciones de Haidt.
- **lecciones.conexion_cruzada** — lección «El Círculo Dorado: Por Qué → Cómo → Qué» (`41273901`)
  - Antes: Sinek documenta el fenómeno de marketing; Haidt explica el mecanismo psicológico.
  - Después: (se retira)
  - Motivo: Haidt no explica el mecanismo de Sinek; la relación es lectura de la app.
  - Nota: La lección no tiene autores_relacionados. Las conexiones con Haidt de las lecciones e69cae1c y 4c421c24 (fundamentos morales) no dependen del esquema límbico y no se tocan.

## Skin in the Game

2 hallazgos · 2 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-03)

Frase del informe: «el nombre viene de un restaurante neoyorquino donde, según una anécdota atribuida a Mandelbrot, los cómicos observaban que un espectáculo duraría tanto más cuanto más llevara en cartel»

- **lecciones.cuerpo** — lección «El filtro del tiempo y el efecto Lindy» (`d3e062c3`)
  - Antes: donde, según una anécdota atribuida a Mandelbrot, los cómicos observaban que un espectáculo duraría tanto más cuanto más llevara en cartel)
  - Después: frecuentado por cómicos, según contó Albert Goldman en 1964; fue Mandelbrot quien reformuló la observación como «cuanto más ha durado algo, más durará»)
  - Motivo: La anécdota es de Albert Goldman («Lindy's Law», The New Republic, 1964), y su idea iba en otro sentido; la regla «cuanto más ha durado, más durará» es la reformulación de Mandelbrot (1982). Se da la atribución correcta del informe.
  - Nota: El esquema y las preguntas 772ffd37 y 68506876 describen la regla sin atribuirla y no se tocan.

### Hallazgo 1 — ERROR (fondo-03)

Frase del informe: «Taleb (Antifrágil) formuló el efecto Lindy y la idea de que el tiempo revela fragilidad.»

- **lecciones.conexion_cruzada** — lección «El filtro del tiempo y el efecto Lindy» (`d3e062c3`)
  - Antes: Taleb (Antifrágil) formuló el efecto Lindy y la idea de que el tiempo revela fragilidad.
  - Después: Taleb (Antifrágil) extendió a lo no perecedero el efecto Lindy, que toma de Goldman y Mandelbrot, y desarrolló la idea de que el tiempo revela fragilidad.
  - Motivo: Taleb no formuló el efecto Lindy: lo amplió y popularizó en Antifrágil a partir de Goldman (1964) y Mandelbrot (1982), a quienes cita.

## The Righteous Mind

9 hallazgos · 15 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-06)

Frase del informe: «El capítulo final de Haidt es el más especulativo y el más ambicioso: una teoría de la religión como tecnología social evolutivamente seleccionada»

- **lecciones.cuerpo** — lección «La Religión como Tecnología Social: El Darwinismo Cultural de la Moral» (`4a0a942a`)
  - Antes: El capítulo final de Haidt es
  - Después: El capítulo de Haidt sobre la religión es
  - Motivo: La religión es el capítulo 11 («Religion Is a Team Sport»); el final es el 12, sobre el desacuerdo político constructivo.
  - Nota: El esquema de la lección («El capítulo más ambicioso de Haidt») no dice «final» y no se toca.

### Hallazgo 1 — ERROR (fondo-06)

Frase del informe: «Haidt parte de la observación empírica de David Sloan Wilson: los grupos religiosos tienen mayores tasas de comportamiento cooperativo, donación, voluntariado y sacrificio por el grupo que los grupos seculares comparables en demografía y recursos.»

- **lecciones.cuerpo** — lección «La Religión como Tecnología Social: El Darwinismo Cultural de la Moral» (`4a0a942a`)
  - Antes: Haidt parte de la observación empírica de David Sloan Wilson: los grupos religiosos tienen mayores tasas de comportamiento cooperativo, donación, voluntariado y sacrificio por el grupo que los grupos seculares comparables en demografía y recursos.
  - Después: Haidt toma de David Sloan Wilson la idea de la religión como adaptación de grupo, y de Putnam y Campbell el dato: los estadounidenses religiosos donan y hacen más voluntariado que los seculares, aun con educación e ingresos comparables.
  - Motivo: Los datos de donación y voluntariado son de Putnam y Campbell (American Grace, 2010), no de Wilson, de quien Haidt toma el marco de selección de grupo. Se da la atribución del informe y se retira «sacrificio por el grupo» (es otro dato, de Sosis, sobre comunas).
  - Nota: La autocorrección de 56a5816e («Haidt adopta la posición de David Sloan Wilson sobre la selección multinivel») es correcta y no se toca.

### Hallazgo 2 — ERROR (fondo-06)

Frase del informe: «La función social de la religión que Haidt describe conecta con la teoría polivagal de Van der Kolk»

- **lecciones.conexion_cruzada** — lección «La Religión como Tecnología Social: El Darwinismo Cultural de la Moral» (`4a0a942a`)
  - Antes: La función social de la religión que Haidt describe conecta con la teoría polivagal de Van der Kolk: las comunidades religiosas producen exactamente el entorno de seguridad neurológica — engagement social activado, sistema nervioso regulado por co-presencia — que Porges identifica como condición para la salud psicológica. Haidt describe el mecanismo social y moral; Van der Kolk describe el mecanismo neurológico. Ambos señalan que la soledad y la desconexión de comunidades con compromisos morales compartidos tiene costes que van más allá del malestar subjetivo.
  - Después: (se retira)
  - Motivo: La teoría polivagal es de Stephen Porges, no de Van der Kolk (que la divulga), y está muy discutida en fisiología; la conexión la presentaba como base neurológica establecida. Se retira la conexión entera (es todo el campo).
  - Nota: El campo queda vacío; si la app lo prefiere, null. La lección no tiene autores_relacionados. Fuera de este libro, la misma fórmula «teoría polivagal de Van der Kolk» aparece en conexion_cruzada de The Coaching Habit (45e70eb3) y The Lucifer Effect (125d5175); The Body Keeps the Score (b2cc5ed6) la trata como teoría que Van der Kolk «integra». No se proponen cambios ahí.

### Hallazgo 3 — DUDA (fondo-05)

Frase del informe: «La única intervención que Haidt documenta como capaz de reducir el razonamiento motivado es el cambio en el entorno social: cuando las personas saben que van a ser evaluadas por un árbitro que no comparte sus predisposiciones, la calidad del razonamiento mejora significativamente.»

- **lecciones.cuerpo** — lección «El Razonamiento Motivado: Cómo la Mente Protege sus Conclusiones» (`3e6f152a`)
  - Antes: La única intervención que Haidt documenta como capaz de reducir el razonamiento motivado es el cambio en el entorno social: cuando las personas saben que van a ser evaluadas por un árbitro que no comparte sus predisposiciones, la calidad del razonamiento mejora significativamente.
  - Después: Una intervención que Haidt recoge, a partir de Lerner y Tetlock, es la rendición de cuentas: el razonamiento mejora cuando las personas saben de antemano que tendrán que justificarse ante un público bien informado, interesado en la exactitud y cuyas opiniones desconocen.
  - Motivo: Haidt, con Lerner y Tetlock, dice que rendir cuentas mejora el razonamiento cuando el público tiene opiniones desconocidas, le importa la exactitud, está bien informado y se sabe de antemano; ante un público de opiniones conocidas la gente se acomoda o se atrinchera. «Árbitro que no comparte sus predisposiciones» tergiversa la condición y «la única intervención» exagera.
  - Nota: La frase siguiente («La presencia de voces heterodoxas… es el antídoto más efectivo») es lectura de la app; no se toca.

### Hallazgo 4 — DUDA (fondo-05)

Frase del informe: «Los expertos son mejores en razonamiento motivado que los no-expertos, no peores.»

- **lecciones.cuerpo** — lección «El Razonamiento Motivado: Cómo la Mente Protege sus Conclusiones» (`3e6f152a`)
  - Antes: Haidt documenta que el razonamiento motivado es más potente — no menos — en personas más inteligentes y mejor informadas. La mayor capacidad intelectual no reduce el razonamiento motivado; la aumenta, porque produce mayor capacidad para construir argumentos más sofisticados en defensa de las conclusiones pre-alcanzadas.
  - Después: Haidt cita los estudios de Perkins: el CI predice cuántos argumentos se dan a favor de la propia postura, pero no cuántos del otro lado. La mayor capacidad intelectual no corrige el sesgo; da más argumentos en defensa de las conclusiones pre-alcanzadas.
  - Motivo: Haidt cita a Perkins: el CI predice cuántos argumentos se dan a favor de la propia postura, no los del otro lado. No dice que el razonamiento motivado sea «más potente» en los inteligentes ni compara expertos y no expertos (eso viene de otra literatura, discutida).
- **lecciones.cuerpo** — lección «El Razonamiento Motivado: Cómo la Mente Protege sus Conclusiones» (`3e6f152a`)
  - Antes: Los expertos son mejores en razonamiento motivado que los no-expertos, no peores.
  - Después: (se retira)
  - Motivo: Haidt cita a Perkins: el CI predice cuántos argumentos se dan a favor de la propia postura, no los del otro lado. No dice que el razonamiento motivado sea «más potente» en los inteligentes ni compara expertos y no expertos (eso viene de otra literatura, discutida).
  - Nota: La frase siguiente («Este hallazgo es perturbador…») sigue teniendo sentido. La pregunta b37bbb0e (suelta) es coherente con Perkins («mejores abogados de sus posiciones»); su explicación cierra con «los expertos y académicos pueden ser tan tribales como cualquiera», que es más suave y se deja a criterio del dueño. La pregunta d043a03e atribuye a Kahan lo de las personas más inteligentes y está bien atribuida.

### Hallazgo 5 — DUDA (fondo-05)

Frase del informe: «Tetlock (Superforecasting) documenta la misma asimetría en el forecasting: los predictores con fuertes compromisos ideológicos aplican el estándar de "¿puede ser verdad?" a sus predicciones y "¿debe ser verdad?" a las que las contradicen»

- **lecciones.conexion_cruzada** — lección «El Razonamiento Motivado: Cómo la Mente Protege sus Conclusiones» (`3e6f152a`)
  - Antes: Tetlock (Superforecasting) documenta la misma asimetría en el forecasting: los predictores con fuertes compromisos ideológicos aplican el estándar de "¿puede ser verdad?" a sus predicciones y "¿debe ser verdad?" a las que las contradicen, produciendo el perfil erizo que Tetlock identifica como el menos calibrado.
  - Después: Tetlock (Expert Political Judgment) documenta algo afín en la predicción: los predictores con fuertes compromisos ideológicos, el perfil erizo, son los peor calibrados.
  - Motivo: El par «¿puedo creerlo? / ¿debo creerlo?» es de Gilovich (citado por Haidt), no de Tetlock; la distinción erizo/zorro viene sobre todo de Expert Political Judgment.
  - Nota: La frase siguiente («La solución que ambos proponen es la misma que Haidt sugiere: exposición deliberada… con relaciones reales») atribuye a Taleb y Tetlock una receta que el informe no comprueba; no se toca, pero conviene que el dueño la mire. El cuerpo describe la asimetría sin atribuirla y no se toca.

### Hallazgo 6 — DUDA (fondo-02)

Frase del informe: «La taxonomía de Haidt es una descripción funcional de lo que Sapolsky describe mecanísticamente.»

- **lecciones.conexion_cruzada** — lección «Los Seis Fundamentos Morales: La Gramática Universal de la Moralidad» (`1beb2445`)
  - Antes: Los seis fundamentos morales de Haidt conectan con la arquitectura modular de la mente que Sapolsky (Compórtate) documenta desde la neurobiología: los circuitos neurales que subyacen a cada fundamento tienen substrato en sistemas distintos (el fundamento de Cuidado activa circuitos de empatía y apego; el fundamento de Santidad activa el sistema de asco; el fundamento de Autoridad activa circuitos de deferencia jerárquica). La taxonomía de Haidt es una descripción funcional de lo que Sapolsky describe mecanísticamente.
  - Después: (se retira)
  - Motivo: Sapolsky (Behave) no asigna circuitos neurales a cada fundamento; la correspondencia uno a uno es una extrapolación de la app que no está establecida. Se retira la conexión entera.
  - Nota: El campo queda con la frase sobre McGilchrist (lectura de la app, «añadiría»), que el informe no señala. La lección no tiene autores_relacionados. Otra afirmación sobre Sapolsky (corteza prefrontal ventromedial) en la conexion_cruzada de 560abad6 no está en el informe y no se toca.

### Hallazgo 7 — DUDA (presentacion)

Frase del informe: «Si piensas que la psicología moral se trata de encontrar la verdad, piénsalo otra vez. Se trata de persuadir.»

- **lecciones.cita_memorable** — lección «El Desafío de Glaucon: ¿La Moral es Reputación o Realidad?» (`560abad6`)
  - Antes: Si piensas que la psicología moral se trata de encontrar la verdad, piénsalo otra vez. Se trata de persuadir.
  - Después: Si piensas que el razonamiento moral sirve para encontrar la verdad, piénsalo otra vez: sirve sobre todo para persuadir.
  - Motivo: Cambia el sentido de Haidt: lo que sirve para persuadir es el razonamiento moral, no «la psicología moral» (cap. 4). Se corrige el término y sigue siendo una idea de la app, sin presentarla como cita.
  - Nota: Abre la presentación del vídeo de la lección 560abad6. Se descarta poner en su lugar la traducción de un pasaje del libro: cita_memorable nunca se presenta como cita.

### Hallazgo 8 — DUDA (fondo-06)

Frase del informe: «consecuencia del ultrasocialismo»

- **lecciones.autocorreccion** — lección «La Religión como Tecnología Social: El Darwinismo Cultural de la Moral» (`4a0a942a`)
  - Antes: consecuencia del ultrasocialismo
  - Después: consecuencia de la ultrasocialidad
  - Motivo: Haidt habla de «ultrasociality» (ultrasocialidad); «ultrasocialismo» sugiere una ideología política y confunde.
- **lecciones.titulo** — lección «Las Tribus Morales: El Ultrasocialismo Humano y sus Peligros» (`56a5816e`)
  - Antes: El Ultrasocialismo Humano
  - Después: La Ultrasocialidad Humana
  - Motivo: Haidt habla de «ultrasociality» (ultrasocialidad); «ultrasocialismo» sugiere una ideología política y confunde.
  - Nota: Cambia el título de la lección 56a5816e (lo usan el vídeo y el audio de esa lección). Su cuerpo ya dice correctamente «que Haidt llama ultrasocialidad».
- **lecciones.cuerpo** — lección «Las Tribus Morales: El Ultrasocialismo Humano y sus Peligros» (`56a5816e`)
  - Antes: El problema del ultrasocialismo es
  - Después: El problema de la ultrasocialidad es
  - Motivo: Haidt habla de «ultrasociality» (ultrasocialidad); «ultrasocialismo» sugiere una ideología política y confunde.
- **lecciones.autocorreccion** — lección «Las Tribus Morales: El Ultrasocialismo Humano y sus Peligros» (`56a5816e`)
  - Antes: explica el ultrasocialismo humano
  - Después: explica la ultrasocialidad humana
  - Motivo: Haidt habla de «ultrasociality» (ultrasocialidad); «ultrasocialismo» sugiere una ideología política y confunde.
- **preguntas.texto** — pregunta: ¿Qué es el ultrasocialismo humano según Haidt? (`49a6521f`, suelta)
  - Antes: el ultrasocialismo humano
  - Después: la ultrasocialidad humana
  - Motivo: Haidt habla de «ultrasociality» (ultrasocialidad); «ultrasocialismo» sugiere una ideología política y confunde.
  - Nota: Pregunta suelta; la correcta (índice 0) no cambia. El distractor «La política de máxima intervención estatal…» jugaba con «socialismo»; con el término correcto sigue siendo falso, solo menos tentador.
- **preguntas.explicacion** — pregunta: ¿Qué es el ultrasocialismo humano según Haidt? (`49a6521f`, suelta)
  - Antes: El ultrasocialismo es
  - Después: La ultrasocialidad es
  - Motivo: Haidt habla de «ultrasociality» (ultrasocialidad); «ultrasocialismo» sugiere una ideología política y confunde.

## Lo que queda a decisión del dueño

- *Cómo ganar amigos*, pregunta 65060aaf: pregunta por lo que Dweck «añade» a dar una reputación que proteger, justo donde Dweck y Carnegie divergen. Sin arreglo mínimo: desactivarla o reescribirla.
- *The Righteous Mind*: la `conexion_cruzada` de 4a0a942a queda vacía al retirar la conexión polivagal; y el cambio de título de 56a5816e («La Ultrasocialidad Humana») obliga a regenerar el vídeo y el audio de esa lección.
- Sin cambio propuesto, por si se quieren revisar: la explicación de la pregunta efa2c75b de *Cómo ganar amigos* («la neurociencia posterior a Carnegie confirmó formalmente»), la frase «La solución que ambos proponen…» de la `conexion_cruzada` de 3e6f152a y la fórmula «teoría polivagal de Van der Kolk» en The Coaching Habit (45e70eb3) y The Lucifer Effect (125d5175).
