# Ensayo editorial · Mente Fría

## Decisión

El vídeo se elige por lo que permite entender. El selector original de seleccion.py mide centralidad en el mapa, variedad de piezas y espacio disponible en pantalla. El plan de compartir favorece las presentaciones y las lecciones largas. Se mantienen esas herramientas y el control literal de lint.py. La vía experimental funciona en otra carpeta, sin acceso de escritura al catálogo ni integración con YouTube. Los experimentos no se deben copiar a tools/video/output.

Para una persona sola, el coste más fácil de evitar es producir una pieza redundante. Primero se contrasta la propuesta con el archivo. Solo después se prepara una demostración. Las composiciones simples pueden seguir en HTML. Para este experimento basta Pillow para dibujar por tiempo y FFmpeg para montar imagen y sonido. El cálculo de los seis casos está separado de la presentación y se puede reutilizar en una web. No se ha añadido un motor 3D.

## Qué funciona

- El comando editorial lee las 3.719 lecciones del índice, respeta las exclusiones y propone de cero a tres vías de investigación por señales del título, puntuación previa y diversidad. Excluye lecciones ya presentes por ID en los guiones disponibles o en la memoria. Una propuesta automática no es una decisión de producir.
- El segundo nivel contrasta las fichas elaboradas en ideas.json. Guarda en SQLite la tesis, el mecanismo, el caso, el enfoque, la representación, la referencia a la lección, el estado y las fuentes. Los IDs de ficha son inmutables. Una versión diferente lleva ID nuevo. Reutiliza el cálculo semántico por texto y versión del modelo.
- Busca conceptos y compara significado, incluso entre libros distintos, sobre títulos del índice, registro, fragmentos de guiones y fichas. Sin modelo solo funcionan los controles textuales. Los vecinos se enseñan para revisar la decisión. Un parecido de 0,78 es un umbral conservador provisional para apartar, sin valor de probabilidad. El modelo puede aproximar términos sin captar el mecanismo. Los avisos de diversidad comparan autor, tema, enfoque y recurso visual de las últimas cinco fichas activas. No se infieren autores ni técnicas visuales del registro antiguo.
- La ficha de Monty Hall tiene un render específico y una banda de voz ya sincronizada. El guion está elaborado para el piloto. La investigación, la edición de la locución y la creación de otra composición aún requieren trabajo. Ningún comando usa un modelo de lenguaje para escribir el guion ni genera automáticamente una serie.
- La revisión técnica recalcula las probabilidades, verifica integridad, marcas de tiempo, subtítulos, formato y duración. Llama a tools.audio.verificar sobre el MP4 exacto sin reutilizar marcas antiguas. La prueba editorial no sustituye la revisión de hechos. No se ha modificado la política de caché del circuito anterior.

## Cuándo merece producirse

| Decisión | Prueba observable |
|---|---|
| Investigar | Hay una pregunta resoluble y un mecanismo, cruce, tensión, consecuencia, aplicación o demostración identificable. Un título sorprendente por sí solo no basta. |
| Descartar | Misma tesis, mecanismo y ejemplo aunque cambie la introducción. También se descarta un tratamiento intercambiable que solo enumera consejos, o una sorpresa que desaparece al incluir los supuestos. |
| Profundizar | Nombrar el caso, objeción, mecanismo o predicción que la pieza anterior no explica. Registrar la relación con la anterior. Si el cambio es de vocabulario, descartar. |
| Apartar | Falta una fuente, hay una atribución dudosa, una contradicción sin resolver, un solapamiento incierto, una exclusión o un fallo técnico. Es aceptable terminar sin vídeos. |
| Revisar un piloto | La demostración permite anticipar el resultado, explica el mecanismo, incluye un límite y contesta la pregunta inicial. Cada afirmación tiene origen y tipo. Cada cambio visual permite comparar, seguir una causa o comprobar el resultado. |
| Autorizar en el futuro | Revisión independiente de hechos y de claridad, medio y guion idénticos a los revisados, licencias confirmadas y autorización expresa del dueño para el canal, límites y periodo. Ahora mismo el resultado siempre es privado y sin envío a redes. |

En la vía literal, conservar idea_clave y autocorreccion, sin convertir cita_memorable en cita. En ensayos, distinguir en el expediente las frases textuales, paráfrasis, preguntas, supuestos, ejemplo inventado y cálculo. Si una síntesis puede confundirse con la postura del autor, indicarlo además en pantalla o en voz. No atribuir el ejemplo al libro.

## Reproducir desde la raíz

Con el entorno habitual de vídeo, Pillow, FFmpeg y ffprobe. Elegir un directorio de trabajo privado fuera del repositorio. La memoria y los vectores no deben subirse a Git.

```sh
python -m tools.video.editorial "$HOME/mf-revision"
python -m tools.video.editorial "$HOME/mf-revision" --modelo "$HOME/modelos/sem"
python -m tools.video.editorial.monty mezcla.wav "$HOME/mf-piloto-01"
python -m tools.video.editorial.verificar "$HOME/mf-piloto-01" --modelo "$HOME/modelos/whisper-base"
python -m pytest -q tools/video
```

Para otro conjunto de fichas, añadir --ideas ruta.json al primer o segundo comando. El archivo revision.json contiene motivos, vecinos y próximas sugerencias. Para reiniciar la calibración, cambiar el destino de la memoria.

El contraste semántico opcional usa numpy, onnxruntime y tokenizers. Se probó [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) con onnx/model_quantized.onnx como model.onnx y tokenizer.json en la misma carpeta. El verificador usa faster-whisper y un modelo local. El ejemplo usa base. No hay descargas automáticas en el selector.

El paquete de revisión incluye mezcla.wav, los subtítulos y la hoja de fotogramas. El render espera la banda de 49,5 s y un directorio nuevo. La voz se sintetizó específicamente para la muestra con AI Voice Generator, con dos solicitudes y efectos de sonido creados para el experimento. No hay conexión automática con el servicio. Para reproducir la tipografía, colocar Manrope_700Bold.ttf y Lora_700Bold.ttf junto a monty.py. La alternativa es DejaVu Sans y Serif en sistemas con esas fuentes. Confirmar derechos de uso de la voz antes de cualquier distribución.

## Límites y calibración

Aplicados en la vía experimental: cero servicios de pago configurados, cero subidas, hasta tres fichas y tres sugerencias por pasada, presupuesto de 300 s comprobado entre tandas de vectores, 240 s de escucha más comprobaciones de formato, sin reintentos de servicios externos. La caché permite reanudar el análisis. No hay límite global de render implementado.

Propuesta para una futura autorización: un piloto simultáneo, tope de 15 minutos de render y una segunda oportunidad solo ante error transitorio. Ningún gasto automático. Tras el segundo fallo, apartar y resumir por causa. Probar tres piezas de formatos distintos antes de plantear publicación delegada. En cada muestra comprobar si un espectador sin contexto puede explicar qué cambió y por qué, y si detecta el supuesto que limita la conclusión. Si la respuesta falla, recortar o rehacer. Las métricas de audiencia solo servirían para desempatar piezas que ya pasaron el control.

## Resultado de la primera muestra

**La puerta vacía.** La lección 2 de The Drunkard’s Walk ya explica ambas alternativas. La elaboración propia hace visible qué dos victorias desaparecen. Usamos el cuerpo, la idea clave y la advertencia de la lección 9b44cbdd-6062-4f5f-8121-e70067297cf1 y contrastamos los dos protocolos con [Rosenthal, Monty Hall, Monty Fall, Monty Crawl, p. 4](https://probability.ca/jeff/writing/montyfall.pdf). No hay cita atribuida ni reconstrucción del concurso.

El premio es uniforme. El concursante elige 1. El anfitrión informado abre siempre otra puerta vacía, desempata al azar y permite cambiar. En las seis combinaciones de posición y moneda, cambiar gana cuatro. Si el anfitrión elige entre 2 y 3 con independencia del premio, se descartan (2,2) y (3,3) al observar una puerta vacía. Quedan dos casos favorables de cuatro. La voz plantea la pregunta y la matriz recupera las dos partidas para explicar la diferencia.

El contraste abarcó 548 registros y 2.249 fragmentos de 40 guiones archivados, además del índice de lecciones. No apareció una pieza equivalente. El guion próximo de Algorithms to Live By trata una decisión de parada. No se comprobó el contenido de cada MP4 histórico. El corte vertical dura 49,5 s, con 1.188 fotogramas, 1080 × 1920, 24 fps, −17,1 LUFS y pico real de −1,9 dBFS. Whisper local devolvió 0,917 de parecido y cero huecos. No es una puntuación de exactitud factual ni una prueba de comprensión humana.

**La bronca silenciosa.** En Rational Choice in an Uncertain World, lección 5, separar regresión a la media de causalidad con dos grupos. Se ha apartado por coincidencia con Bad Science, lección 6. Solo recuperarla si el grupo de control permite entender algo distinto. Falta contraste externo.

**La ducha que nunca se estabiliza.** En The Fifth Discipline, lección 3, seguir dos frentes de agua para mostrar el efecto del retardo. Distinguir de los bucles ya explicados en Thinking in Systems probando dos tiempos de transporte con una misma regla de ajuste. Falta validar parámetros y no presentar toda demora como causa suficiente de oscilación.
