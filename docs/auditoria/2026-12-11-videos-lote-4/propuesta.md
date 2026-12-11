# Propuesta de correcciones mínimas — lote 4 (2026-12-11)

Propuesta, no aplicada. Cada «antes» aparece exactamente una vez en el valor actual del campo (verificado contra la base en vivo y contra `datos/diagramas.json` / `datos/mapas.json`). Varios cambios sobre un mismo campo se aplican en el orden listado.

## El Cisne Negro

11 hallazgos · 28 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-05-la-distribucion-de-cola-gruesa-por-que-la-ca)

Frase del informe: «Weinstein (Secretos para Ganar en Mercados Alcistas y Bajistas): la regla de Weinstein de cortar la pérdida de cada posición en torno a un 7-8% por debajo del precio de compra es una heurística de limitación de pérdidas —aunque Weinstein no lo formule en esos términos.»

- **lecciones.conexion_cruzada** — lección «La Distribución de Cola Gruesa — Por Qué la Campana de Gauss Miente» (`6bf94fd3`)
  - Antes: la regla de Weinstein de cortar la pérdida de cada posición en torno a un 7-8% por debajo del precio de compra es una heurística de limitación de pérdidas
  - Después: la disciplina de Weinstein de fijar un stop de pérdidas en cada posición es una heurística de limitación de pérdidas
  - Motivo: El 7-8 % bajo el precio de compra es la regla de O'Neil, no de Weinstein (que coloca el stop según el gráfico); se quita la cifra.

### Hallazgo 1 — DUDA (fondo-04-el-pais-de-los-ciegos-la-episteme-del-expert)

Frase del informe: «El estudio de Tetlock sobre la precisión predictiva de los expertos políticos y económicos proporciona a Taleb su munición empírica central: los expertos predicen apenas mejor que el azar en horizontes de más de un año, y los más mediáticos —los que hablan con más confianza— son sistemáticamente peores que los más cautelosos.»

- **lecciones.cuerpo** — lección «El País de los Ciegos — La Episteme del Experto y sus Límites» (`571b7a45`)
  - Antes: apenas mejor que el azar en horizontes de más de un año
  - Después: apenas mejor que el azar
  - Motivo: El umbral «más de un año» no consta en Tetlock y «sistemáticamente peores» endurece el resultado (los más famosos lo hicieron «algo peor»).
- **lecciones.cuerpo** — lección «El País de los Ciegos — La Episteme del Experto y sus Límites» (`571b7a45`)
  - Antes: son sistemáticamente peores que los más cautelosos
  - Después: lo hacen algo peor que los menos mediáticos
  - Motivo: El umbral «más de un año» no consta en Tetlock y «sistemáticamente peores» endurece el resultado (los más famosos lo hicieron «algo peor»).
- **preguntas.opciones** — pregunta: ¿Qué reveló el estudio de Tetlock que Taleb usa como evidencia empíric… (`7535ed36`, lección `571b7a45`)
  - Antes: Los expertos predicen apenas mejor que el azar en horizontes de más de un año, y los más mediáticos son sistemáticamente peores
  - Después: Los expertos predicen apenas mejor que el azar, y los más mediáticos lo hacen algo peor
  - Motivo: El umbral «más de un año» no consta en Tetlock y «sistemáticamente peores» endurece el resultado (los más famosos lo hicieron «algo peor»).
  - Nota: Es la opción correcta (índice 3); sigue siendo la única coherente.
- **preguntas.explicacion** — pregunta: ¿Qué reveló el estudio de Tetlock que Taleb usa como evidencia empíric… (`7535ed36`, lección `571b7a45`)
  - Antes: apenas mejor que el azar en horizontes superiores a un año
  - Después: apenas mejor que el azar
  - Motivo: El umbral «más de un año» no consta en Tetlock y «sistemáticamente peores» endurece el resultado (los más famosos lo hicieron «algo peor»).
- **preguntas.explicacion** — pregunta: ¿Qué reveló el estudio de Tetlock que Taleb usa como evidencia empíric… (`7535ed36`, lección `571b7a45`)
  - Antes: son sistemáticamente peores que los más cautelosos
  - Después: lo hacen algo peor que los menos mediáticos
  - Motivo: El umbral «más de un año» no consta en Tetlock y «sistemáticamente peores» endurece el resultado (los más famosos lo hicieron «algo peor»).

### Hallazgo 2 — DUDA (fondo-04-el-pais-de-los-ciegos-la-episteme-del-expert)

Frase del informe: «El mecanismo es lo que Taleb llama el problema de la episteme: el experto sabe lo que sabe pero no puede saber lo que no sabe.»

- **lecciones.cuerpo** — lección «El País de los Ciegos — La Episteme del Experto y sus Límites» (`571b7a45`)
  - Antes: El mecanismo es lo que Taleb llama el problema de la episteme:
  - Después: El mecanismo es lo que aquí llamamos el problema de la episteme:
  - Motivo: No consta que «problema de la episteme» sea un término de Taleb; se marca como etiqueta de la app.
  - Nota: El título de la lección y el nodo del mapa («La episteme del experto») usan la etiqueta sin atribuirla a Taleb; no se tocan.

### Hallazgo 3 — DUDA (fondo-04-el-pais-de-los-ciegos-la-episteme-del-expert)

Frase del informe: «Mises (La Acción Humana): Mises anticipó el argumento de Taleb sobre el experto desde la praxeología — el conocimiento necesario para predecir la acción humana está disperso, tácito y cambia en respuesta a las predicciones mismas, haciendo imposible en principio la predicción centralizada.»

- **lecciones.conexion_cruzada** — lección «El País de los Ciegos — La Episteme del Experto y sus Límites» (`571b7a45`)
  - Antes: Mises (La Acción Humana): Mises anticipó el argumento de Taleb sobre el experto desde la praxeología — el conocimiento necesario para predecir la acción humana está disperso, tácito y cambia en respuesta a las predicciones mismas, haciendo imposible en principio la predicción centralizada.
  - Después: (se retira)
  - Motivo: La tesis del conocimiento disperso y tácito es de Hayek, no de Mises; se retira la frase en vez de añadir un nombre nuevo.
  - Nota: Alternativa para el dueño: reatribuir a Hayek («The Use of Knowledge in Society»), a quien Taleb sí cita en el libro.
- **lecciones.autores_relacionados** — lección «El País de los Ciegos — La Episteme del Experto y sus Límites» (`571b7a45`)
  - Antes: , "Mises"
  - Después: (se retira)
  - Motivo: Coherencia con la retirada de la frase sobre Mises en conexion_cruzada.

### Hallazgo 4 — DUDA (fondo-05-la-distribucion-de-cola-gruesa-por-que-la-ca)

Frase del informe: «Siguen distribuciones de cola gruesa —también llamadas distribuciones de potencia o power laws— donde los eventos extremos son mucho más frecuentes de lo que la campana de Gauss predice.»

- **lecciones.cuerpo** — lección «La Distribución de Cola Gruesa — Por Qué la Campana de Gauss Miente» (`6bf94fd3`)
  - Antes: —también llamadas distribuciones de potencia o power laws—
  - Después: —entre ellas las distribuciones de potencia o power laws—
  - Motivo: «Cola gruesa» y «ley de potencia» no son sinónimos (las leyes de potencia son un tipo de cola gruesa) y no toda cola gruesa tiene varianza infinita.
- **lecciones.cuerpo** — lección «La Distribución de Cola Gruesa — Por Qué la Campana de Gauss Miente» (`6bf94fd3`)
  - Antes: El problema técnico es que las distribuciones de cola gruesa tienen momentos estadísticos que no convergen
  - Después: El problema técnico es que algunas distribuciones de cola gruesa tienen momentos estadísticos que no convergen
  - Motivo: «Cola gruesa» y «ley de potencia» no son sinónimos (las leyes de potencia son un tipo de cola gruesa) y no toda cola gruesa tiene varianza infinita.
- **preguntas.explicacion** — pregunta: ¿Qué propiedad técnica de las distribuciones de cola gruesa las hace e… (`a9d595ac`, lección `6bf94fd3`)
  - Antes: En distribuciones de cola gruesa (power laws), los momentos
  - Después: En algunas distribuciones de cola gruesa (como las power laws), los momentos
  - Motivo: «Cola gruesa» y «ley de potencia» no son sinónimos (las leyes de potencia son un tipo de cola gruesa) y no toda cola gruesa tiene varianza infinita.
  - Nota: La pregunta y la opción correcta ya dicen «puede ser infinita»; siguen siendo coherentes.
- **diagramas.datos** — esquema de la lección «La Distribución de Cola Gruesa — Por Qué la Campana de Gauss Miente» (`6bf94fd3`)
  - Antes: "Cola gruesa (power law)"
  - Después: "Cola gruesa"
  - Motivo: «Cola gruesa» y «ley de potencia» no son sinónimos (las leyes de potencia son un tipo de cola gruesa) y no toda cola gruesa tiene varianza infinita.

### Hallazgo 5 — DUDA (fondo-05-la-distribucion-de-cola-gruesa-por-que-la-ca)

Frase del informe: «La arquitectura del cerebro es Extremistán, no Mediocristán, lo que explica parcialmente por qué el cerebro es tan malo calibrando probabilidades de eventos extremos.»

- **lecciones.conexion_cruzada** — lección «La Distribución de Cola Gruesa — Por Qué la Campana de Gauss Miente» (`6bf94fd3`)
  - Antes: La arquitectura del cerebro es Extremistán, no Mediocristán, lo que explica parcialmente por qué el cerebro es tan malo calibrando probabilidades de eventos extremos.
  - Después: (se retira)
  - Motivo: Salto sin respaldo: que las avalanchas neuronales sigan leyes de potencia no explica la mala calibración de probabilidades; ni Buzsáki ni Taleb lo sostienen.

### Hallazgo 6 — DUDA (fondo-06-el-problema-de-la-confirmacion-por-que-busca)

Frase del informe: «La solución de Taleb no es eliminar el sesgo —eso es cognitivamente imposible— sino diseñar sistemas que lo contrarresten estructuralmente. El más poderoso: buscar activamente las personas y los datos que más fuertemente contradicen tu tesis, y darles acceso privilegiado a tu atención.»

- **lecciones.cuerpo** — lección «El Problema de la Confirmación — Por Qué Buscamos lo que ya Creemos» (`015b406e`)
  - Antes: La solución de Taleb no es eliminar el sesgo —eso es cognitivamente imposible— sino diseñar sistemas que lo contrarresten estructuralmente. El más poderoso: buscar activamente
  - Después: La salida que defiende Taleb no es eliminar el sesgo, sino buscar deliberadamente lo que refuta. Lectura nuestra de cómo llevarlo a la práctica: buscar activamente
  - Motivo: No consta que Taleb proponga un «diseño estructural» con personas y «acceso privilegiado»; lo suyo es buscar contraejemplos. La práctica concreta se marca como lectura de la app.
- **preguntas.texto** — pregunta: ¿Qué solución estructural propone Taleb para contrarrestar el sesgo de… (`d7a8da9d`, lección `015b406e`)
  - Antes: ¿Qué solución estructural propone Taleb para contrarrestar el sesgo de confirmación?
  - Después: ¿Qué práctica propone esta lección, a partir de Taleb, para contrarrestar el sesgo de confirmación?
  - Motivo: No consta que Taleb proponga un «diseño estructural» con personas y «acceso privilegiado»; lo suyo es buscar contraejemplos. La práctica concreta se marca como lectura de la app.
  - Nota: La opción correcta (índice 1) no cambia y sigue siendo coherente.
- **preguntas.explicacion** — pregunta: ¿Qué solución estructural propone Taleb para contrarrestar el sesgo de… (`d7a8da9d`, lección `015b406e`)
  - Antes: Taleb propone un diseño estructural, no una disciplina cognitiva: buscar
  - Después: La lección propone, como lectura propia a partir de Taleb, un diseño estructural: buscar
  - Motivo: No consta que Taleb proponga un «diseño estructural» con personas y «acceso privilegiado»; lo suyo es buscar contraejemplos. La práctica concreta se marca como lectura de la app.

### Hallazgo 7 — DUDA (fondo-06-el-problema-de-la-confirmacion-por-que-busca)

Frase del informe: «Sapolsky (Compórtate): el sesgo de confirmación tiene base neurobiológica en el sistema de recompensa dopaminérgico —la evidencia confirmatoria activa el circuito de recompensa; la evidencia refutatoria activa el circuito de amenaza. Buscar la refutación requiere literalmente inhibir una respuesta de estrés, lo que explica por qué es tan difícil incluso cuando se entiende intelectualmente su valor.»

- **lecciones.conexion_cruzada** — lección «El Problema de la Confirmación — Por Qué Buscamos lo que ya Creemos» (`015b406e`)
  - Antes: Sapolsky (Compórtate): el sesgo de confirmación tiene base neurobiológica en el sistema de recompensa dopaminérgico —la evidencia confirmatoria activa el circuito de recompensa; la evidencia refutatoria activa el circuito de amenaza. Buscar la refutación requiere literalmente inhibir una respuesta de estrés, lo que explica por qué es tan difícil incluso cuando se entiende intelectualmente su valor.
  - Después: (se retira)
  - Motivo: Afirmación neurocientífica rotunda atribuida a Sapolsky que no se localiza en «Compórtate»; se retira.
- **lecciones.autores_relacionados** — lección «El Problema de la Confirmación — Por Qué Buscamos lo que ya Creemos» (`015b406e`)
  - Antes: , "Sapolsky"
  - Después: (se retira)
  - Motivo: Coherencia con la retirada de la frase sobre Sapolsky.
- **preguntas.explicacion** — pregunta: ¿Cómo exhibe el propio Taleb el sesgo de confirmación que critica? (`e2143a1e`, suelta)
  - Antes: —lo que es consistente con la afirmación de Sapolsky de que el sesgo tiene base neurobiológica que el conocimiento intelectual no elimina
  - Después: (se retira)
  - Motivo: Afirmación neurocientífica rotunda atribuida a Sapolsky que no se localiza en «Compórtate»; se retira.
  - Nota: Pregunta suelta del libro (sin leccion_id) que repite la atribución.

### Hallazgo 8 — DUDA (fondo-07-el-silencioso-reino-de-los-cementerios-el-se)

Frase del informe: «El ejemplo más poderoso de Taleb es el del trader exitoso. Imagina 10.000 traders que siguen una estrategia aleatoria. Por pura probabilidad estadística, tras diez años de mercados favorables, un subconjunto habrá tenido rendimientos extraordinarios. Ese subconjunto será entrevistado en medios, escribirá libros, dará conferencias sobre su metodología. Los 9.000 que quebraron no escribirán libros.»

- **lecciones.cuerpo** — lección «El Silencioso Reino de los Cementerios — El Sesgo de Supervivencia» (`4cf0c8eb`)
  - Antes: El ejemplo más poderoso de Taleb es el del trader exitoso.
  - Después: Un ejemplo poderoso, que Taleb plantea en otro de sus libros, es el del trader exitoso.
  - Motivo: El experimento de los 10.000 gestores es de «¿Existe la suerte?», no de El Cisne Negro, y «diez años» y «los 9.000 que quebraron» no proceden de la fuente.
- **lecciones.cuerpo** — lección «El Silencioso Reino de los Cementerios — El Sesgo de Supervivencia» (`4cf0c8eb`)
  - Antes: tras diez años de mercados favorables
  - Después: tras varios años de mercados favorables
  - Motivo: El experimento de los 10.000 gestores es de «¿Existe la suerte?», no de El Cisne Negro, y «diez años» y «los 9.000 que quebraron» no proceden de la fuente.
- **lecciones.cuerpo** — lección «El Silencioso Reino de los Cementerios — El Sesgo de Supervivencia» (`4cf0c8eb`)
  - Antes: Los 9.000 que quebraron no escribirán libros.
  - Después: Los que quebraron no escribirán libros.
  - Motivo: El experimento de los 10.000 gestores es de «¿Existe la suerte?», no de El Cisne Negro, y «diez años» y «los 9.000 que quebraron» no proceden de la fuente.
- **preguntas.explicacion** — pregunta: ¿Cómo ilustra el ejemplo del trader exitoso el sesgo de supervivencia? (`f34dff33`, lección `4cf0c8eb`)
  - Antes: el cementerio de los 9.000 que aplicaron
  - Después: el cementerio de los que aplicaron
  - Motivo: El experimento de los 10.000 gestores es de «¿Existe la suerte?», no de El Cisne Negro, y «diez años» y «los 9.000 que quebraron» no proceden de la fuente.
  - Nota: La opción correcta conserva «10.000 traders» como supuesto hipotético; sigue siendo coherente.

### Hallazgo 9 — DUDA (fondo-07-el-silencioso-reino-de-los-cementerios-el-se)

Frase del informe: «Taleb introduce el concepto de "los cementerios silenciosos" para describir uno de los sesgos más persistentes e invisibles del razonamiento humano: el sesgo de supervivencia.»

- **lecciones.cuerpo** — lección «El Silencioso Reino de los Cementerios — El Sesgo de Supervivencia» (`4cf0c8eb`)
  - Antes: Taleb introduce el concepto de "los cementerios silenciosos" para describir
  - Después: Taleb habla del problema de la evidencia silenciosa para describir
  - Motivo: El nombre del concepto en el libro es «el problema de la evidencia silenciosa» (cap. 8), no «los cementerios silenciosos».
  - Nota: El título de la lección, el nodo del mapa y el esquema usan «cementerios» como imagen sin presentarla como término de Taleb; no se tocan.
- **preguntas.texto** — pregunta: ¿Qué son los "cementerios silenciosos" de Taleb? (`f0888119`, lección `4cf0c8eb`)
  - Antes: ¿Qué son los "cementerios silenciosos" de Taleb?
  - Después: ¿Qué es la evidencia silenciosa de la que habla Taleb?
  - Motivo: El nombre del concepto en el libro es «el problema de la evidencia silenciosa» (cap. 8), no «los cementerios silenciosos».
  - Nota: La opción correcta (índice 3) sigue siendo coherente.
- **preguntas.explicacion** — pregunta: ¿Qué son los "cementerios silenciosos" de Taleb? (`f0888119`, lección `4cf0c8eb`)
  - Antes: Los cementerios silenciosos son todos los que no sobrevivieron
  - Después: La evidencia silenciosa son todos los que no sobrevivieron
  - Motivo: El nombre del concepto en el libro es «el problema de la evidencia silenciosa» (cap. 8), no «los cementerios silenciosos».

### Hallazgo 10 — DUDA (presentacion)

Frase del informe: «Fragilidad, Robustez y Antifrágil — El Espectro de la Respuesta al Desorden. Lo frágil se rompe con el desorden. Lo robusto resiste. Lo antifrágil mejora. La mayoría de los sistemas importantes son frágiles, y nadie lo sabe hasta que se rompen.»

- **mapas.nodos** — mapa del libro
  - Antes: "Del frágil al antifrágil"
  - Después: "Idea que desarrolla su libro posterior"
  - Motivo: «Antifrágil» es del libro de 2012; el mapa lo presentaba como una de las cinco ideas de El Cisne Negro.
  - Nota: El cuerpo de la lección 78fbffc1 ya advierte que el concepto «se desarrolla completamente en el libro posterior»; título y cita_memorable (idea de la app, no atribuible) no se tocan. Si el dueño prefiere no presentar la antifragilidad como idea de este libro en el vídeo, habría que excluir la lección de la presentación: eso es decisión suya.

## Las 48 Leyes del Poder

4 hallazgos · 5 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-04)

Frase del informe: «Un grupo de leyes que Greene llama leyes de la corte describe cómo operar en estructuras jerárquicas donde el poder se concentra en figuras de autoridad que son simultáneamente fuentes de oportunidad y de riesgo.»

- **lecciones.cuerpo** — lección «Leyes de la Corte: Navegar Jerarquías de Poder» (`12e55803`)
  - Antes: Un grupo de leyes que Greene llama leyes de la corte describe
  - Después: Un grupo de leyes que esta lección reúne como leyes de la corte describe
  - Motivo: Greene no agrupa las leyes ni llama a ningún grupo «leyes de la corte»; el agrupamiento es de la lección.
  - Nota: Título, esquema y mapa usan «leyes de la corte» como etiqueta sin decir que sea de Greene; no se tocan.

### Hallazgo 1 — ERROR (fondo-04)

Frase del informe: «La ley de no confiar completamente en nadie — usar a todos mientras te haces indispensable para los que mandan — es la más cínica del libro y también la que más desconfianza genera en lectores con valores relacionales fuertes.»

- **lecciones.cuerpo** — lección «Leyes de la Corte: Navegar Jerarquías de Poder» (`12e55803`)
  - Antes: La ley de no confiar completamente en nadie — usar a todos mientras te haces indispensable para los que mandan — es la más cínica del libro y también la que más desconfianza genera en lectores con valores relacionales fuertes. Greene la documenta
  - Después: Dos leyes distintas — no confiar demasiado en los amigos y aprender a utilizar a los enemigos (ley 2), y mantener a la gente dependiente de ti (ley 11) — resultan especialmente cínicas para lectores con valores relacionales fuertes. Greene las documenta
  - Motivo: Esa ley no existe: fusiona las leyes 2 y 11 con un enunciado que no es de Greene; «la más cínica del libro» no tiene fuente.

### Hallazgo 2 — DUDA (fondo-03)

Frase del informe: «La ley de actuar como si nada estuviera hecho — hacer que el trabajo difícil parezca fácil — conecta con la percepción de talento natural: el esfuerzo visible reduce el aura de maestría.»

- **lecciones.cuerpo** — lección «Leyes del Engaño: Ocultar las Intenciones» (`01b7d35f`)
  - Antes: La ley de actuar como si nada estuviera hecho — hacer que
  - Después: La ley de hacer que tus logros parezcan no requerir esfuerzo (ley 30) — hacer que
  - Motivo: El enunciado «actuar como si nada estuviera hecho» no corresponde a ninguna ley; es la ley 30.

### Hallazgo 3 — DUDA (fondo-03)

Frase del informe: «La ley de ocultar las intenciones no propone mentir como táctica general sino como gestión estratégica de la información: revelar los propios objetivos con demasiada antelación permite a los adversarios posicionarse en contra.»

- **lecciones.cuerpo** — lección «Leyes del Engaño: Ocultar las Intenciones» (`01b7d35f`)
  - Antes: La ley de ocultar las intenciones no propone mentir como táctica general sino como gestión estratégica de la información:
  - Después: La ley de ocultar las intenciones (ley 3) no se limita a callar: Greene recomienda también señuelos y cortinas de humo para despistar. Su lógica de fondo es la gestión estratégica de la información:
  - Motivo: La ley 3 prescribe engaño activo (señuelos, pistas falsas, cortinas de humo); presentarla como mera gestión de la información la suaviza. La frase sobre negociadores no tiene base localizable.
  - Nota: La pregunta suelta cdfc06c8 ya lleva este matiz en su explicación; no se toca.
- **lecciones.cuerpo** — lección «Leyes del Engaño: Ocultar las Intenciones» (`01b7d35f`)
  - Antes: Los negociadores y estrategas más efectivos que Greene documenta compartían información sobre sus métodos pero raramente sobre sus objetivos finales hasta tener ventaja suficiente para no importar.
  - Después: (se retira)
  - Motivo: La ley 3 prescribe engaño activo (señuelos, pistas falsas, cortinas de humo); presentarla como mera gestión de la información la suaviza. La frase sobre negociadores no tiene base localizable.

## Los 7 hábitos de la gente altamente efectiva

2 hallazgos · 2 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — DUDA (fondo-01)

Frase del informe: «Esto conecta con Frankl, cuya reflexión sobre la libertad interior ante circunstancias que no se eligen puede leerse, en una lectura propia, como un antecedente de la idea del espacio entre estímulo y respuesta.»

- **lecciones.conexion_cruzada** — lección «Proactividad: elegir la respuesta y centrarse en lo influenciable» (`7c5b8115`)
  - Antes: puede leerse, en una lectura propia, como un antecedente de la idea
  - Después: es el ejemplo en que el propio Covey apoya, dentro de este hábito, la idea
  - Motivo: La conexión con Frankl la hace el propio libro (Hábito 1), no la lección.

### Hallazgo 1 — DUDA (fondo-02)

Frase del informe: «el libro distingue entre ser eficiente haciendo las cosas bien y ser eficaz haciendo las cosas correctas»

- **lecciones.cuerpo** — lección «Empezar con el fin en mente: una misión personal como brújula» (`17b07cff`)
  - Antes: el libro distingue entre ser eficiente haciendo las cosas bien y ser eficaz haciendo las cosas correctas
  - Después: el libro distingue entre la gestión, que es hacer las cosas bien, y el liderazgo, que es hacer las cosas correctas
  - Motivo: La fórmula del Hábito 2 es gestión/liderazgo, no eficiente/eficaz.

## Mindset: The New Psychology of Success

1 hallazgos · 1 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — DUDA (fondo-02-elogiar-la-inteligencia-puede-salir-caro)

Frase del informe: «Tras resolver una tarea sencilla, a unos se les elogiaba por su inteligencia («qué listo eres») y a otros por su esfuerzo («te has esforzado mucho»).»

- **lecciones.cuerpo** — lección «Elogiar la inteligencia puede salir caro» (`c6de5266`)
  - Antes: Tras resolver una tarea sencilla,
  - Después: Tras resolver una primera tanda de problemas,
  - Motivo: La fuente principal no describe la primera tanda como «sencilla»; las fuentes no coinciden, así que se quita el calificativo.

## Never Split the Difference

2 hallazgos · 7 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — DUDA (libro)

Frase del informe: «Regla del 7-38-55. El poder del tono.»

- **diagramas.pie** — esquema de la lección «La Regla del 7-38-55 y el Poder del Tono» (`91d77357`)
  - Antes: "Mehrabian, adoptado por Voss, en situaciones emocionales."
  - Después: "Mehrabian, adoptado por Voss; no es una ley general de la comunicación."
  - Motivo: La regla 7-38-55 es una mala generalización conocida de Mehrabian; sin matiz fija un dato falso.
  - Nota: La autocorrección de la lección ya explica el límite; el cuerpo atribuye las cifras a Voss/Mehrabian «en situaciones emocionales». El nodo del mapa solo repite el título y no se toca.
- **lecciones.imagen_caption** — lección «La Regla del 7-38-55 y el Poder del Tono» (`91d77357`)
  - Antes: El tono de voz representa el 38% del impacto
  - Después: Según la regla que cita Voss, el tono de voz representa el 38% del impacto
  - Motivo: La regla 7-38-55 es una mala generalización conocida de Mehrabian; sin matiz fija un dato falso.
  - Nota: El pie de imagen daba la cifra como hecho.

### Hallazgo 1 — DUDA (fondo-02-mirroring-y-labeling-las-tecnicas-de-espejo)

Frase del informe: «El mirroring activa en el interlocutor el instinto de elaborar — cuando alguien repite tus palabras, experimentas el impulso neurológico de explicar, ampliar, clarificar.»

- **lecciones.cuerpo** — lección «Mirroring y Labeling: Las Técnicas de Espejo» (`bb382ec4`)
  - Antes: experimentas el impulso neurológico de explicar
  - Después: experimentas el impulso de explicar
  - Motivo: No hay evidencia neurocientífica citada para el mirroring ni para el efecto del «por qué»; en el libro son observaciones prácticas.
- **lecciones.cuerpo** — lección «Calibrated Questions: Preguntas que Transfieren Carga Cognitiva» (`b7da5f7a`)
  - Antes: enorme en la respuesta neurológica que activa
  - Después: enorme en la respuesta que provoca
  - Motivo: No hay evidencia neurocientífica citada para el mirroring ni para el efecto del «por qué»; en el libro son observaciones prácticas.
- **preguntas.texto** — pregunta: ¿Cuál es el mecanismo neurológico del mirroring según Voss? (`2a05216d`, suelta)
  - Antes: ¿Cuál es el mecanismo neurológico del mirroring según Voss?
  - Después: ¿Cuál es el mecanismo del mirroring según Voss?
  - Motivo: No hay evidencia neurocientífica citada para el mirroring ni para el efecto del «por qué»; en el libro son observaciones prácticas.
  - Nota: Pregunta suelta; la opción correcta (índice 2) sigue siendo coherente.
- **preguntas.explicacion** — pregunta: ¿Cuál es el mecanismo neurológico del mirroring según Voss? (`2a05216d`, suelta)
  - Antes: experimentas el impulso neurológico de ampliar
  - Después: experimentas el impulso de ampliar
  - Motivo: No hay evidencia neurocientífica citada para el mirroring ni para el efecto del «por qué»; en el libro son observaciones prácticas.
- **preguntas.explicacion** — pregunta: ¿Por qué Voss excluye el "por qué" de las preguntas calibradas? (`7171961d`, suelta)
  - Antes: La diferencia es neurológica antes que semántica:
  - Después: La diferencia está en la reacción que provoca, más que en el significado:
  - Motivo: No hay evidencia neurocientífica citada para el mirroring ni para el efecto del «por qué»; en el libro son observaciones prácticas.
  - Nota: Pregunta suelta.

## The Psychology of Money

8 hallazgos · 21 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-04)

Frase del informe: «Y dentro de ese 7%, un puñado diminuto (Apple, Amazon, Microsoft) explica la mayor parte de la rentabilidad total del índice.»

- **lecciones.cuerpo** — lección «La cola larga de la rentabilidad» (`641060c1`)
  - Antes: Y dentro de ese 7%, un puñado diminuto (Apple, Amazon, Microsoft) explica la mayor parte de la rentabilidad total del índice.
  - Después: Ese 7% explica prácticamente toda la rentabilidad del índice.
  - Motivo: Housel no dice que tres empresas dentro del 7 % expliquen la mayor parte; el dato que cita es que prácticamente toda la rentabilidad del índice viene de ese 7 %.
- **preguntas.explicacion** — pregunta: En el Russell 3000, ¿qué porcentaje aproximado de empresas genera rent… (`7b182f79`, lección `641060c1`)
  - Antes: Un puñado diminuto dentro de ese 7% explica la mayor parte del retorno total del índice
  - Después: Ese 7% explica prácticamente todo el retorno del índice
  - Motivo: Housel no dice que tres empresas dentro del 7 % expliquen la mayor parte; el dato que cita es que prácticamente toda la rentabilidad del índice viene de ese 7 %.
  - Nota: La opción correcta («Aproximadamente el 7%») no cambia.
- **diagramas.pie** — esquema de la lección «La cola larga de la rentabilidad» (`641060c1`)
  - Antes: "Un puñado de empresas explica la mayor parte de la rentabilidad del índice."
  - Después: "El 7 % de las empresas explica prácticamente toda la rentabilidad del índice."
  - Motivo: Housel no dice que tres empresas dentro del 7 % expliquen la mayor parte; el dato que cita es que prácticamente toda la rentabilidad del índice viene de ese 7 %.

### Hallazgo 1 — DUDA (fondo-04)

Frase del informe: «De ellas, el 40% pierde valor de forma permanente.»

- **lecciones.cuerpo** — lección «La cola larga de la rentabilidad» (`641060c1`)
  - Antes: De ellas, el 40% pierde valor de forma permanente.
  - Después: Según los datos que cita, el 40% de las que han pasado por él perdió la mayor parte de su valor y no lo recuperó.
  - Motivo: El dato no es que el 40 % «pierda valor» sin más: perdió la mayor parte de su valor (al menos el 70 %) y no lo recuperó. Se corrige sin añadir cifra.
- **preguntas.explicacion** — pregunta: En el Russell 3000, ¿qué porcentaje aproximado de empresas genera rent… (`7b182f79`, lección `641060c1`)
  - Antes: mientras que el 40% pierde valor permanentemente
  - Después: mientras que el 40% perdió la mayor parte de su valor y no lo recuperó
  - Motivo: El dato no es que el 40 % «pierda valor» sin más: perdió la mayor parte de su valor (al menos el 70 %) y no lo recuperó. Se corrige sin añadir cifra.
- **diagramas.datos** — esquema de la lección «La cola larga de la rentabilidad» (`641060c1`)
  - Antes: "pierde valor de forma permanente"
  - Después: "perdió la mayor parte de su valor y no lo recuperó"
  - Motivo: El dato no es que el 40 % «pierda valor» sin más: perdió la mayor parte de su valor (al menos el 70 %) y no lo recuperó. Se corrige sin añadir cifra.

### Hallazgo 2 — DUDA (fondo-04)

Frase del informe: «Porque si 7 de cada 10 inversiones son mediocres, el inversor se siente incompetente incluso cuando su estrategia es óptima.»

- **lecciones.detalles** — lección «La cola larga de la rentabilidad» (`641060c1`)
  - Antes: si 7 de cada 10 inversiones son mediocres
  - Después: si la mayoría de las inversiones son mediocres
  - Motivo: «7 de cada 10» no procede del libro ni de los datos de la lección y se confunde con el 7 %.
- **preguntas.opciones** — pregunta: ¿Por qué la ley de potencias en los retornos genera una ilusión psicol… (`ca22a4ea`, lección `641060c1`)
  - Antes: Porque si 7 de cada 10 inversiones son mediocres
  - Después: Porque si la mayoría de las inversiones son mediocres
  - Motivo: «7 de cada 10» no procede del libro ni de los datos de la lección y se confunde con el 7 %.
  - Nota: Es la opción correcta (índice 3); sigue siendo coherente.

### Hallazgo 3 — ERROR (fondo-05)

Frase del informe: «Además, la investigación de Kahneman muestra que el efecto del ingreso sobre el bienestar tiene un techo (aproximadamente 75.000 USD en su estudio original, ajustado por inflación) — por encima del cual más dinero no compra más felicidad, pero por debajo del cual menos dinero sí genera sufrimiento real.»

- **lecciones.autocorreccion** — lección «La libertad como el mayor dividendo del dinero» (`75c18230`)
  - Antes: Además, la investigación de Kahneman muestra que el efecto del ingreso sobre el bienestar tiene un techo (aproximadamente 75.000 USD en su estudio original, ajustado por inflación) — por encima del cual más dinero no compra más felicidad, pero por debajo del cual menos dinero sí genera sufrimiento real.
  - Después: Además, la investigación de Kahneman indica que con ingresos bajos la falta de dinero genera sufrimiento real; el techo que su estudio original encontró solo para el bienestar emocional diario lo matizó él mismo después: para la mayoría de la gente, el bienestar sigue subiendo con el ingreso.
  - Motivo: El estudio de 2010 solo halló meseta en el bienestar emocional (no en la satisfacción vital), el propio Kahneman lo corrigió en 2023 y 75.000 USD no era una cifra ajustada por inflación; se quita la cifra.

### Hallazgo 4 — DUDA (fondo-05)

Frase del informe: «Las personas con altos ingresos pero sin control sobre su agenda reportan niveles de estrés y satisfacción similares a personas con ingresos mucho menores.»

- **lecciones.cuerpo** — lección «La libertad como el mayor dividendo del dinero» (`75c18230`)
  - Antes: El mecanismo psicológico subyacente está documentado por la investigación en bienestar subjetivo: el factor que más consistentemente predice la felicidad reportada no es el ingreso absoluto sino el sentido de autonomía y control. Las personas con altos ingresos pero sin control sobre su agenda reportan niveles de estrés y satisfacción similares a personas con ingresos mucho menores.
  - Después: Housel se apoya en investigación sobre bienestar según la cual la sensación de controlar la propia vida predice la felicidad mejor que las condiciones objetivas de vida.
  - Motivo: No hay en el libro una comparación de estrés entre rentas altas sin control y rentas bajas; Housel se apoya en investigación (Campbell) sobre la sensación de control como predictor del bienestar.
- **lecciones.detalles** — lección «La libertad como el mayor dividendo del dinero» (`75c18230`)
  - Antes: La investigación en bienestar muestra que la autonomía percibida es el predictor más robusto de satisfacción vital, por encima del ingreso absoluto.
  - Después: Según la investigación que cita Housel, la sensación de controlar la propia vida predice el bienestar mejor que las condiciones objetivas de vida.
  - Motivo: No hay en el libro una comparación de estrés entre rentas altas sin control y rentas bajas; Housel se apoya en investigación (Campbell) sobre la sensación de control como predictor del bienestar.
- **preguntas.explicacion** — pregunta: Según Housel, ¿cuál es el mayor retorno que el dinero puede comprar? (`4328aa54`, lección `75c18230`)
  - Antes: La investigación en bienestar confirma que la autonomía percibida es el predictor más robusto de satisfacción vital, por encima del ingreso absoluto.
  - Después: Según la investigación que cita Housel, la sensación de controlar la propia vida predice el bienestar mejor que las condiciones objetivas de vida.
  - Motivo: No hay en el libro una comparación de estrés entre rentas altas sin control y rentas bajas; Housel se apoya en investigación (Campbell) sobre la sensación de control como predictor del bienestar.

### Hallazgo 5 — DUDA (fondo-05)

Frase del informe: «el flow — la experiencia óptima — requiere autonomía en la elección de actividades, confirmando que el control sobre el tiempo no es solo un lujo sino una condición necesaria para el rendimiento psicológico óptimo.»

- **lecciones.conexion_cruzada** — lección «La libertad como el mayor dividendo del dinero» (`75c18230`)
  - Antes: Mihaly Csikszentmihalyi (Fluir) complementa desde la psicología: el flow — la experiencia óptima — requiere autonomía en la elección de actividades, confirmando que el control sobre el tiempo no es solo un lujo sino una condición necesaria para el rendimiento psicológico óptimo.
  - Después: (se retira)
  - Motivo: La autonomía no es condición del flujo según Csikszentmihalyi (metas claras, feedback, equilibrio reto-habilidad); se retira la frase.
- **lecciones.autores_relacionados** — lección «La libertad como el mayor dividendo del dinero» (`75c18230`)
  - Antes: "Mihaly Csikszentmihalyi",
  - Después: (se retira)
  - Motivo: Coherencia con la retirada de la frase sobre Fluir.

### Hallazgo 6 — DUDA (fondo-03)

Frase del informe: «¿Qué es la "asimetría narrativa" que Housel identifica respecto al éxito y el fracaso?»

- **lecciones.cuerpo** — lección «Suerte, riesgo y la ilusión de control» (`3b6f775d`)
  - Antes: El mecanismo que Housel identifica es la asimetría narrativa:
  - Después: El mecanismo que Housel identifica es lo que aquí llamamos asimetría narrativa:
  - Motivo: «Asimetría narrativa» no es un término de Housel; es una etiqueta de la lección (la idea sí es suya).
- **preguntas.texto** — pregunta: ¿Qué es la "asimetría narrativa" que Housel identifica respecto al éxi… (`6c34361d`, lección `3b6f775d`)
  - Antes: ¿Qué es la "asimetría narrativa" que Housel identifica respecto al éxito y el fracaso?
  - Después: ¿Qué es lo que esta lección llama asimetría narrativa, a partir de Housel, respecto al éxito y el fracaso?
  - Motivo: «Asimetría narrativa» no es un término de Housel; es una etiqueta de la lección (la idea sí es suya).
  - Nota: La opción correcta (índice 1) sigue siendo coherente.

### Hallazgo 7 — DUDA (fondo-07)

Frase del informe: «¿Por qué Housel argumenta que el ahorro sin objetivo definido es superior al ahorro planificado por metas?»

- **preguntas.texto** — pregunta: ¿Por qué Housel argumenta que el ahorro sin objetivo definido es super… (`3672335f`, lección `4fc01613`)
  - Antes: ¿Por qué Housel argumenta que el ahorro sin objetivo definido es superior al ahorro planificado por metas?
  - Después: ¿Por qué Housel defiende que también merece la pena ahorrar sin un objetivo definido?
  - Motivo: Housel dice que no hace falta un motivo concreto para ahorrar; no sostiene que el ahorro sin destino sea «superior» al ahorro por metas ni que «desafíe la ortodoxia». El ejemplo de los 50.000 euros no es del libro.
  - Nota: La opción correcta (índice 3) sigue siendo coherente.
- **lecciones.cuerpo** — lección «Ahorro sin motivo específico» (`4fc01613`)
  - Antes: Housel desafía la ortodoxia financiera que insiste en ahorrar con un objetivo definido: para la jubilación, para una casa, para la educación de los hijos. Su argumento es que el ahorro más valioso es el que se hace sin destino asignado
  - Después: Housel sostiene que no hace falta un objetivo definido para ahorrar. Ahorrar para la jubilación, para una casa o para la educación de los hijos está bien, pero su argumento es que uno de los ahorros más valiosos es el que se hace sin destino asignado
  - Motivo: Housel dice que no hace falta un motivo concreto para ahorrar; no sostiene que el ahorro sin destino sea «superior» al ahorro por metas ni que «desafíe la ortodoxia». El ejemplo de los 50.000 euros no es del libro.
- **lecciones.cuerpo** — lección «Ahorro sin motivo específico» (`4fc01613`)
  - Antes: La persona que tiene 50.000 euros sin asignar está mejor posicionada
  - Después: Un ejemplo nuestro: la persona que tiene 50.000 euros sin asignar está mejor posicionada
  - Motivo: Housel dice que no hace falta un motivo concreto para ahorrar; no sostiene que el ahorro sin destino sea «superior» al ahorro por metas ni que «desafíe la ortodoxia». El ejemplo de los 50.000 euros no es del libro.
- **lecciones.detalles** — lección «Ahorro sin motivo específico» (`4fc01613`)
  - Antes: El ahorro más valioso es el que no tiene destino asignado.
  - Después: Según Housel, uno de los ahorros más valiosos es el que no tiene destino asignado.
  - Motivo: Housel dice que no hace falta un motivo concreto para ahorrar; no sostiene que el ahorro sin destino sea «superior» al ahorro por metas ni que «desafíe la ortodoxia». El ejemplo de los 50.000 euros no es del libro.
- **diagramas.pie** — esquema de la lección «Ahorro sin motivo específico» (`4fc01613`)
  - Antes: "Housel desafía la ortodoxia financiera."
  - Después: "Housel: no hace falta un motivo concreto para ahorrar."
  - Motivo: Housel dice que no hace falta un motivo concreto para ahorrar; no sostiene que el ahorro sin destino sea «superior» al ahorro por metas ni que «desafíe la ortodoxia». El ejemplo de los 50.000 euros no es del libro.

## The Selfish Gene

1 hallazgos · 2 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — DUDA (fondo-06-los-memes-replicadores-culturales)

Frase del informe: «La idea fue desarrollada por Susan Blackmore y Daniel Dennett, y criticada por Dan Sperber y otros, que prefieren hablar de atractores cognitivos.»

- **lecciones.cuerpo** — lección «Los memes: replicadores culturales» (`9accba07`)
  - Antes: que prefieren hablar de atractores cognitivos
  - Después: que prefieren hablar de atractores culturales
  - Motivo: El término de Sperber es «atractores culturales», no «cognitivos».
- **preguntas.explicacion** — pregunta: ¿Qué crítica se hace a la memética? (`fddf1ef5`, lección `9accba07`)
  - Antes: atractores cognitivos
  - Después: atractores culturales
  - Motivo: El término de Sperber es «atractores culturales», no «cognitivos».

## The Structure of Scientific Revolutions

9 hallazgos · 11 cambios · 1 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-02)

Frase del informe: «La ciencia normal de Kuhn conecta directamente con la distinción de Kahneman entre dominios amables y dominios perversos (Thinking, Fast and Slow, Lección 9): la ciencia normal opera en un dominio amable — los problemas tienen solución, el feedback es claro, la experiencia produce expertise genuina.»

- **lecciones.conexion_cruzada** — lección «Ciencia Normal: El Motor Productivo del Pensamiento Convergente» (`1cc7a604`)
  - Antes: con la distinción de Kahneman entre dominios amables y dominios perversos (Thinking, Fast and Slow, Lección 9)
  - Después: con la distinción de Hogarth entre dominios amables y dominios perversos, cercana a lo que Kahneman plantea sobre la intuición experta (Thinking, Fast and Slow, Lección 9)
  - Motivo: La distinción amable/perverso (kind/wicked) es de Robin Hogarth, no de Kahneman.
  - Nota: Conviene revisar aparte si la lección 9 de Thinking, Fast and Slow de la biblioteca repite la atribución (fuera de este lote).

### Hallazgo 1 — DUDA (presentacion)

Frase del informe: «Las revoluciones científicas no se completan cuando los defensores del viejo paradigma se convencen. Se completan cuando se jubilan.»

- **lecciones.cita_memorable** — lección «La Estructura de las Revoluciones: El Ciclo Normal-Crisis-Revolución-Normal» (`70b3dd9a`)
  - Antes: Se completan cuando se jubilan.
  - Después: A menudo se completan cuando una nueva generación los releva.
  - Motivo: Es una paráfrasis del principio de Planck que Kuhn cita y matiza (Planck habla de morir, no de jubilarse); se suaviza sin atribuirla.
  - Nota: cita_memorable es idea de la app: sigue sin comillas ni atribución.

### Hallazgo 2 — DUDA (presentacion)

Frase del informe: «No puedo evitar la impresión de que la ciencia no se dirige hacia nada — que evoluciona desde lo que la comunidad científica conoce, no hacia lo que la naturaleza es.»

- **lecciones.cita_memorable** — lección «El Progreso Científico: ¿Acumulación Hacia la Verdad o Evolución Sin Dirección?» (`e35b4abe`)
  - Antes: No puedo evitar la impresión de que la ciencia no se dirige hacia nada — que evoluciona
  - Después: La ciencia no se dirige hacia nada: evoluciona
  - Motivo: Frase en primera persona que suena a cita de Kuhn y no se localiza en el libro; se despersonaliza para que quede como idea de la app.
  - Nota: La idea (evolución «desde» y no «hacia») sí es de Kuhn; el vídeo la presenta bajo el título de la lección y el nombre del libro.

### Hallazgo 3 — DUDA (presentacion)

Frase del informe: «Lo que un paradigma hace mejor es indicar a los científicos qué problemas resolver. Lo que hace peor es dejarles ver los problemas que no puede resolver.»

- **anotar** — Es una síntesis de la lección, no una cita; cita_memorable se lee sin comillas ni atribución, así que el texto no necesita cambio.
  - Nota: El riesgo señalado nace de que en este libro otras cita_memorable sí son frases literales de Kuhn y en la presentación van en la misma serie; eso es cosa del montaje, no del texto.

### Hallazgo 4 — DUDA (fondo-01)

Frase del informe: «El paradigma newtoniano no es solo las tres leyes del movimiento — es la creencia de que el universo es determinista, que las causas son locales y mecánicas, que la matemática es el lenguaje natural de la realidad, y que la predicción cuantitativa es el criterio supremo de éxito científico.»

- **lecciones.cuerpo** — lección «El Paradigma: La Lente Invisible que Determina lo que Puedes Ver» (`a853c9d0`)
  - Antes: que el universo es determinista, que las causas son locales y mecánicas, que la matemática
  - Después: que el universo es determinista, que la matemática
  - Motivo: «Causas locales y mecánicas» describe el paradigma cartesiano, no el newtoniano (la gravedad es acción a distancia, y Kuhn usa ese caso).

### Hallazgo 5 — DUDA (fondo-04)

Frase del informe: «Las revoluciones que Kuhn documenta como casos paradigmáticos son la revolución copernicana (de geocentrismo a heliocentrismo), la revolución de Lavoisier (de flogisto a oxígeno), la revolución darwiniana (de diseño a selección natural), la revolución einsteiniana (de mecánica newtoniana a relatividad), y la revolución cuántica (de determinismo a probabilismo).»

- **lecciones.cuerpo** — lección «La Revolución Científica: Cambio de Mundo, No Solo de Teoría» (`d886dbdb`)
  - Antes: Las revoluciones que Kuhn documenta como casos paradigmáticos son la revolución copernicana (de geocentrismo a heliocentrismo), la revolución de Lavoisier (de flogisto a oxígeno), la revolución darwiniana (de diseño a selección natural), la revolución einsteiniana (de mecánica newtoniana a relatividad), y la revolución cuántica (de determinismo a probabilismo).
  - Después: Las revoluciones que Kuhn toma como casos principales son las asociadas a Copérnico (de geocentrismo a heliocentrismo), Newton, Lavoisier (de flogisto a oxígeno) y Einstein (de mecánica newtoniana a relatividad).
  - Motivo: La lista no coincide con el libro: los casos principales de Kuhn son Copérnico, Newton, Lavoisier y Einstein; Darwin es analogía final y la cuántica se menciona de pasada. «Especie» no es uno de sus ejemplos.
- **lecciones.cuerpo** — lección «La Revolución Científica: Cambio de Mundo, No Solo de Teoría» (`d886dbdb`)
  - Antes: (masa, elemento, especie)
  - Después: (masa, elemento)
  - Motivo: La lista no coincide con el libro: los casos principales de Kuhn son Copérnico, Newton, Lavoisier y Einstein; Darwin es analogía final y la cuántica se menciona de pasada. «Especie» no es uno de sus ejemplos.
  - Nota: La lección 619f197b (no señalada en el informe) también usa «la especie en el fijismo… en el darwinismo» como ejemplo, sin atribuirlo expresamente a Kuhn; queda para revisión del dueño.

### Hallazgo 6 — DUDA (fondo-04)

Frase del informe: «Deutsch (El Comienzo del Infinito) se opone directamente: para Deutsch, las revoluciones científicas son progreso real hacia la verdad, no cambios de Gestalt equivalentes — la relatividad es objetivamente mejor que Newton porque tiene mayor contenido explicativo.»

- **lecciones.conexion_cruzada** — lección «La Revolución Científica: Cambio de Mundo, No Solo de Teoría» (`d886dbdb`)
  - Antes: Deutsch (El Comienzo del Infinito) se opone directamente:
  - Después: Deutsch se opone directamente:
  - Motivo: La crítica explícita de Deutsch a Kuhn está en La estructura de la realidad, no confirmada en El comienzo del infinito; se quita el título.

### Hallazgo 7 — DUDA (fondo-01)

Frase del informe: «Pero la ambigüedad nunca se resolvió completamente, y algunos filósofos de la ciencia (Lakatos, Laudan) argumentaron que el concepto era demasiado vago para hacer trabajo filosófico preciso.»

- **lecciones.autocorreccion** — lección «El Paradigma: La Lente Invisible que Determina lo que Puedes Ver» (`a853c9d0`)
  - Antes: algunos filósofos de la ciencia (Lakatos, Laudan) argumentaron
  - Después: algunos filósofos de la ciencia argumentaron
  - Motivo: La crítica por vaguedad es de Shapere y Masterman; Lakatos y Laudan objetaron otras cosas. Se quitan los nombres.

### Hallazgo 8 — DUDA (fondo-01)

Frase del informe: «McGilchrist (The Master and His Emissary) argumenta que la dominancia del hemisferio izquierdo en la modernidad es un paradigma en el sentido kuhniano: un modo de atención que se ha naturalizado hasta parecer la única forma legítima de conocer.»

- **lecciones.conexion_cruzada** — lección «El Paradigma: La Lente Invisible que Determina lo que Puedes Ver» (`a853c9d0`)
  - Antes: McGilchrist (The Master and His Emissary) argumenta que la dominancia del hemisferio izquierdo en la modernidad es un paradigma en el sentido kuhniano:
  - Después: Lectura nuestra: la dominancia del hemisferio izquierdo en la modernidad que describe McGilchrist (The Master and His Emissary) puede leerse como un paradigma en el sentido kuhniano:
  - Motivo: Se atribuye a McGilchrist (y a Taleb) un argumento en términos kuhnianos que es lectura de la lección.
- **lecciones.conexion_cruzada** — lección «El Paradigma: La Lente Invisible que Determina lo que Puedes Ver» (`a853c9d0`)
  - Antes: su obra es un intento de precipitar una revolución kuhniana
  - Después: su obra puede leerse como un intento de precipitar una revolución kuhniana
  - Motivo: Se atribuye a McGilchrist (y a Taleb) un argumento en términos kuhnianos que es lectura de la lección.
- **lecciones.conexion_cruzada** — lección «La Revolución Científica: Cambio de Mundo, No Solo de Teoría» (`d886dbdb`)
  - Antes: El cambio de paradigma kuhniano es, en el marco de McGilchrist, un cambio en cuál hemisferio domina la percepción de la comunidad.
  - Después: Lectura nuestra: el cambio de paradigma kuhniano podría verse, en el marco de McGilchrist, como un cambio en qué hemisferio domina la percepción de la comunidad.
  - Motivo: Se atribuye a McGilchrist (y a Taleb) un argumento en términos kuhnianos que es lectura de la lección.

## Thinking in Systems

7 hallazgos · 18 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-08)

Frase del informe: «Meadows introduce el concepto de que los sistemas tienen fronteras naturales determinadas por la estructura de sus bucles de retroalimentación más importantes.»

- **lecciones.cuerpo** — lección «El Problema de las Fronteras del Sistema» (`4cb8bf9c`)
  - Antes: Meadows introduce el concepto de que los sistemas tienen fronteras naturales determinadas por la estructura de sus bucles de retroalimentación más importantes. Un sistema con un bucle
  - Después: Meadows sostiene que los sistemas no tienen fronteras naturales: el mundo es un continuo y dónde trazar la frontera depende del propósito del análisis. Lectura nuestra: un sistema con un bucle
  - Motivo: Meadows sostiene lo contrario: no hay fronteras naturales; el mundo es un continuo y dónde trazar la frontera depende del propósito. La regla de la «señal» tampoco es suya.
  - Nota: El resto del párrafo (bucle que cruza la frontera, señal de predicciones sesgadas) queda bajo «Lectura nuestra». La pregunta suelta 2e471cd7 plantea esa señal sin atribuirla a Meadows; no se toca.
- **lecciones.autocorreccion** — lección «El Problema de las Fronteras del Sistema» (`4cb8bf9c`)
  - Antes: Meadows no resuelve el problema que identifica: si las fronteras correctas son las que incluyen todos los bucles relevantes, el sistema completo del mundo es siempre el modelo correcto
  - Después: Meadows no resuelve del todo el problema que identifica: si hubiera que incluir todos los bucles relevantes, el sistema completo del mundo sería siempre el modelo correcto
  - Motivo: Meadows sostiene lo contrario: no hay fronteras naturales; el mundo es un continuo y dónde trazar la frontera depende del propósito. La regla de la «señal» tampoco es suya.
  - Nota: El matiz dependía de la atribución falsa; con estos dos retoques queda coherente con el cuerpo corregido, pero conviene que el dueño lo relea.
- **lecciones.autocorreccion** — lección «El Problema de las Fronteras del Sistema» (`4cb8bf9c`)
  - Antes: Meadows ofrece el diagnóstico del problema pero no criterios operativos para saber
  - Después: Meadows ofrece el diagnóstico y un criterio general —el propósito del análisis—, pero no reglas operativas para saber
  - Motivo: Meadows sostiene lo contrario: no hay fronteras naturales; el mundo es un continuo y dónde trazar la frontera depende del propósito. La regla de la «señal» tampoco es suya.
- **preguntas.explicacion** — pregunta: ¿Qué limitación fundamental no resuelve Meadows sobre el problema de l… (`d08d6315`, suelta)
  - Antes: Meadows identifica correctamente el problema pero la solución práctica ("expande la frontera hasta incluir todos los bucles relevantes") lleva al absurdo de modelar todo el sistema mundial.
  - Después: Meadows identifica correctamente el problema y da un criterio general (el propósito del análisis), pero no reglas operativas: llevar al límite la idea de incluir todos los bucles relevantes conduciría al absurdo de modelar todo el sistema mundial.
  - Motivo: Meadows sostiene lo contrario: no hay fronteras naturales; el mundo es un continuo y dónde trazar la frontera depende del propósito. La regla de la «señal» tampoco es suya.
  - Nota: Pregunta suelta. Atribuía a Meadows, entre comillas, una solución que no es suya. La opción correcta (índice 2, «no proporciona criterios operativos…») sigue siendo defendible tras el cambio, aunque más débil: que el dueño decida si la mantiene.

### Hallazgo 1 — DUDA (fondo-08)

Frase del informe: «La elección de fronteras es el acto de modelado más importante y más silencioso — y Meadows argumenta que la mayoría de fallos de comprensión sistémica provienen de fronteras mal trazadas.»

- **lecciones.cuerpo** — lección «El Problema de las Fronteras del Sistema» (`4cb8bf9c`)
  - Antes: es el acto de modelado más importante y más silencioso — y Meadows argumenta que la mayoría de fallos de comprensión sistémica provienen de fronteras mal trazadas
  - Después: es uno de los actos de modelado más importantes y más silenciosos — y Meadows señala las fronteras mal trazadas como una de las razones por las que los sistemas nos sorprenden
  - Motivo: No consta en el libro que «la mayoría» de los fallos venga de las fronteras ni que sea «el acto de modelado más importante»; Meadows las trata como una entre varias fuentes de sorpresa.
- **diagramas.pie** — esquema de la lección «El Problema de las Fronteras del Sistema» (`4cb8bf9c`)
  - Antes: "Meadows: el acto de modelado más importante y más silencioso."
  - Después: "Lo que queda fuera del modelo sigue afectando al sistema real."
  - Motivo: No consta en el libro que «la mayoría» de los fallos venga de las fronteras ni que sea «el acto de modelado más importante»; Meadows las trata como una entre varias fuentes de sorpresa.
  - Nota: El nuevo pie reutiliza el pie de imagen de la propia lección.

### Hallazgo 2 — DUDA (fondo-03)

Frase del informe: «Un solo bucle. Un patrón de comportamiento. Lineal y predecible.»

- **diagramas.datos** — esquema de la lección «Dominancia de Bucles y Comportamiento No Lineal» (`218d9ac1`)
  - Antes: "Lineal y predecible"
  - Después: "Más predecible"
  - Motivo: Un solo bucle no da comportamiento lineal (reforzador: exponencial; compensador: búsqueda de meta).

### Hallazgo 3 — DUDA (fondo-03)

Frase del informe: «Taleb (El Cisne Negro) describe los cambios de dominancia de bucles como el mecanismo generador de Cisnes Negros: los sistemas que han estado en un régimen estable durante mucho tiempo acumulan fragilidad invisible hasta el cambio de dominancia, que produce el evento extremo que los modelos basados en el comportamiento pasado no podían predecir.»

- **lecciones.conexion_cruzada** — lección «Dominancia de Bucles y Comportamiento No Lineal» (`218d9ac1`)
  - Antes: Taleb (El Cisne Negro) describe los cambios de dominancia de bucles como el mecanismo generador de Cisnes Negros:
  - Después: Lectura nuestra: los cambios de dominancia de bucles pueden leerse como un mecanismo generador de los Cisnes Negros de Taleb:
  - Motivo: Taleb no habla de «dominancia de bucles» ni propone ese mecanismo; el puente es de la lección.
  - Nota: La pregunta suelta e83c5769 compara ambas ideas sin atribuir el mecanismo a Taleb; no se toca.

### Hallazgo 4 — DUDA (fondo-09)

Frase del informe: «La trampa de la adicción de Meadows es estructuralmente idéntica al concepto de escalada del compromiso que Kahneman documenta — ambos describen mecanismos donde las inversiones pasadas distorsionan las decisiones presentes creando dependencia.»

- **lecciones.conexion_cruzada** — lección «Trampas Sistémicas: Cómo los Sistemas Producen sus Propios Problemas» (`5e7662c2`)
  - Antes: La trampa de la adicción de Meadows es estructuralmente idéntica al concepto de escalada del compromiso que Kahneman documenta — ambos describen mecanismos donde las inversiones pasadas distorsionan las decisiones presentes creando dependencia.
  - Después: (se retira)
  - Motivo: La escalada del compromiso es de Staw, no de Kahneman, y no es la misma estructura que la trampa de adicción; se retira la frase.

### Hallazgo 5 — DUDA (fondo-09)

Frase del informe: «La trampa de la deriva hacia bajo rendimiento conecta con el fragilismo de Taleb: la eliminación gradual del estrés moderado (el estándar exigente) produce deterioro sistémico que no se detecta hasta que el sistema falla ante un estrés que antes habría absorbido.»

- **lecciones.conexion_cruzada** — lección «Trampas Sistémicas: Cómo los Sistemas Producen sus Propios Problemas» (`5e7662c2`)
  - Antes: La trampa de la deriva hacia bajo rendimiento conecta con el fragilismo de Taleb:
  - Después: Lectura nuestra: la trampa de la deriva hacia bajo rendimiento puede leerse junto a la tesis de Taleb de que privar a un sistema de estresores lo fragiliza:
  - Motivo: «Fragilismo» no es un concepto de Taleb (su término es «fragilista»); equipararlo a las trampas de Meadows es lectura de la lección.
- **preguntas.texto** — pregunta: ¿Cuál es la conexión entre la trampa de la adicción de Meadows y el fr… (`39a951e1`, suelta)
  - Antes: y el fragilismo de Taleb?
  - Después: y la fragilización de la que habla Taleb?
  - Motivo: «Fragilismo» no es un concepto de Taleb (su término es «fragilista»); equipararlo a las trampas de Meadows es lectura de la lección.
  - Nota: Pregunta suelta; la opción correcta (índice 1) sigue siendo coherente.
- **preguntas.explicacion** — pregunta: ¿Cuál es la conexión entre la trampa de la adicción de Meadows y el fr… (`39a951e1`, suelta)
  - Antes: La isomorfía estructural es completa: el fragilismo suprime el estrés moderado
  - Después: La semejanza es de estructura y es lectura nuestra: la intervención que critica Taleb suprime el estrés moderado
  - Motivo: «Fragilismo» no es un concepto de Taleb (su término es «fragilista»); equipararlo a las trampas de Meadows es lectura de la lección.
- **preguntas.explicacion** — pregunta: ¿Cuál es la conexión entre la trampa de la adicción de Meadows y el fr… (`39a951e1`, suelta)
  - Antes: Son el mismo patrón sistémico en dominios distintos.
  - Después: Son patrones parecidos en dominios distintos.
  - Motivo: «Fragilismo» no es un concepto de Taleb (su término es «fragilista»); equipararlo a las trampas de Meadows es lectura de la lección.

### Hallazgo 6 — DUDA (fondo-01)

Frase del informe: «La diferencia entre un sistema frágil y uno antifrágil frecuentemente es simplemente el nivel de sus stocks de reserva — Taleb lo llama optionalidad; Meadows lo llama resiliencia.»

- **lecciones.conexion_cruzada** — lección «Stocks y Flows: La Anatomía Básica de un Sistema» (`84e35f90`)
  - Antes: los stocks actúan como buffers de antifragilidad
  - Después: los stocks actúan como buffers frente a la fragilidad
  - Motivo: Taleb llama «redundancia» a las reservas (la opcionalidad es otra cosa) y distingue robusto de antifrágil: unas reservas dan robustez, no antifragilidad.
- **lecciones.conexion_cruzada** — lección «Stocks y Flows: La Anatomía Básica de un Sistema» (`84e35f90`)
  - Antes: La diferencia entre un sistema frágil y uno antifrágil frecuentemente es simplemente el nivel de sus stocks de reserva — Taleb lo llama optionalidad; Meadows lo llama resiliencia.
  - Después: La diferencia entre un sistema frágil y uno robusto frecuentemente está en el nivel de sus stocks de reserva — lo que Taleb llama redundancia.
  - Motivo: Taleb llama «redundancia» a las reservas (la opcionalidad es otra cosa) y distingue robusto de antifrágil: unas reservas dan robustez, no antifragilidad.
- **preguntas.texto** — pregunta: ¿Cómo conecta la inercia de los stocks con el concepto de antifragilid… (`eadeb5f7`, suelta)
  - Antes: con el concepto de antifragilidad de Taleb?
  - Después: con la redundancia de la que habla Taleb?
  - Motivo: Taleb llama «redundancia» a las reservas (la opcionalidad es otra cosa) y distingue robusto de antifrágil: unas reservas dan robustez, no antifragilidad.
  - Nota: Pregunta suelta.
- **preguntas.opciones** — pregunta: ¿Cómo conecta la inercia de los stocks con el concepto de antifragilid… (`eadeb5f7`, suelta)
  - Antes: lo que es la base estructural de la resiliencia y la antifragilidad
  - Después: lo que es la base estructural de la robustez
  - Motivo: Taleb llama «redundancia» a las reservas (la opcionalidad es otra cosa) y distingue robusto de antifrágil: unas reservas dan robustez, no antifragilidad.
  - Nota: Es la opción correcta (índice 3); sigue siendo coherente.
- **preguntas.explicacion** — pregunta: ¿Cómo conecta la inercia de los stocks con el concepto de antifragilid… (`eadeb5f7`, suelta)
  - Antes: La optionalidad de Taleb y los stocks de Meadows
  - Después: La redundancia de Taleb y los stocks de Meadows
  - Motivo: Taleb llama «redundancia» a las reservas (la opcionalidad es otra cosa) y distingue robusto de antifrágil: unas reservas dan robustez, no antifragilidad.

## Why We Sleep

9 hallazgos · 18 cambios · 0 anotar · 0 decisión del dueño

### Hallazgo 0 — ERROR (fondo-01-el-sueno-no-es-pasivo-es-el-proceso-activo-m)

Frase del informe: «Durante la vigilia, las células gliales se contraen y el fluido cefalorraquídeo tiene acceso limitado al espacio intersticial del cerebro. Durante el sueño profundo, esas células se contraen más de un 60%, abriendo canales por los que el fluido fluye activamente, arrastrando los residuos metabólicos acumulados durante la vigilia.»

- **lecciones.cuerpo** — lección «El sueño no es pasivo — es el proceso activo más importante del cerebro» (`97dacd71`)
  - Antes: Durante la vigilia, las células gliales se contraen y el fluido cefalorraquídeo tiene acceso limitado al espacio intersticial del cerebro. Durante el sueño profundo, esas células se contraen más de un 60%, abriendo canales
  - Después: Durante la vigilia, el fluido cefalorraquídeo tiene acceso limitado al espacio intersticial del cerebro. Durante el sueño profundo, según el estudio con ratones en que se apoya Walker, ese espacio se amplía de forma notable, abriendo canales
  - Motivo: En vigilia las células no «se contraen», y el estudio (ratones) midió que el espacio intersticial aumenta ~60 %, no que las células se encojan «más de un 60 %». Se corrige sin cifra.
- **preguntas.explicacion** — pregunta: ¿Qué es el sistema glinfático y por qué solo funciona durante el sueño… (`187ed3eb`, suelta)
  - Antes: las células gliales se contraen hasta un 60%, ampliando los espacios intercelulares y permitiendo
  - Después: el espacio entre las células se amplía de forma notable (dato obtenido en ratones), lo que permite
  - Motivo: En vigilia las células no «se contraen», y el estudio (ratones) midió que el espacio intersticial aumenta ~60 %, no que las células se encojan «más de un 60 %». Se corrige sin cifra.
  - Nota: Pregunta suelta. La opción correcta (índice 0) dice que «las células gliales se contraen, ampliando los espacios», sin cifra: es lo que afirma el libro y sigue siendo coherente.

### Hallazgo 1 — DUDA (fondo-01-el-sueno-no-es-pasivo-es-el-proceso-activo-m)

Frase del informe: «La beta-amiloide, las proteínas tau y otros desechos neurotóxicos se eliminan en proporciones que la vigilia no puede igualar. La privación crónica de sueño acumula estos residuos —un mecanismo directo que conecta el déficit de sueño con el riesgo de Alzheimer que Walker documenta epidemiológicamente.»

- **lecciones.cuerpo** — lección «El sueño no es pasivo — es el proceso activo más importante del cerebro» (`97dacd71`)
  - Antes: beta-amiloide, el precursor del Alzheimer
  - Después: beta-amiloide, una proteína asociada al Alzheimer
  - Motivo: El libro lo dice, pero la limpieza glinfática durante el sueño es una hipótesis discutida (ratones; un estudio de 2024 halló lo contrario) y la relación con el Alzheimer es correlacional; la beta-amiloide no es «el precursor» del Alzheimer.
- **lecciones.cuerpo** — lección «El sueño no es pasivo — es el proceso activo más importante del cerebro» (`97dacd71`)
  - Antes: La beta-amiloide, las proteínas tau y otros desechos neurotóxicos se eliminan en proporciones que la vigilia no puede igualar. La privación crónica de sueño acumula estos residuos —un mecanismo directo que conecta el déficit de sueño con el riesgo de Alzheimer que Walker documenta epidemiológicamente.
  - Después: Según Walker, la beta-amiloide, las proteínas tau y otros desechos se eliminan así mejor que en vigilia, y la privación crónica de sueño los acumula —un mecanismo posible que conectaría el déficit de sueño con el riesgo de Alzheimer. Es una hipótesis discutida: procede sobre todo de estudios con ratones, y la relación entre sueño y Alzheimer es por ahora correlacional.
  - Motivo: El libro lo dice, pero la limpieza glinfática durante el sueño es una hipótesis discutida (ratones; un estudio de 2024 halló lo contrario) y la relación con el Alzheimer es correlacional; la beta-amiloide no es «el precursor» del Alzheimer.
- **preguntas.texto** — pregunta: ¿Qué es el sistema glinfático y por qué solo funciona durante el sueño… (`187ed3eb`, suelta)
  - Antes: y por qué solo funciona durante el sueño?
  - Después: y por qué Walker lo vincula al sueño?
  - Motivo: El libro lo dice, pero la limpieza glinfática durante el sueño es una hipótesis discutida (ratones; un estudio de 2024 halló lo contrario) y la relación con el Alzheimer es correlacional; la beta-amiloide no es «el precursor» del Alzheimer.
  - Nota: Pregunta suelta; «solo funciona durante el sueño» daba por zanjada la hipótesis.

### Hallazgo 2 — ERROR (fondo-10-higiene-del-sueno-los-principios-de-interven)

Frase del informe: «Oscuridad: la luz artificial nocturna, especialmente la azul de las pantallas, suprime la melatonina hasta en un 50% con solo dos horas de exposición.»

- **lecciones.cuerpo** — lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: suprime la melatonina hasta en un 50% con solo dos horas de exposición
  - Después: reduce la melatonina de forma apreciable con solo dos horas de exposición
  - Motivo: Mezcla dos datos del libro: el estudio de dos horas de tableta dio un 23 %, no un 50 %. Se quita la cifra.

### Hallazgo 3 — ERROR (fondo-10-higiene-del-sueno-los-principios-de-interven)

Frase del informe: «La hora de acostarse puede variar — la de despertar no.»

- **lecciones.cuerpo** — lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: mantener la misma hora de despertar todos los días, incluyendo fines de semana, es la intervención más poderosa para anclar el ritmo circadiano. La hora de acostarse puede variar — la de despertar no.
  - Después: acostarse y despertarse a la misma hora todos los días, incluyendo fines de semana, es el consejo que Walker destaca por encima de los demás para anclar el ritmo circadiano.
  - Motivo: El libro pide regularidad en las dos horas (acostarse y levantarse) y es su consejo prioritario; no dice que la de acostarse pueda variar.
- **diagramas.datos** — esquema de la lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: "Misma hora de despertar todos los días"
  - Después: "Misma hora de acostarse y de despertar todos los días"
  - Motivo: El libro pide regularidad en las dos horas (acostarse y levantarse) y es su consejo prioritario; no dice que la de acostarse pueda variar.
- **diagramas.datos** — esquema de la lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: "Puede variar; la de despertar, no"
  - Después: "También fija"
  - Motivo: El libro pide regularidad en las dos horas (acostarse y levantarse) y es su consejo prioritario; no dice que la de acostarse pueda variar.
  - Nota: La alarma para acostarse figura en el consejo n.º 1 del apéndice, según el informe.
- **lecciones.aplicacion_practica** — lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: Walker predice que la regularidad del despertar es la intervención de mayor impacto porque ancla todo el sistema circadiano.
  - Después: Walker destaca la regularidad del horario, al acostarse y al despertar, como su consejo prioritario.
  - Motivo: El libro pide regularidad en las dos horas (acostarse y levantarse) y es su consejo prioritario; no dice que la de acostarse pueda variar.
  - Nota: La pregunta suelta 0acc5028 («¿Por qué la regularidad del horario de despertar es más importante que la hora de acostarse según Walker?») parte de esta premisa falsa, pero ya está inactiva (activa=false): debe seguir así.

### Hallazgo 4 — DUDA (fondo-03-el-ritmo-circadiano-el-reloj-que-gobierna-to)

Frase del informe: «La luz artificial nocturna —incluida la de pantallas a baja intensidad— puede suprimir la melatonina en un 50% incluso en condiciones de iluminación que subjetivamente parecen tenues.»

- **lecciones.cuerpo** — lección «El ritmo circadiano — el reloj que gobierna todo lo que eres» (`4b7785a8`)
  - Antes: —incluida la de pantallas a baja intensidad— puede suprimir la melatonina en un 50% incluso
  - Después: —incluida la de las pantallas— puede reducir la melatonina de forma apreciable incluso
  - Motivo: El 50 % del libro corresponde a la iluminación ambiental del hogar, no a pantallas a baja intensidad; se quita la cifra.

### Hallazgo 5 — DUDA (fondo-03-el-ritmo-circadiano-el-reloj-que-gobierna-to)

Frase del informe: «El marcapasos central está en el núcleo supraquiasmático del hipotálamo, que se sincroniza con la luz ambiental a través de las células ganglionares de la retina sensibles a la melanopsina —un tipo de fotopigmento especialmente sensible a la luz azul de longitud de onda corta, exactamente la que emiten las pantallas LED modernas.»

- **lecciones.cuerpo** — lección «El ritmo circadiano — el reloj que gobierna todo lo que eres» (`4b7785a8`)
  - Antes: células ganglionares de la retina sensibles a la melanopsina
  - Después: células ganglionares de la retina que contienen melanopsina
  - Motivo: Las células no son «sensibles a la melanopsina»: la contienen, y es el fotopigmento que las hace sensibles a la luz.

### Hallazgo 6 — DUDA (fondo-04-el-sueno-y-la-memoria-consolidacion-seleccio)

Frase del informe: «Para el aprendizaje motor, el proceso es aún más específico: la práctica física instala la secuencia motora en el hipocampo, y el sueño la transfiere a los ganglios basales donde opera de forma automática y sin esfuerzo consciente.»

- **lecciones.cuerpo** — lección «El sueño y la memoria — consolidación, selección y transformación» (`227a60a3`)
  - Antes: el proceso es aún más específico: la práctica física instala la secuencia motora en el hipocampo, y el sueño la transfiere a los ganglios basales donde opera de forma automática
  - Después: el proceso es parecido: tras dormir, la secuencia practicada pasa a circuitos donde opera de forma automática
  - Motivo: No consta que el libro describa la ruta «del hipocampo a los ganglios basales»; Walker habla de circuitos que operan por debajo de la consciencia.
- **preguntas.opciones** — pregunta: ¿Qué función tiene el sueño en el aprendizaje motor y por qué es relev… (`975413e2`, suelta)
  - Antes: en el hipocampo y la corteza motora como representación explícita; el sueño NREM la transfiere a los ganglios basales donde opera automáticamente
  - Después: como representación que exige atención consciente; el sueño la traslada a circuitos donde opera automáticamente
  - Motivo: No consta que el libro describa la ruta «del hipocampo a los ganglios basales»; Walker habla de circuitos que operan por debajo de la consciencia.
  - Nota: Pregunta suelta; es la opción correcta (índice 0). Los distractores conservan rutas anatómicas inventadas a propósito, así que la correcta sigue siendo la única coherente, aunque ahora destaca por su forma: revisar si se quiere igualar el estilo.
- **preguntas.explicacion** — pregunta: ¿Qué función tiene el sueño en el aprendizaje motor y por qué es relev… (`975413e2`, suelta)
  - Antes: La transferencia hipocampo-ganglios basales durante el NREM produce la automatización
  - Después: El sueño produce la automatización
  - Motivo: No consta que el libro describa la ruta «del hipocampo a los ganglios basales»; Walker habla de circuitos que operan por debajo de la consciencia.

### Hallazgo 7 — DUDA (fondo-04-el-sueno-y-la-memoria-consolidacion-seleccio)

Frase del informe: «Walker demuestra que el material estudiado más próximo al sueño tiene mayor probabilidad de ser consolidado esa noche.»

- **lecciones.aplicacion_practica** — lección «El sueño y la memoria — consolidación, selección y transformación» (`227a60a3`)
  - Antes: Walker demuestra que el material estudiado más próximo al sueño tiene mayor probabilidad de ser consolidado esa noche.
  - Después: Es una propuesta nuestra: lo que Walker sostiene es que dormir esa misma noche tras aprender consolida lo aprendido.
  - Motivo: No consta que Walker «demuestre» que lo estudiado justo antes de dormir se consolide mejor; se marca el consejo como propuesta de la app.

### Hallazgo 8 — DUDA (fondo-10-higiene-del-sueno-los-principios-de-interven)

Frase del informe: «Implementa los tres cambios con mayor impacto según Walker en este orden: (1) fija una hora de despertar invariable durante 21 días incluyendo fines de semana; (2) baja la temperatura del dormitorio a 18-19°C; (3) elimina las pantallas 60 minutos antes de dormir.»

- **lecciones.aplicacion_practica** — lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: Implementa los tres cambios con mayor impacto según Walker en este orden: (1) fija una hora de despertar invariable durante 21 días incluyendo fines de semana;
  - Después: Propuesta nuestra a partir de los consejos de Walker: prueba tres cambios en este orden: (1) fija una hora invariable para acostarte y para despertar, incluyendo fines de semana;
  - Motivo: Walker no ordena esos tres cambios como «los de mayor impacto» ni habla de 21 días ni de 60 minutos; el protocolo es de la app.
- **lecciones.aplicacion_practica** — lección «Higiene del sueño — los principios de intervención basados en evidencia» (`012bc720`)
  - Antes: (3) elimina las pantallas 60 minutos antes de dormir
  - Después: (3) deja las pantallas un rato antes de dormir
  - Motivo: Walker no ordena esos tres cambios como «los de mayor impacto» ni habla de 21 días ni de 60 minutos; el protocolo es de la app.
