# Algorithms to Live By

## presentacion — Algorithms to Live By (lesson_id )

Lo que la informática enseña sobre decisiones humanas: cuándo parar, explorar, ordenar o planificar.
Del libro Algorithms to Live By, de Brian Christian y Tom Griffiths.
Lo que la informática enseña sobre decisiones humanas: cuándo dejar de buscar, explorar o explotar, ordenar y olvidar, planificar tareas, predecir con pocos datos, no sobreajustar, relajar problemas y ser computacionalmente amable.
Parada óptima.
Planificar tareas.
Predecir con pocos datos.
Relajar y usar el azar.
Redes, juegos y amabilidad.
Parada óptima: la regla del 37 %. Cuando las oportunidades llegan de una en una y no se puede volver atrás, conviene explorar un tiempo fijo y luego quedarse con la primera mejor que todo lo visto.
Explorar o explotar. Explorar vale más cuanto más tiempo queda para aprovechar lo aprendido; al acortarse el horizonte, conviene explotar lo conocido.
Ordenar, guardar y olvidar. Ordenar solo compensa si se busca mucho; para guardar, lo más útil es tener a mano lo usado recientemente.
Planificar tareas. El mejor orden de tareas depende de qué quieres optimizar, y cambiar de tarea constantemente puede devorar todo el tiempo.
Predecir con pocos datos: la regla de Bayes. Para predecir con pocos datos hay que combinar lo observado con lo que se sabe de cómo se distribuyen esos casos.
Sobreajuste: pensar menos para acertar más. Con datos escasos o ruidosos, pensar más puede empeorar la decisión; la simplicidad protege del sobreajuste.
Relajar el problema y usar el azar. Ante problemas muy difíciles, relajar restricciones o introducir algo de azar lleva a soluciones buenas cuando la perfecta es inalcanzable.
Y la idea que las une. Lo que la informática enseña sobre decisiones humanas: cuándo parar, explorar, ordenar o planificar.
Cada idea, con su matiz, en Mente Fría.

## fondo-01-parada-optima-la-regla-del-37 — Parada óptima: la regla del 37 % (lesson_id 859e8caa-50ea-41dd-8e83-1c0f769d4018)

Cuando las oportunidades llegan de una en una y no se puede volver atrás, conviene explorar un tiempo fijo y luego quedarse con la primera mejor que todo lo visto.
Del libro Algorithms to Live By, de Brian Christian y Tom Griffiths.
Brian Christian, escritor, y Tom Griffiths, científico cognitivo, parten de una idea: muchos problemas cotidianos tienen la misma estructura que problemas que la informática ya ha estudiado, y sus soluciones pueden orientarnos. El primero es cuándo dejar de buscar: elegir piso, contratar a alguien, aceptar una oferta.
El problema clásico es el de la secretaria: entrevistas candidatos de uno en uno, debes decidir en el momento si contratas o descartas para siempre, y quieres maximizar la probabilidad de quedarte con el mejor. La solución óptima es observar sin elegir aproximadamente el 37 % de las opciones (o del tiempo disponible) y, a partir de ahí, quedarte con la primera que supere a todas las anteriores. Así se acierta con el mejor alrededor del 37 % de las veces, el máximo posible con esas reglas.
Fuera del libro y bien establecido: el 37 % es, en el límite de muchos candidatos, el inverso de la constante e (alrededor de 0,37), y la proporción que hay que observar se mantiene aunque la lista sea más larga. Conviene notar también la otra cara de la cifra: incluso con la estrategia óptima se falla alrededor del 63 % de las veces. Es la mejor apuesta posible con esas reglas, no una garantía. Y el error es posible en las dos direcciones: parar pronto deja sin descubrir al mejor, y mirar demasiado hace esperar a un candidato mejor que ya pasó.
Las variantes cambian la cifra: si puedes volver atrás (con la posibilidad de que el candidato ya no acepte), conviene mirar más tiempo, alrededor del 61 %; si hay riesgo de que te rechacen, o si tienes información objetiva sobre la calidad, conviene dejar de mirar antes. La lección general es que buscar demasiado también tiene coste.
Fuera del libro y bien establecido: cuando no solo puedes comparar candidatos sino medir cada uno en una escala conocida (por ejemplo, saber en qué percentil de la población cae), la probabilidad máxima de quedarte con el mejor sube hasta alrededor del 58 %, y la regla pasa a ser un umbral de calidad que se vuelve menos exigente a medida que quedan menos opciones. Es la versión precisa de la idea de que, con información objetiva, conviene dejar de mirar antes.
En una imagen: La regla del 37 % en la parada óptima.
Observar sin elegir. Alrededor del 37 % de las opciones (o del tiempo disponible).
Quedarte con la primera mejor. La primera que supere a todas las anteriores.
Resultado. Aciertas con el mejor alrededor del 37 % de las veces; se falla alrededor del 63 %.
Simon (Models of Bounded Rationality) habla de buscar hasta encontrar algo «suficientemente bueno». Schwartz estudió la paradoja de la elección. Duke (Thinking in Bets) y Gigerenzer (Gut Feelings) tratan reglas simples para decidir bajo incertidumbre.
El matiz. La regla del 37 % depende de supuestos rígidos (no volver atrás, solo importa el mejor, orden aleatorio). En la vida real esos supuestos rara vez se cumplen del todo, así que la cifra es orientativa, no una ley.
Si buscas piso o candidato con un plazo, dedica más o menos el primer tercio a mirar sin comprometerte y luego elige la primera opción que supere a todas las vistas.
Más ideas como esta, en Mente Fría.

## fondo-04-planificar-tareas — Planificar tareas (lesson_id 874c9d0a-acb5-44b4-9122-a384ea61af55)

El mejor orden de tareas depende de qué quieres optimizar, y cambiar de tarea constantemente puede devorar todo el tiempo.
Del libro Algorithms to Live By, de Brian Christian y Tom Griffiths.
Si quieres no llegar tarde a nada, ¿qué tarea haces primero?
¿En qué orden hacer las tareas? La teoría de la planificación muestra que la respuesta depende de lo que se quiera optimizar. Si lo importante es no llegar tarde a nada, conviene empezar por la tarea con la fecha límite más próxima. Si lo importante es terminar cuantas más tareas antes, conviene empezar por la más corta. Y si las tareas tienen distinta importancia, conviene ordenarlas por importancia dividida por duración.
Fuera del libro y bien establecido: la regla de la fecha límite más próxima minimiza el mayor retraso entre todas las tareas, y la de la más corta primero minimiza la suma de los tiempos de finalización, lo que equivale a mantener pendientes pocas tareas durante poco tiempo. Son resultados de modelos con una sola máquina y con duraciones y plazos conocidos.
Los autores advierten de dos trampas. Una es la inversión de prioridad: una tarea poco importante bloquea un recurso que necesita otra urgente, como le ocurrió al Mars Pathfinder en 1997 cuando se reiniciaba una y otra vez. La otra es el colapso por cambios constantes: si se salta de tarea en tarea, el coste de cambiar de contexto puede consumir todo el tiempo.
Fuera del libro y bien establecido: en el caso del Pathfinder, según el relato de uno de los ingenieros del proyecto, una tarea de baja prioridad retenía un recurso compartido que necesitaba otra de alta prioridad, y tareas intermedias le impedían liberarlo; el sistema detectaba el retraso y se reiniciaba. La solución fue activar desde la Tierra la herencia de prioridad, un mecanismo por el que la tarea que bloquea adopta temporalmente la prioridad de la que espera.
Fuera del libro: el colapso por cambios se parece a lo que en informática se llama thrashing, originalmente un sistema con la memoria tan sobrecargada que casi todo su tiempo se va en mover datos y apenas avanza en el trabajo real. Agrupar interrupciones también tiene nombre técnico, interrupt coalescing (en español, coalescencia de interrupciones): acumular varias antes de atenderlas.
La recomendación práctica es decidir qué se quiere optimizar, agrupar las interrupciones (atender correos o mensajes en bloques) y proteger tiempos sin cambios para el trabajo exigente.
En una imagen: Planificar tareas: qué optimizar.
No llegar tarde. Empezar por la tarea con la fecha límite más próxima.
Terminar más tareas antes. Empezar por la más corta.
Tareas de distinta importancia. Ordenarlas por importancia dividida por duración.
Trampa: inversión de prioridad. Una tarea poco importante bloquea un recurso que necesita otra urgente.
Trampa: cambios constantes. El coste de cambiar de contexto puede consumir todo el tiempo.
La respuesta: La de fecha límite más próxima. Cada regla optimiza algo distinto.
Newport (Deep Work) defiende proteger tiempos sin interrupciones. Allen (Getting Things Done) propone organizar tareas. Goldratt (The Goal) estudia cuellos de botella. Burkeman (Four Thousand Weeks) cuestiona la obsesión por hacerlo todo.
El matiz. Las reglas de planificación son óptimas en modelos con tareas bien definidas y duraciones conocidas, algo raro en la vida. Sirven como guía, no como algoritmo exacto.
Al empezar el día, decide qué optimizas: no llegar tarde (fecha más próxima), terminar más cosas (más cortas primero) o lo más valioso (importancia entre duración). Agrupa las interrupciones.
¿Qué riesgo tiene cambiar constantemente de tarea?
La respuesta: Que el coste de cambiar de contexto consuma todo el tiempo. Conviene agrupar interrupciones.
Más ideas como esta, en Mente Fría.

## fondo-05-predecir-con-pocos-datos-la-regla-de-bayes — Predecir con pocos datos: la regla de Bayes (lesson_id 8b683e5c-f8b4-4b2c-8fe5-bd7abbe781e5)

Para predecir con pocos datos hay que combinar lo observado con lo que se sabe de cómo se distribuyen esos casos.
Del libro Algorithms to Live By, de Brian Christian y Tom Griffiths.
Si un fenómeno sigue una distribución normal, ¿cómo conviene predecir?
¿Cuánto durará algo si solo sabes cuánto lleva? Con la regla de Bayes, la respuesta depende de lo que se sepa de antemano sobre cómo se distribuyen esos fenómenos. Si no se sabe nada, el principio copernicano sugiere suponer que estamos en un momento cualquiera: lo que lleva X tiempo probablemente durará algo parecido.
Fuera del libro y bien establecido: el principio copernicano aplicado a la duración fue popularizado por el astrofísico J. Richard Gott III, quien contó que en 1969 visitó el Muro de Berlín y razonó que, sin motivo para pensar que llegaba en un momento especial de su historia, con un 50 % de probabilidad el muro duraría entre un tercio y tres veces más de lo que ya llevaba en pie; cayó en 1989, dentro de ese margen. Es una anécdota ilustrativa, no una prueba, y el método ha recibido críticas, como la del físico Carlton Caves en 2000, que sostiene que la regla solo es aplicable cuando el fenómeno no tiene escalas de tiempo identificables y que no autoriza a usarla como predictor general.
Pero normalmente sabemos algo. Si los casos siguen una distribución normal, como la duración de una vida humana, conviene predecir cerca de la media. Si siguen una ley de potencias, como la recaudación de las películas o el tamaño de las ciudades, conviene multiplicar lo observado: cuanto más ha durado, más durará. Y si los sucesos llegan sin memoria, como ciertos tiempos de espera, la predicción es aproximadamente constante.
Según reseñas, los autores emparejan las tres reglas con tres distribuciones: la ley de potencias da la regla multiplicativa, la normal la regla de la media y la de Erlang una regla aditiva, en la que se espera que quede una cantidad de tiempo parecida sea cual sea el tiempo transcurrido. En los tres casos el razonamiento es el mismo, la regla de Bayes, aplicada a supuestos previos distintos; el principio copernicano es el caso en que se parte de un supuesto previo muy poco informativo.
Los autores muestran que las personas hacen estas predicciones bastante bien en ámbitos cotidianos, porque tienen buenos supuestos previos. Fallan cuando la experiencia que reciben está sesgada, por ejemplo cuando los medios sobrerrepresentan sucesos raros.
En una imagen: Predecir con pocos datos: la regla de Bayes.
Sin saber nada. Principio copernicano: lo que lleva X tiempo probablemente durará algo parecido.
Distribución normal. Predecir cerca de la media, como en la duración de una vida humana.
Ley de potencias. Multiplicar lo observado: cuanto más ha durado, más durará.
Sucesos sin memoria. Como ciertos tiempos de espera, la predicción es aproximadamente constante.
La respuesta: Cerca de la media. Ej.: la duración de la vida humana.
Silver (The Signal and the Noise) aplica Bayes a la predicción. Taleb (El cisne negro) advierte sobre distribuciones de colas gordas. Tetlock propone partir de tasas base. Gigerenzer enseña a razonar con frecuencias.
El matiz. Saber qué distribución sigue un fenómeno no siempre es fácil, y elegir mal el supuesto previo produce predicciones muy erróneas. El método no sustituye al conocimiento del dominio.
Antes de estimar cuánto durará algo (un proyecto, una relación, una tendencia), pregúntate si esos casos se agrupan en torno a una media o si unos pocos duran muchísimo. Ajusta tu predicción en consecuencia.
Más ideas como esta, en Mente Fría.
