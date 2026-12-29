# Libros añadidos con el sistema «nuevo-libro»

Procedimiento: `.claude/skills/nuevo-libro/SKILL.md`. Piezas: `tools/libros/` (lint, SQL, huellas, barajado, prompts), tabla `reportes_contenido`, etiqueta «Nuevo».

| Fecha | Libro | Lecciones / preguntas | Confianza | Verificación |
|---|---|---|---|---|
| 2026-10-12 | Carol Dweck, *Mindset* (2006) | 7 / 21 | media | 0 ERROR, 5 DUDA aplicadas (atribuía al libro el «aún no» de 2014, experimento mal descrito, autores sin justificar); réplica de Li y Bates (2019) y su disputa añadidas |
| 2026-10-12 | Milton Friedman, *Capitalism and Freedom* (1962) | 8 / 16 | media | 7 DUDA aplicadas (principio ético de la distribución, licencias/registro, mecanismo estilo Olson, Schwartz 1963, límite de la financiación educativa); el hallazgo sobre `cita_memorable` no se aplicó: son ideas, no citas |
| 2026-10-14 | Chris Palmer, *Brain Energy* (2022) | 6 / 18 | media | 0 ERROR, 7 DUDA aplicadas: lección de dieta cetogénica desactualizada (se añade la evidencia reciente en términos cualitativos), apertura prudente atribuida al libro que era del paquete, falsabilidad como crítica, dos objeciones a la hipótesis mitocondrial, autores relacionados sin respaldo. Es una hipótesis, no un hecho establecido; las lecciones de salud avisan de que no sustituyen a un profesional |
| 2026-10-14 | Henry Hazlitt, *Economics in One Lesson* (1946) | 7 / 20 | alta | 0 ERROR, 10 DUDA aplicadas: evidencia del salario mínimo equilibrada (Card y Krueger frente a Neumark y Wascher), atribuciones sin respaldo retiradas (Sowell, obsolescencia, Taleb, Hirschman) |
| 2026-10-14 | Travis Christofferson, *Tripping Over the Truth* (2014) | 7 / 21 | media | 1 ERROR (presentaba el enfoque metabólico como alternativa al tratamiento oncológico) y 8 DUDA aplicadas: hallazgo posterior al libro retirado, tesis de Seyfried reatribuidas, objeciones añadidas |
| 2026-10-14 | Thomas Seyfried, *Cancer as a Metabolic Disease* (2012) | 7 / 21 | media | 1 ERROR (el marco «press-pulse» es de 2017, no del libro) y 4 DUDA aplicadas. Hipótesis minoritaria, evidencia sobre todo preclínica; las lecciones remiten al equipo oncológico |
| 2026-10-14 | Gary Taubes, *Why We Get Fat* (2010) | 7 / 21 | media | 1 ERROR (atribución cruzada a Attia) y 8 DUDA aplicadas: Hall 2015 y réplica de Ebbeling 2018, grasa saturada, igualación a un año. Las fechas nuevas se marcaron sin contraste web (proxy) |
| 2026-10-14 | Elisabeth Noelle-Neumann, *La espiral del silencio* (1980) | 6 / 16 | media | 1 ERROR (biografía: *Das Reich* 1941, polémica de 1991) y DUDA aplicadas; metaanálisis con r≈0,10 |
| 2026-10-14 | John Stuart Mill, *Sobre la libertad* (1859) | 7 / 21 | alta | 0 ERROR, 6 DUDA aplicadas (ejemplo del cerdo y los musulmanes, mormones, Hayek con matices, conexiones con Kahneman y Caplan) |
| 2026-10-14 | Paul Davies, *The Goldilocks Enigma* (2006) | 7 / 20 | media | 0 ERROR, 7 DUDA aplicadas (lotería, Hanson, bucle de Wheeler, vacío cuántico no atribuido). Identificación del libro asumida a partir de «ajuste fino» |

Las verificaciones hicieron comprobaciones web parciales y el resto de memoria; no sustituyen al botón «¿Algo no cuadra?».

**Visuales (2026-10-13):** añadidos 1 diagrama por lección (15) y 1 mapa por libro (2) a Dweck y Friedman, con la herramienta `tools/datos/agregar.mjs` (lint de `lib/lint-visual.js`). Los diagramas solo resumen la lección y conservan sus matices (p. ej. efectos pequeños en Dweck).

**Visuales (2026-10-14):** 1 diagrama por lección (48) y 1 mapa por libro (7) para los siete libros anteriores; los textos de mapa se acortaron a 56 caracteres por nodo y 100 en el cierre porque el lint no detecta el recorte.

**Nota:** *La señal y el ruido* (Nate Silver) ya estaba en la biblioteca como *The Signal and the Noise* (10 lecciones, 53 preguntas); no se duplicó.

## Segunda tanda (2026-10-14): 72 libros de las listas de lectura

Cada libro pasó por el flujo completo: generación con el prompt `generador.md`, lint (`tools/libros/lint.js`), verificación independiente con búsqueda web, corrección de todos los ERROR y DUDA, carga como borrador, `huellas.js comparar-sql` con 0 filas y publicación. Las verificaciones encontraron y corrigieron, entre otros, atribuciones cruzadas (ideas de un autor presentadas como de otro), errores de fecha y de término (p. ej. resiliencia y recuperación en Bonanno, TEAM y no TEACH en Doucleff, Lieberman confundido con otro autor de la base), reseñas citadas sin fuente y opciones de respuesta con dos lecturas defendibles. Las lecciones sobre salud, duelo o crianza avisan de que no sustituyen a un profesional.

Todos con confianza «media» salvo indicación; las verificaciones hicieron comprobaciones web parciales y el resto de memoria.

| Autor | Libro | Lecciones / preguntas |
|---|---|---|
| Linden | *The Compass of Pleasure* | 5 / 15 |
| Barrett | *Seven and a Half Lessons About the Brain* | 6 / 18 |
| Eyal | *Indistractable* | 6 / 18 |
| Grant | *Originals* | 6 / 18 |
| Eagleman | *Incognito* | 5 / 16 |
| Doidge | *The Brain That Changes Itself* | 6 / 18 |
| Elster | *Ulysses and the Sirens* | 5 / 11 |
| Eagleman | *The Brain* | 5 / 15 |
| Ratey | *Spark* | 5 / 20 |
| Patterson, Grenny, McMillan, Switzler | *Crucial Conversations* | 6 / 18 |
| Levine y Heller | *Attached* | 5 / 15 |
| Rosenberg | *Nonviolent Communication* | 6 / 13 |
| de Botton | *Status Anxiety* | 6 / 16 |
| Tavris y Aronson | *Mistakes Were Made (But Not by Me)* | 6 / 21 |
| Gottman y Silver | *The Seven Principles for Making Marriage Work* | 6 / 19 |
| Goleman | *Emotional Intelligence* | 7 / 21 |
| Siegel y Bryson | *The Whole-Brain Child* | 6 / 13 |
| Isaacson | *Benjamin Franklin* | 6 / 18 |
| Durant | *The Lessons of History* | 7 / 21 |
| Ware | *The Top Five Regrets of the Dying* | 6 / 18 |
| Waldinger y Schulz | *The Good Life* | 5 / 10 |
| Perkins | *Die With Zero* | 5 / 15 |
| Kethledge y Erwin | *Lead Yourself First* | 5 / 15 |
| Bakewell | *How to Live, or A Life of Montaigne* | 9 / 27 |
| Grant | *Think Again* | 7 / 21 |
| Burnett y Evans | *Designing Your Life* | 7 / 21 |
| Storr | *Solitude* | 5 / 15 |
| Graham | *Keep Your Identity Small* | 3 / 6 |
| Ibarra | *Working Identity* | 6 / 18 |
| Cain | *Quiet* | 6 / 18 |
| Hershfield | *Your Future Self* | 5 / 15 |
| Aristóteles | *Ética a Nicómaco* | 8 / 21 |
| Kishimi y Koga | *The Courage to Be Disliked* | 6 / 18 |
| Firestein | *Ignorance* | 5 / 15 |
| Kabat-Zinn | *Wherever You Go, There You Are* | 8 / 24 |
| Pink | *When* | 6 / 18 |
| Keltner | *Awe* | 5 / 15 |
| De Cruz | *Wonderstruck* | 3 / 9 |
| Schwartz | *The Paradox of Choice* | 6 / 18 |
| Pang | *Rest* | 5 / 15 |
| Huizinga | *Homo Ludens* | 5 / 15 |
| Sexto Empírico | *Esbozos pirrónicos* | 5 / 15 |
| Honoré | *In Praise of Slow* | 7 / 20 |
| Duke | *Quit* | 6 / 19 |
| Dalai Lama y Cutler | *The Art of Happiness* | 7 / 21 |
| Heath y Heath | *The Power of Moments* | 6 / 18 |
| Tanizaki | *In Praise of Shadows* | 5 / 15 |
| Busch | *The Serendipity Mindset* | 5 / 15 |
| Watts | *La sabiduría de la inseguridad* | 6 / 18 |
| Grant | *Give and Take* | 8 / 24 |
| Kalanithi | *When Breath Becomes Air* | 5 / 15 |
| Zomorodi | *Bored and Brilliant* | 5 / 15 |
| Morgan y Barden | *A Beautiful Constraint* | 5 / 17 |
| Kondo | *La magia del orden* | 6 / 18 |
| Skenazy | *Free-Range Kids* | 5 / 15 |
| Nestor | *Breath* | 6 / 18 |
| Didion | *The Year of Magical Thinking* | 5 / 15 |
| Caplan | *Selfish Reasons to Have More Kids* | 6 / 18 |
| Burgis | *Wanting* | 6 / 18 |
| Kübler-Ross y Kessler | *On Grief and Grieving* | 6 / 18 |
| Murphy | *You're Not Listening* | 6 / 18 |
| Palmer | *The Art of Asking* | 7 / 22 |
| Harris | *The Nurture Assumption* | 5 / 19 |
| Brown | *Play* | 6 / 18 |
| Gopnik | *The Gardener and the Carpenter* | 7 / 21 |
| Brooks | *From Strength to Strength* | 7 / 21 |
| Neff | *Self-Compassion* | 8 / 24 |
| Lahey | *The Gift of Failure* | 6 / 24 |
| Doucleff | *Hunt, Gather, Parent* | 6 / 18 |
| Gray | *Free to Learn* | 6 / 18 |
| Lukianoff y Haidt | *The Coddling of the American Mind* | 7 / 21 |
| Stixrud y Johnson | *The Self-Driven Child* | 5 / 15 |

**Visuales (2026-10-14, segunda tanda):** 422 diagramas (uno por lección) y 72 mapas (uno por libro) añadidos con `tools/datos/agregar.mjs`. Los pies llevan la cautela de la autocorrección de cada lección. Se revisaron los desbordes de texto y se sustituyeron tres palabras partidas por guion. El título del mapa de Neff se pone en español porque el lint de tildes confunde «Compassion» con una palabra sin tilde.

**Pendiente de criterio del usuario:** «El arte de decir no» (nº 23 de la lista de temas poco trabajados) no se añadió por no tener autor claro.

## Tercera tanda (2026-10-22): 40 libros de la lista «libros_ideas_tanda2»

Cada libro pasó por el flujo completo: generación (`generador.md`), lint, verificación independiente con búsqueda web, corrección de todos los ERROR y DUDA, y, cuando hubo ERROR de contenido o reescritura grande, segunda (a veces tercera) verificación con un verificador nuevo. La carga la hizo un agente transcribiendo el SQL y **cada libro se comprobó con huellas** (md5 de los campos de lección y de pregunta frente al paquete verificado) antes de publicarse: 0 diferencias en los 40. Total: 40 libros, 321 lecciones, 1004 preguntas.

De la lista de 61 propuestos: 41 entraron en esta tanda (el 41.º, *Built from Broken*, se descartó: el agente no pudo leer el libro, el autor real es Scott Hogan (2021) y no Scott Meyers, y el paquete quedó con confianza baja y material de reseñas de terceros, demasiado arriesgado en un tema de salud); 16 quedan para una tanda B con cautelas fuertes (salud, dieta, negocios con base anecdótica); 4 se descartaron (*Deep Nutrition*, *Jaws*, *The Five Love Languages*, *Models*) y *Ego Is the Enemy* se omitió por redundante.

| Autor | Libro | Lecciones / preguntas | Confianza |
|---|---|---|---|
| Austin Kleon | *Steal Like an Artist* (2012) | 10 / 30 | media |
| Benedict Carey | *How We Learn* (2014) | 9 / 27 | media |
| Bill Bryson | *A Short History of Nearly Everything* (2003) | 10 / 30 | media |
| Cal Newport | *So Good They Can't Ignore You* (2012) | 8 / 24 | media |
| Carlo Rovelli | *Seven Brief Lessons on Physics* (2014) | 7 / 21 | media |
| Charles Duhigg | *Supercommunicators* (2024) | 7 / 21 | media |
| Chris Bailey | *Hyperfocus* (2018) | 6 / 18 | media |
| David Brooks | *The Road to Character* (2015) | 12 / 37 | media |
| Douglas Stone, Bruce Patton, Sheila Heen | *Difficult Conversations* (1999) | 7 / 21 | alta |
| Ed Catmull con Amy Wallace | *Creativity, Inc.* (2014) | 10 / 30 | media |
| Edward R. Tufte | *Visual Explanations* (1997) | 8 / 24 | media |
| Epicteto | *Discourses* (108) | 8 / 24 | media |
| Eric Ries | *The Lean Startup* (2011) | 7 / 27 | alta |
| Gabriel Weinberg y Justin Mares | *Traction* (2014) | 6 / 18 | media |
| Gabriel Weinberg y Lauren McCann | *Super Thinking* (2019) | 11 / 33 | media |
| Henry David Thoreau | *Walden* (1854) | 12 / 36 | alta |
| Howard Marks | *Mastering the Market Cycle* (2018) | 9 / 27 | media |
| Jay Heinrichs | *Thank You for Arguing* (2007) | 8 / 24 | media |
| JL Collins | *The Simple Path to Wealth* (2016) | 7 / 21 | media |
| John Maeda | *The Laws of Simplicity* (2006) | 9 / 27 | media |
| John Wooden y Steve Jamison | *Wooden* (1997) | 6 / 24 | media |
| Josh Waitzkin | *The Art of Learning* (2007) | 6 / 18 | media |
| Joshua Foer | *Moonwalking with Einstein* (2011) | 6 / 22 | media |
| Mark Rippetoe | *Starting Strength* (2011) | 6 / 18 | media |
| Matthew B. Crawford | *Shop Class as Soulcraft* (2009) | 8 / 24 | media |
| Nick Lane | *The Vital Question* (2015) | 8 / 28 | media |
| Peter M. Senge | *The Fifth Discipline* (1990) | 10 / 30 | media |
| Peter Thiel y Blake Masters | *Zero to One* (2014) | 8 / 24 | media |
| Platón | *La República* (-375) | 10 / 30 | alta |
| René Descartes | *Meditations on First Philosophy* (1641) | 8 / 24 | alta |
| Richard P. Rumelt | *Good Strategy Bad Strategy* (2011) | 8 / 27 | media |
| Rob Fitzpatrick | *The Mom Test* (2013) | 9 / 28 | media |
| Roger Fisher y William Ury (con Bruce Patton desde la 2.ª ed., 1991) | *Getting to Yes* (1981) | 8 / 24 | alta |
| Rollo May | *Man's Search for Himself* (1953) | 9 / 31 | media |
| Seth Godin | *The Practice* (2020) | 6 / 18 | media |
| Steven Pinker | *The Sense of Style* (2014) | 7 / 28 | media |
| Steven Pressfield | *The War of Art* (2002) | 8 / 24 | media |
| Vaclav Smil | *How the World Really Works* (2022) | 7 / 21 | media |
| William Zinsser | *On Writing Well* (1976) | 7 / 26 | media |
| William Zinsser | *Writing to Learn* (1988) | 5 / 15 | baja |

**Errores recurrentes que encontraron los verificadores** (conviene vigilarlos en próximas tandas):
- La `autocorreccion` de una lección es una nota crítica de la biblioteca, no una concesión del autor: hay que rotularla así (varias explicaciones decían «la autocorrección del libro»).
- `conexion_cruzada` y `aplicacion_practica` no son tesis del libro; las lecturas nuestras van rotuladas («lectura nuestra», «una aplicación nuestra»).
- Conexiones cruzadas con autores del corpus: comprobar que la tesis atribuida corresponde al libro concreto del corpus (p. ej. Wright: *Nonzero* no está en el corpus; Sinclair: teoría de la información del envejecimiento).
- Preguntas que se contestan por descarte (distractores absurdos, la correcta siempre la más larga) o sin referencias posicionales a las opciones (se rompen al barajar).
- Cada cifra o año del texto debe estar declarado en `cifras` con su fuente (el lint lo exige; lee «Trampa-22» como 22).
- Terminología y atribuciones finas en filosofía y ciencia: Disertaciones frente a Enquiridión (Epicteto), el «cogito» fuera de las Meditaciones, Aristóteles sobre Platón, Hadot sobre los tres campos.
- En libros de salud (*Starting Strength*): ni pautas médicas ni cargas; términos que el autor no usa («cadena cinética cerrada») no se le atribuyen.

**Notas de proceso:**
- `tools/libros/a-sql.js` tiene ahora el modo `corregir`: actualiza por id un libro ya cargado en borrador (el alta usa `on conflict do nothing` y no sobrescribe).
- Con la herramienta `execute_sql` se cuelga cualquier llamada con un `;` dentro de un texto; se sortea sustituyendo cada `;` interno por `'||chr(59)||'` (el contenido guardado es idéntico, comprobado con las huellas).
- *Writing to Learn* (Zinsser) lo marcó el generador con confianza «baja»; pasó dos verificaciones independientes, pero conviene revisarlo si llega algún aviso.
- *Walden* necesitó tres rondas de corrección; la última no se volvió a pasar por un verificador (eran correcciones de atribución con el texto exacto propuesto por el informe).
- *Starting Strength*, *The Fifth Discipline*, *How the World Really Works*, *La República*, *The Vital Question*, *Discourses* y *The War of Art* pasaron por dos verificaciones por haber tenido ERROR de contenido o reescrituras grandes.

**Visuales (2026-10-22):** 321 diagramas (uno por lección) y 40 mapas (uno por libro) añadidos con `tools/datos/agregar.mjs` (0 rechazados por el lint). Los pies llevan la cautela de la `autocorreccion` de cada lección y lo que la lección marca como lectura nuestra va rotulado como tal en el propio diagrama. Se revisó una muestra renderizada con la hoja de estilos de la app (25 diagramas y 6 mapas) y se suavizaron dos textos del mapa de *How the World Really Works* que presentaban como de Smil lo que es lectura nuestra. Versión de caché del service worker: v70.

**Pendiente:** la tanda B (16 libros con cautelas fuertes).

## Cuarta tanda, hecha en otra sesión (2026-10-23): 7 libros de persuasión, influencia y comunicación

Incorporados los 7 libros pendientes de la lista solicitada (los 3 restantes de la lista original ya estaban en el corpus: *Pre-suasión*, *The Dictator's Handbook* y *How Minds Change*). Cada libro cuenta con su paquete JSON validado por `lint.js`, carga determinista en Supabase (`cargar.cjs alta` y comprobación con 0 diferencias antes de publicar), mapas conceptuales en `datos/mapas.json` y diagramas visuales por lección en `datos/diagramas.json`.

| Autor | Libro | Lecciones / preguntas |
|---|---|---|
| Jeffrey Pfeffer | *Power: Why Some People Have It—and Others Don't* (2010) | 4 / 10 |
| Claude C. Hopkins | *Scientific Advertising* (1923) | 4 / 9 |
| Jonah Berger | *The Catalyst: How to Change Anyone's Mind* (2020) | 5 / 15 |
| William R. Miller y Stephen Rollnick | *Motivational Interviewing: Helping People Change* (2012) | 6 / 16 |
| Peter Boghossian y James Lindsay | *How to Have Impossible Conversations* (2019) | 5 / 15 |
| Zoe Chance | *Influence Is Your Superpower* (2022) | 4 / 12 |
| Noah J. Goldstein, Steve J. Martin y Robert B. Cialdini | *Yes! 50 Scientifically Proven Ways to Be Persuasive* (2008) | 5 / 16 |

**Visuales (2026-10-23):** 33 diagramas visuales (uno por lección) y 7 mapas conceptuales (uno por libro) integrados en `datos/diagramas.json` y `datos/mapas.json` con `tools/datos/agregar.mjs` (0 errores de validación).

## Quinta entrega (2026-10-24): *Top Dog* y *Dirty Genes*

Pedidos por el usuario. Pipeline completo: generador → lint → verificador independiente → corrector → segunda verificación con otro verificador → retoques → carga en borrador (`SIN_PUNTOCOMA=1 node tools/libros/a-sql.js … alta`, bloques de ≤12 KB) → comparación de huellas con 0 diferencias → publicación. Ambos con confianza **media**: ningún agente pudo abrir el texto de los libros (solo índices, reseñas, entrevistas y fuentes primarias de los estudios), y las lecciones lo dicen.

| Autor | Libro | Eje / sub_eje | Lecciones / preguntas |
|---|---|---|---|
| Bronson y Merryman | *Top Dog: The Science of Winning and Losing* (2013) | Psicología y Conducta / Social | 6 / 18 |
| Ben Lynch | *Dirty Genes* (2018) | Neurociencia y Biología / Biología y Longevidad | 6 / 18 |

**Hallazgos de los verificadores que cambiaron el contenido**
- *Dirty Genes*: un ERROR real. El borrador decía que los ensayos agrupados de vitaminas B no redujeron el ictus; la revisión Cochrane de 2017 halla una reducción pequeña (RR 0,90) y ninguna sobre infarto ni mortalidad. Además se reforzó el aviso sobre ácido fólico y embarazo (el CDC recomienda ácido fólico incluso con variantes de MTHFR) y se separó la deficiencia grave de MTHFR (rara, tratada por especialistas) de las variantes comunes. Sin dosis ni protocolos: la aplicación práctica es de pensamiento crítico.
- *Top Dog*: se eliminó un contraste paracaidistas/bailarines que las propias fuentes contradicen, se corrigió un apellido (Zweigenhaft), se dejó de llamar «independiente» a un estudio con Jamieson como coautor, y el ejemplo de Kumar queda rotulado como de la biblioteca (no consta que el libro lo cite). La lección de los hermanos (L6) es la más débil: su base es la sinopsis editorial y no se localizó el capítulo; la lección lo dice.
- Los dos: 11 de 18 preguntas de *Top Dog* tenían la correcta como opción más larga (el lint no lo detecta); se equilibraron.

**Visuales:** 12 diagramas (uno por lección) y 2 mapas (uno por libro); caché del service worker v73.

**Aviso de proceso:** la persuasión (7 libros) la incorporó otra sesión el 2026-10-23 con otra estructura y menos lecciones; mis paquetes verificados de esos 7 no se cargaron (los ids deterministas coinciden y `alta` no sobrescribe). Quedan pendientes de decisión del usuario.

## Auditoría de los 7 libros de persuasión publicados por otra sesión (2026-10-24)

Los 7 libros de la sección «Cuarta tanda, hecha en otra sesión» (*Power*, *Scientific Advertising*, *The Catalyst*, *Motivational Interviewing*, *How to Have Impossible Conversations*, *Influence Is Your Superpower*, *Yes!*) estaban ya publicados cuando se pidió esta auditoría. Se auditaron tal como estaban en la BD con un verificador independiente por libro (búsqueda web; ninguno pudo leer el texto de los libros), se redactaron las correcciones como ediciones por campo (nunca se reescribió un libro entero), se aplicaron con SQL literal y se comprobaron con huellas md5 (0 diferencias) y se repasaron con un segundo verificador distinto, seguido de una última tanda de retoques menores. Ningún libro se ocultó durante el proceso.

| Libro | Hallazgos de la 1.ª auditoría | Lo más relevante que se corrigió |
|---|---|---|
| *Power* | 0 ERROR, 10 DUDA | «se apoya sobre todo en casos» (el libro cita también investigación); mecanismos y acumulación del poder rotulados como lectura nuestra; distractores caricaturescos rehechos |
| *Scientific Advertising* | 5 ERROR, 13 DUDA | título «la especificidad supera **siempre**…»; «introdujo» las pruebas (Hopkins generalizó la práctica de la venta por correo); «precisión matemática/certeza»; conexiones erróneas con Cialdini y Kahneman; caso de la cerveza (Schlitz, *My Life in Advertising*) con fuente |
| *The Catalyst* | 0 ERROR, 9 DUDA | notas de la biblioteca sin rotular; tensión «fuentes independientes» (Centola) resuelta como lectura nuestra; dos preguntas respondibles sin la lección |
| *Motivational Interviewing* | 0 ERROR, 12 DUDA | título de L2 decía «compadecer» (*compassion* es «compasión»); absolutos; Cochrane CD008063 (93 estudios, 2023) y Lundahl 2010 (119 estudios) como notas de la biblioteca, certeza «de muy baja a moderada» |
| *How to Have Impossible Conversations* | 2 ERROR, 18 DUDA | conexión con Popper (contradice lo que Popper decía de las definiciones); frase sin fuente sobre la conducta de los autores; críticas de recepción reducidas a lo respaldado (Perry, The Critic, 2020) |
| *Influence Is Your Superpower* | 2 ERROR, 18 DUDA | **mecanismo invertido** en L3 y en una pregunta (quien pide subestima lo incómodo que le resulta al otro negarse; Flynn y Lake 2008, Bohns 2016, como nota de la biblioteca); permiso para negarse con evidencia modesta y discutida (Carpenter 2013; metaanálisis posterior de 2023) |
| *Yes!* | 4 ERROR, 17 DUDA | estudio de Strohmetz mal descrito (chocolate con la cuenta, no «cesta de caramelos a la vista»); miedo que «paraliza» (Witte y Allen 2000; Tannenbaum 2015 no halla circunstancias contraproducentes); descripción del libro con «cada uno apoyado en un experimento» |

**Patrones repetidos** (útiles para el generador): títulos y cuerpos con absolutos («siempre», «nunca»); conexiones cruzadas sin rotular o con tesis ajenas mal atribuidas; notas de la biblioteca presentadas como críticas del libro; distractores con absolutos que permiten acertar sin la lección; correcta más larga (el lint no lo detecta del todo). Los paquetes verificados que preparé antes de saber que ya estaban publicados (`/tmp/…/libros4/`) no se cargaron: los ids deterministas coinciden y `alta` no sobrescribe.

**Visuales:** los 33 diagramas y 7 mapas de esos libros (hechos por la otra sesión sobre el texto previo a la corrección) se revisaron contra el texto actual y se reescribieron todos: quitados absolutos y afirmaciones que la lección ya no hace, pies con la cautela de la autocorrección actual; caché v74.

## Sexta entrega (2026-10-24): primera tanda de las listas «libros vistos en X» y «recomendaciones de Mente fría»

Triage de 136 libros de las dos listas del usuario: 52 ya estaban en la biblioteca, ~19 se dejaron fuera por evidencia floja o hype (Scott Adams, *Start with No*, Nardone, *Stealing Fire*, *Opening Skinner's Box*, *Storyfulness*, *Hipercomplejidad*, *Beyond Self-Interest*, *The Introvert Advantage*, *The Education of a Speculator*…, aparcados a petición del usuario) y ~75 merecían entrar «progresivamente». Esta primera tanda son los 10 de mayor prioridad. Pipeline: generador (con `lecciones-aprendidas.md` de las auditorías) → verificador independiente → corrector → segunda verificación si hubo ERROR de contenido → retoques → carga en borrador (`SIN_PUNTOCOMA=1 … alta`, bloques de ≤12 KB) → huellas con 0 diferencias → publicación → visuales. Ningún generador pudo leer el texto de los libros (reseñas, índices, entrevistas y los estudios originales); la confianza es **media** en todos y las lecciones lo dicen.

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Thorndike | *The Outsiders* | Economía y Mercados / Economía | 6 / 24 |
| Stanley y Lehman | *Why Greatness Cannot Be Planned* | Pensamiento y Civilización / Epistemología | 6 / 18 |
| Roberts | *Wild Problems* | Pensamiento y Civilización / Filosofía | 5 / 15 |
| Mlodinow | *The Drunkard's Walk* | Pensamiento y Civilización / Epistemología | 7 / 21 |
| Festinger, Riecken y Schachter | *When Prophecy Fails* | Psicología y Conducta / Social | 6 / 18 |
| Schulz | *Being Wrong* | Psicología y Conducta / Cognitiva | 5 / 15 |
| Ridley | *The Rational Optimist* | Economía y Mercados / Economía | 7 / 21 |
| Poundstone | *Fortune's Formula* | Economía y Mercados / Economía | 5 / 15 |
| Chancellor | *Devil Take the Hindmost* | Economía y Mercados / Economía | 5 / 15 |
| Aron | *The Highly Sensitive Person* | Psicología y Conducta / Cognitiva | 5 / 15 |

**Hallazgos de los verificadores que cambiaron el contenido** (ERROR de contenido, con segunda verificación): *Devil Take the Hindmost* situaba la Ley de Burbujas (sanción real el 11 de junio de 1720) después del colapso; *The Outsiders* mezclaba usos y fuentes del capital (el esquema de Thorndike son cinco usos y tres fuentes; «vender la compañía» no figura) y una pregunta no tenía única correcta; *The Rational Optimist* decía que «las ideas tienen sexo» da nombre al libro y describía su postura climática como causa humana «parcial» (su autodefinición es «lukewarmer»: real, mayormente humano, improbablemente peligroso); *Being Wrong* atribuía a Talarico y Rubin (2003) un resultado que no midieron (centrales mejor que periféricos); *The Highly Sensitive Person* decía que el libro «insiste en los costes» y confundía los dos grupos de 1997 con los tres de Lionetti 2018; *When Prophecy Fails* omitía la objeción reciente de Kelly (2026, en línea 2025) y afirmaba que los observadores «evitaban dirigir el grupo»; *The Drunkard's Walk* decía que Miller y Sanjurjo (2018) hallaban un efecto «modesto» y rotulaba Sally Clark como ajeno al libro.

**Patrón repetido (otra vez):** en 8 de 10 borradores la opción correcta era la más larga en muchas preguntas (el lint no lo detecta del todo) y los distractores llevaban absolutos o se descartaban por sentido común; las notas de la biblioteca se presentaban a veces como críticas ya conocidas del libro.

**Visuales:** 57 diagramas (uno por lección) y 10 mapas; caché del service worker v75.

## Séptima entrega (2026-10-24): segunda tanda de las listas del usuario

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Housel | *Same as Ever* | Economía y Mercados / Economía | 5 / 15 |
| Klein | *Seeing What Others Don't* | Psicología y Conducta / Cognitiva | 5 / 15 |
| Mandelbrot y Hudson | *The (Mis)Behavior of Markets* | Economía y Mercados / Economía | 5 / 15 |
| Parrish | *Clear Thinking* | Pensamiento y Civilización / Epistemología | 6 / 18 |
| Kindleberger | *Manias, Panics, and Crashes* | Economía y Mercados / Economía | 6 / 18 |
| Perrow | *Normal Accidents* | Pensamiento y Civilización / Epistemología | 6 / 18 |
| Konnikova | *The Confidence Game* | Psicología y Conducta / Social | 5 / 15 |
| Guyenet | *The Hungry Brain* | Neurociencia y Biología / Neurociencia | 6 / 21 |
| Yong | *I Contain Multitudes* | Neurociencia y Biología / Biología y Longevidad | 7 / 14 |
| Goldacre | *Bad Science* | Pensamiento y Civilización / Epistemología | 6 / 18 |

**Hallazgos de los verificadores que cambiaron el contenido** (con segunda verificación cuando hubo ERROR de contenido): *The Confidence Game* atribuía a «reciprocidad» y a un estudio sin identificar lo que es el pie en la puerta (Freedman y Fraser 1966, compromiso y coherencia; el nombre salió mal escrito en la primera corrección) y daba los capítulos como «uno por etapa»; *I Contain Multitudes* atribuía a Turnbaugh 2006 el estudio de 12 obesos (es de Ley, Turnbaugh, Klein y Gordon) y afirmaba que el pulgón eliminó genes duplicados (el genoma muestra complementariedad con *Buchnera*); *The Hungry Brain* atribuía a *Publishers Weekly* «seis indicaciones» sin fuente y tenía vaga la crítica a Walker (Guzey 2019); *Normal Accidents* citaba una crítica a informes del sector eléctrico que ninguna fuente confirma; *Bad Science* daba dos importes incompatibles de las costas del caso Rath y un distractor que imputaba una falsificación a una persona real. *The (Mis)Behavior of Markets*: sin errores de hechos; se precisaron Hurst, GARCH, Lo (1991) y el matiz de media-varianza.

**Patrón repetido (otra vez):** en casi todos los borradores la opción correcta era la más larga y las explicaciones decían «las otras opciones»; hubo que igualar longitudes en todas las preguntas, no solo en las señaladas.

**Visuales:** 57 diagramas (uno por lección) y 10 mapas; caché del service worker v77.

## Octava entrega (2026-10-24): tercera tanda de las listas del usuario

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Nagoski y Nagoski | *Burnout* | Psicología y Conducta / Juego y bienestar | 5 / 15 |
| Lefèvre | *Reminiscences of a Stock Operator* | Economía y Mercados / Economía | 6 / 18 |
| Warburton | *A Little History of Philosophy* | Pensamiento y Civilización / Filosofía | 6 / 18 |
| Mukherjee | *The Emperor of All Maladies* | Neurociencia y Biología / Biología y Longevidad | 6 / 18 |
| Ramachandran y Blakeslee | *Phantoms in the Brain* | Neurociencia y Biología / Neurociencia | 6 / 18 |
| Binmore | *Game Theory: A Very Short Introduction* | Economía y Mercados / Economía | 8 / 24 |
| Fine | *Testosterone Rex* | Psicología y Conducta / Social | 5 / 15 |
| Heath y Heath | *Switch* | Desarrollo Humano / Mentalidad | 6 / 18 |
| Sandel | *Justice* | Pensamiento y Civilización / Filosofía | 7 / 21 |
| Carroll | *Endless Forms Most Beautiful* | Neurociencia y Biología / Biología y Longevidad | 6 / 18 |

**Hallazgos de los verificadores que cambiaron el contenido** (con segunda verificación cuando hubo ERROR de contenido): *The Emperor of All Maladies* atribuía a Fisher una comparación con la mastectomía radical (era la total; la radical de Halsted fue el ensayo de Veronesi) y sobrevendía RAS 1982 («una mutación puede bastar»); *Phantoms in the Brain* decía que el efecto del agua fría «se comunica en un solo paciente» (falso en general) y llamaba «posterior» a Chan 2007; *Switch* llamaba «independiente» a la revisión Cochrane de 2015 (incluye 13 de 72 estudios de Wansink), situaba mal el relato de los guantes y daba «dos comunidades» donde el estudio de 1998 solo confirma una; *Endless Forms* citaba un «comentario de Nature de 2006» que no se localiza, tomaba Shapiro 2004 como posterior al libro y atribuía a Ronshaugen, McGinnis y McGinnis lo que es de Galant y Carroll (onicóforo); *Justice* tenía una contradicción interna sobre las tres vías y atribuía a *Justice* lo que Sandel dice en *Liberalism and the Limits of Justice* (1982); *Testosterone Rex* atribuía las cifras de Hyde 2005 a un resumen y mezclaba quién sostiene el relato criticado; *Reminiscences* incluía el método de la muerte de Livermore (se quitó); *Game Theory* tenía una frase duplicada y sobrevendía el teorema popular y la aproximación de Rubinstein (Binmore, Rubinstein y Wolinsky 1986).

**Cautelas que se mantienen:** no se pudo leer el texto de ninguno de los libros (todo lo atribuido viene de reseñas, índices y resúmenes). En *Justice* los dos verificadores discreparon sobre si la pareja equidad/degradación es de *Justice* o de *What Money Can't Buy*; se dejó como «lectura nuestra». En *Switch* se quitó el «424» de los guantes porque no se pudo verificar. En *Testosterone Rex* las cifras de Hyde van como «aprox.» según fuentes secundarias.

**Patrón repetido (otra vez):** la opción correcta era la más larga y las explicaciones decían «las otras opciones» en casi todos los borradores.

**Visuales:** 63 diagramas (uno por lección) y 10 mapas; caché del service worker v79.

## Novena entrega (2026-10-24): cuarta tanda de las listas del usuario

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Thorp | *A Man for All Markets* | Economía y Mercados / Economía | 7 / 21 |
| Martin | *Money: The Unauthorized Biography* | Economía y Mercados / Economía | 6 / 18 |
| Bernays | *Propaganda* | Psicología y Conducta / Influencia | 5 / 15 |
| Sutherland | *Alchemy* | Psicología y Conducta / Influencia | 5 / 15 |
| Shell | *Bargaining for Advantage* | Psicología y Conducta / Interpersonal | 7 / 22 |
| Meyer | *The Culture Map* | Psicología y Conducta / Interpersonal | 6 / 17 |
| Gallwey | *The Inner Game of Tennis* | Desarrollo Humano / Mentalidad | 5 / 15 |
| Mukherjee | *The Gene* | Neurociencia y Biología / Biología y Longevidad | 7 / 21 |
| Dawkins | *The Ancestor's Tale* | Neurociencia y Biología / Biología y Longevidad | 6 / 18 |
| Bakewell | *At the Existentialist Café* | Pensamiento y Civilización / Filosofía | 7 / 21 |

**Hallazgos de los verificadores que cambiaron el contenido** (con segunda verificación cuando hubo ERROR de contenido): *The Inner Game of Tennis* describía mal la réplica de Masters (era de Hardy, Mullen y Jones 1996 y fue una réplica controlada en la línea de Masters) y llamaba «manuscrito» a McKay et al., ya publicado en 2024 en *Psychological Bulletin*; *The Gene* decía que Asilomar dejó fuera a juristas y periodistas (asistieron abogados y unos 16 periodistas), atribuía a Ritchie un «lapsus de rigor» que no dijo, y citaba un libro de Woloshin que no está en la biblioteca; *A Man for All Markets* afirmaba que Kelly hace crecer el capital «sin riesgo de quedarse sin él», citaba a Taleb con títulos fuera del corpus y describía mal la apelación de *United States v. Regan*; *At the Existentialist Café* atribuía al libro o a reseñas cosas que no se localizan (Irish Times, Summit Daily, Globe and Mail), un anacronismo sobre Argelia y que Heidegger dejó el rectorado «de forma abrupta»; *Money* citaba una objeción de «Eric Lonergan» que no existe y mezclaba las atribuciones de Hummel y Murphy; *Bargaining for Advantage* conservaba una frase de un lector de Goodreads sobre las inclinaciones éticas de Shell y atribuía a *Nudge* que las opciones por defecto «operan como anclas»; *Propaganda* incluía un distractor que atribuía a Goebbels un relato en sus diarios (se quitó); además, el encargo inicial proponía «Torches of Freedom» como ejemplo, pero es de 1929, posterior al libro de 1928, y el generador lo detectó y lo trató como no confirmado; *Alchemy* recogía un hotel con piscina y «mejores interiores» de Eurostar que no se localizan; *The Culture Map* tenía autores relacionados que no aparecían en sus conexiones y colocaciones de países como hechos; *The Ancestor's Tale*: sin errores, solo matices (Ensatina, Chang, Whelan 2017).

**Cautelas que se mantienen:** no se pudo leer el texto de ninguno de los libros (todo viene de reseñas, índices y resúmenes). En *Money*, la reseña de Selgin (Cato/Barron's) no se pudo leer entera. En *The Gene*, la reseña de Ritchie en *The Spectator* tampoco (muro de pago). En *A Man for All Markets*, el fallo de *Regan* se conoce por resúmenes. En *A Man for All Markets*, el «tres meses perdedores en unos 230» no se localizó y quedó como «muy pocos meses perdedores», atribuido a reseñas.

**Patrón repetido (otra vez):** la opción correcta era la más larga y las explicaciones decían «las otras opciones» en casi todos los borradores; además, los correctores dejaron a veces afirmaciones nuevas que los segundos verificadores tuvieron que volver a corregir (Asilomar, McKay).

**Visuales:** 69 diagramas (uno por lección) y 10 mapas; caché del service worker v81.

**Publicación de los cruces:** los 10 cruces (`articulos` con `tipo`) se publicaron en esta sesión tras la fusión del PR #29; los 11 ensayos antiguos de marzo siguen ocultos.

## Décima entrega (2026-10-25): quinta tanda de las listas del usuario

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Vance | *Suggestible You* | Neurociencia y Biología / Neurociencia | 5 / 15 |
| Chancellor | *The Price of Time* | Economía y Mercados / Economía | 5 / 15 |
| Tannen | *You Just Don't Understand* | Psicología y Conducta / Interpersonal | 5 / 15 |
| Grant | *Hidden Potential* | Desarrollo Humano / Crecimiento Personal | 6 / 18 |
| Rilke | *Cartas a un joven poeta* | Desarrollo Humano / Crecimiento Personal | 6 / 18 |
| Eghbal | *Working in Public* | Economía y Mercados / Economía | 6 / 18 |
| Panda | *The Circadian Code* | Neurociencia y Biología / Biología y Longevidad | 7 / 21 |
| Sanders | *Every Patient Tells a Story* | Neurociencia y Biología / Biología y Longevidad | 6 / 18 |
| Dawkins | *The Extended Phenotype* | Neurociencia y Biología / Biología y Longevidad | 7 / 23 |
| Haselton | *Hormonal* | Neurociencia y Biología / Neurociencia | 5 / 15 |

**Hallazgos de los verificadores que cambiaron el contenido** (con segunda verificación cuando hubo ERROR de contenido; *Hormonal* necesitó cuatro): *Letters to a Young Poet* decía que no se podía confirmar la publicación de las cartas de Kappus (las localizó Unglaub y se publicaron en alemán en 2019) y conectaba con autores fuera del corpus; *Working in Public* presentaba las «cuatro vías» como del libro (ahora «lectura nuestra»), atribuía a Benkler lo que Benkler ya decía sobre el coste de integración y llevaba una crítica de lectores que no se localiza; *Every Patient Tells a Story* hablaba de «medicina de familia norteamericana» (Marvel incluye Canadá), describía mal la reseña del JCI (Foster 2010) y daba por «aportó el diagnóstico» lo que Hampton llama «útil»; *The Extended Phenotype* atribuía a Dawkins y Krebs 1979 la tesis de las señales como manipulación (es de 1978); *The Circadian Code* decía 2010 para una valoración de la IARC hecha en 2007 y no recogía la publicación posterior, revisada por pares, del resumen de la AHA 2024; *Hormonal* describía mal los artefactos de Wood et al. 2014, las cifras de Arslan, la corrección de «2023», a Gangestad 2019 y el método de Haselton 2007 (las auditorías 2 y 3 se contradijeron en detalles finos, así que se redujo a afirmaciones generales que la cuarta auditoría confirmó); *Suggestible You*, *The Price of Time*, *You Just Don't Understand* y *Hidden Potential* solo tuvieron errores de forma y atribuciones suavizadas (p. ej. la «farmacia interna» pasa a imagen nuestra; d = 0,33 de las interrupciones intrusivas en lugar de «algo mayor»).

**Cautelas que se mantienen:** no se pudo leer el texto de ninguno de los libros (reseñas, índices, fichas de editorial y resúmenes). Dos cifras o datos se declaran sin fuente primaria: los 18 s de Beckman y Frankel se retiraron; el título de la réplica de Woolley, Kim y Malone (2018) en *Hidden Potential* lo añadió un corrector sin que un verificador lo contraste. En *The Circadian Code* el 3,5 % del piloto de Gill y Panda solo consta en la nota de prensa del Salk. En *Working in Public* no se pudo leer la política de LLVM, solo citas. Nada de los asuntos personales de los autores entra en las lecciones.

**Patrón repetido (otra vez):** la opción correcta más larga, explicaciones con «las otras opciones», distractores que imputaban hechos falsos a personas reales (Ostrom, Hull, Poulin, Gould y Lewontin), y correctores que reescribían con datos nuevos que luego había que volver a corregir (*Hormonal*).

**Visuales:** 64 diagramas (uno por lección) y 10 mapas; caché del service worker v83.

## Undécima entrega (2026-10-25): sexta tanda de las listas del usuario

Los restantes de las tres listas del usuario que no estaban aparcados (20 libros: 109 lecciones, 333 preguntas). Siguen aparcados, como se acordó, *The Bitcoin Standard*, los dos de Rothbard, *Debt*, *The Almanack of Naval Ravikant*, *The Systems Bible*, *The Education of a Speculator* y *Beyond Self-Interest*, y la tanda B de unos 16 libros de salud, dieta y negocios con base anecdótica.

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Cabane | *The Charisma Myth* | Psicología y Conducta / Interpersonal | 5 / 16 |
| Lavingia | *The Minimalist Entrepreneur* | Economía y Mercados / Economía | 6 / 18 |
| Chancellor (ed.) | *Capital Returns* | Economía y Mercados / Economía | 5 / 15 |
| Hayek | *The Use of Knowledge in Society* | Economía y Mercados / Economía | 5 / 15 |
| Sivers | *How to Live* | Desarrollo Humano / Crecimiento Personal | 4 / 12 |
| Spector | *Spoon-Fed* | Neurociencia y Biología / Biología y Longevidad | 4 / 12 |
| Thorp | *Beat the Dealer* | Economía y Mercados / Economía | 6 / 18 |
| Sacks | *The Man Who Mistook His Wife for a Hat* | Neurociencia y Biología / Neurociencia | 6 / 18 |
| Camus | *El mito de Sísifo* | Pensamiento y Civilización / Filosofía | 7 / 23 |
| Millerd | *The Pathless Path* | Desarrollo Humano / Crecimiento Personal | 4 / 12 |
| Poundstone | *Prisoner's Dilemma* | Economía y Mercados / Economía | 6 / 18 |
| Platón | *The Last Days of Socrates* | Pensamiento y Civilización / Filosofía | 6 / 18 |
| Lakoff | *Don't Think of an Elephant!* | Psicología y Conducta / Social | 5 / 15 |
| Pirie | *How to Win Every Argument* | Pensamiento y Civilización / Epistemología | 7 / 21 |
| Schopenhauer | *El arte de tener razón* | Pensamiento y Civilización / Epistemología | 5 / 15 |
| Miller y Davidow | *The Logic of Sports Betting* | Economía y Mercados / Economía | 5 / 15 |
| Harris | *Trading and Exchanges* | Economía y Mercados / Economía | 5 / 15 |
| Malhotra y Bazerman | *Negotiation Genius* | Psicología y Conducta / Interpersonal | 7 / 21 |
| Ronson | *The Psychopath Test* | Psicología y Conducta / Social | 5 / 18 |
| Yong | *An Immense World* | Neurociencia y Biología / Neurociencia | 6 / 18 |

**Hallazgos de los verificadores que cambiaron el contenido** (con segunda verificación en los casos con error de contenido o reescritura grande; *Hormonal*, de la tanda anterior, llegó a cuatro): *How to Live* tenía mal el subtítulo («Conclusion», no «Truth») y el año (2021 primera publicación, 2022 audiolibro y edición Hit Media) y atribuía a «las reseñas» la comparación con *Sum* de Eagleman, que es una inspiración declarada por el propio Sivers; *Trading and Exchanges* daba 2003 (la edición original es de octubre de 2002), atribuía a una ficha editorial una lista de participantes que no figura en ella y daba tres dimensiones de la liquidez donde Harris da cuatro; *The Man Who Mistook His Wife for a Hat* decía que el doctor P. confundió a su mujer con un sombrero (confundió su cabeza), citaba como textual una frase de Sacks que no consta y atribuía a Horgan un juicio no comprobado; *An Immense World* afirmaba que en otros vertebrados el canal TRPA1 no se caracteriza como sensor de calor (es falso: lo es en ranas, lagartos y pollo; lo discutido es el caso de los mamíferos) y decía que Walker no habla de otros animales; *The Last Days of Socrates* situaba la defensa de la *Apología* después del veredicto; *El mito de Sísifo* decía que Camus negaba que el mundo tuviera sentido en sí (escribe que «en sí mismo no es razonable» y que ignora si hay un sentido que lo trascienda); *Prisoner's Dilemma* atribuía a Perkins y Blitz un debate «abierto» que sobrevendía y confundía «Straightening the Record» (anuncio de pago en *The Nation*) con un texto de la BBC; *Spoon-Fed* incluía una lección sobre ZOE y la investigación de UnHerd sobre una persona viva y su empresa, que no se sostenía con varias fuentes (se redujo a una lección metodológica sin nombrar a nadie); *Negotiation Genius* llevaba una nota sobre la retractación de 2021 de un artículo de PNAS con Bazerman como coautor que insinuaba una responsabilidad que no se sigue (se eliminó); *The Pathless Path* fusionaba a Keynes y Paul Graham y recogía un episodio de la vida del autor sin confirmar; *How to Win Every Argument* atribuía al libro entradas y reseñas que no se localizan; *The Psychopath Test* generalizaba a «la comunidad científica» la crítica de una sola sociedad, atribuía a Cahalan más de lo que sostiene y daba la referencia de Banuazizi y Movahedi con los autores invertidos.

**Regla aplicada a personas reales:** ningún distractor, opción ni explicación imputa hechos no verificados a personas reales; lo discutido se presenta como discutido, y ante el desacuerdo entre verificadores se redujo la afirmación en vez de sustituirla por otra.

**Cautelas que se mantienen:**
- No se pudo leer el texto de ninguno de los libros (reseñas, índices, fichas de editorial, resúmenes y los estudios originales).
- Dos cifras se declaran «verificada» con la salvedad en la fuente porque el lint solo admite ese estado: 1945 y 1951 en *El mito de Sísifo* (entrevista conocida por fuentes secundarias; *El hombre rebelde* no consultado directamente).
- El campo `año` de *The Last Days of Socrates* es −380 (aproximación a la fecha de composición; el lint impide escribir un intervalo).
- En *The Man Who Mistook His Wife for a Hat* la crítica de Aviv (*The New Yorker*, diciembre de 2025) se conoce por cobertura secundaria; las dos frases en inglés entre comillas se declaran como citas literales de esa cobertura.
- *Spoon-Fed*: el libro se describe solo por reseñas y fichas; sin capítulos ni estudios atribuidos al libro. Confianza baja.
- *Negotiation Genius* y *The Pathless Path*: el contenido de capítulos concretos no se confirmó más allá de los títulos.
- *Capital Returns* y *The Minimalist Entrepreneur* son antologías o relatos de una gestora o un fundador con interés propio; las lecciones lo dicen en la autocorrección.
- Corregir cuando se pueda contrastar con el texto: el título de la réplica de Woolley, Kim y Malone (2018) en *Hidden Potential* (tanda anterior) lo añadió un corrector sin verificador.

**Patrón repetido (otra vez):** explicaciones con «las otras opciones», la opción correcta como la más larga y distractores con hechos falsos sobre personas reales; además, correctores que reescribían con datos nuevos que los segundos verificadores tuvieron que volver a corregir (*An Immense World*, *Prisoner's Dilemma*, *The Man Who Mistook His Wife for a Hat*).

**Visuales:** 109 diagramas (uno por lección) y 20 mapas; caché del service worker v85.

## Duodécima entrega (tanda 7: negocios, autoayuda y salud)

13 libros, 67 lecciones, 199 preguntas, 67 diagramas y 13 mapas; caché del service worker v86. Todos pasaron por verificador independiente, corrector y, tras cualquier error de contenido o reescritura grande, segunda (a veces tercera) verificación. Ninguno se publicó con un ERROR de contenido pendiente.

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Ferriss | *The 4-Hour Workweek* | Desarrollo Humano / Crecimiento Personal | 5 / 15 |
| Jarvis | *Company of One* | Economía y Mercados / Economía | 5 / 15 |
| Kaufman | *The Personal MBA* | Economía y Mercados / Economía | 6 / 18 |
| Hormozi | *$100M Offers* | Economía y Mercados / Economía | 6 / 18 |
| Gallo | *Talk Like TED* | Psicología y Conducta / Influencia | 6 / 16 |
| Fried y Heinemeier Hansson | *Rework* | Economía y Mercados / Economía | 5 / 15 |
| Sethi | *I Will Teach You to Be Rich* | Economía y Mercados / Economía | 5 / 15 |
| Manson | *The Subtle Art of Not Giving a F\*ck* | Desarrollo Humano / Crecimiento Personal | 6 / 18 |
| Holiday | *The Obstacle Is the Way* | Desarrollo Humano / Mentalidad | 6 / 18 |
| Bowman | *Move Your DNA* | Neurociencia y Biología / Biología y Longevidad | 4 / 8 |
| Huffington | *The Sleep Revolution* | Neurociencia y Biología / Neurociencia | 4 / 12 |
| Pollan | *Food Rules* | Neurociencia y Biología / Biología y Longevidad | 4 / 16 |
| McDougall | *Born to Run* | Neurociencia y Biología / Biología y Longevidad | 5 / 15 |

**Hallazgos de los verificadores que cambiaron el contenido:**
- *Food Rules*: la fórmula «Eat food. Not too much. Mostly plants.» no aparece «por primera vez» en *In Defense of Food* (ya estaba en el ensayo «Unhappy Meals», 2007); el libro nació de médicos que querían algo breve para sus pacientes, no de «padres»; la crítica de Guthman apunta sobre todo a *The Omnivore's Dilemma* y su aplicación a este libro es lectura nuestra; MacKendrick no tiene crítica directa a Pollan (queda solo como lectura afín).
- *Born to Run*: los distractores atribuían hechos falsos a Pickering y Bunn, Liebenberg, Rain Taxi y a los estudios de Lieberman de 2010 y 2020; se quitó una concesión de Liebenberg y un motivo sobre armas que no constan en ninguna fuente; Pickering y Bunn no cuestionan los proyectiles (lo documentado: rastreo, ambientes áridos, carroñeo); «pie más extendido» pasó a «pie más apuntado hacia abajo»; «tampoco muestran que el minimalista dañe» era demasiado tranquilizador (revisión de 2014: apoyo débil); se eliminó la fecha de Kirkus y los intervalos de la Cochrane no verificados.
- *Move Your DNA*: la reseña de KineSophy trata el problema del ser y el deber ser (la «falacia naturalista» es lectura nuestra); la aleta de las orcas libres no se afirma como «erguida» sin matiz (rara la colapsada fuera del cautiverio, con variación entre poblaciones); se quitaron atribuciones a «una reseña» no confirmadas.
- *The Sleep Revolution*: no se confirma que una reseña mencione zolpidem o sonambulismo; la crítica a *Why We Sleep* (Walker, 2017) es de Guzey (2019) y Gelman la comentó y respaldó, no hizo análisis propio; el índice consultado no tiene capítulo de tecnología (se atribuye a descripciones editoriales).
- *The Obstacle Is the Way*: críticas «de reseñas» sin fuente eliminadas o pasadas a lectura nuestra; «dicotomía» del control es en realidad «tricotomía» (Irvine); la fórmula de Hays es una «versión concisa»; el subtítulo se omite porque hay dos versiones según la edición; las causas estructurales pasaron a lectura nuestra.
- *Talk Like TED*, *The Personal MBA*, *$100M Offers*, *Rework*, *I Will Teach You to Be Rich*, *The Subtle Art*, *The 4-Hour Workweek* y *Company of One*: pasaron por verificación y corrección; el detalle de cada hallazgo no se anotó aquí (historial de la sesión).

**Cautelas que se mantienen:**
- No se pudo leer el texto de ninguno de los libros (reseñas, índices, fichas, resúmenes y estudios originales).
- Libros de salud (*Move Your DNA*, *The Sleep Revolution*, *Food Rules*, *Born to Run*): sin consejo médico, dietético, de sueño, de calzado ni de entrenamiento; las lecciones lo declaran y la aplicación práctica es de pensamiento crítico. *Move Your DNA* y *Born to Run* tienen confianza baja o media (se conocen por reseñas).
- El eje de *The Sleep Revolution* y de *Food Rules* («Neurociencia y Biología») no encaja del todo con libros de divulgación cultural y autoayuda; el lint solo admite los cinco ejes del corpus.
- Los verificadores no pudieron abrir las páginas originales (WebFetch bloqueado): todo se contrastó con resultados de búsqueda. Texto literal de Hays 5.20 y de *Food Rules*, no verificado.
- El año exacto en que Scrinis acuñó «nutricionismo» no se da.

**Libros donde conviene tener el texto a mano** (porque la lección depende de lo que el libro dice y solo hemos visto reseñas): *Born to Run* (qué dedica a la caza por persistencia, a Lieberman y a la dieta/salud de los rarámuri), *Move Your DNA* (texto literal sobre las orcas y el capítulo 3), *The Obstacle Is the Way* (títulos de capítulos y ejemplos), *Food Rules* (rangos de reglas por sección), *The Sleep Revolution* (capítulos sobre tecnología y somníferos).

**Patrón repetido (otra vez):** explicaciones con «las otras opciones», la opción correcta como la más larga, distractores con absolutos o con hechos falsos sobre personas reales, y críticas atribuidas a «reseñas» que los verificadores no localizan.

**Visuales:** 67 diagramas (uno por lección) y 13 mapas; caché del service worker v86.

## Decimotercera entrega (tanda 8: historia, economía del desarrollo, biología y Grit)

12 libros, 61 lecciones, 181 preguntas, 61 diagramas y 12 mapas; caché del service worker v87. Propuestos por mí y aprobados por el usuario para los sub-ejes con menos peso (Historia, Biología y Longevidad, Economía). Excluí a propósito *Predictably Irrational* (acusaciones de fraude en torno al autor) y no incluí a Harari (críticas de historiadores a *Sapiens*). Todos pasaron por verificador independiente y corrector, con segunda a cuarta verificación según el caso; ninguno se publicó con un error de contenido pendiente.

| Autor | Libro | Eje / sub_eje | Lecc. / preg. |
|---|---|---|---|
| Beard | *SPQR* | Pensamiento y Civilización / Historia | 5 / 15 |
| Frankopan | *The Silk Roads* | Pensamiento y Civilización / Historia | 5 / 10 |
| McNeill | *Plagues and Peoples* | Pensamiento y Civilización / Historia | 5 / 15 |
| Scheidel | *The Great Leveler* | Pensamiento y Civilización / Historia | 5 / 15 |
| Deaton | *The Great Escape* | Economía y Mercados / Economía | 5 / 15 |
| Banerjee y Duflo | *Poor Economics* | Economía y Mercados / Economía | 6 / 18 |
| Akerlof y Shiller | *Phishing for Phools* | Economía y Mercados / Economía | 5 / 15 |
| Oreskes y Conway | *Merchants of Doubt* | Pensamiento y Civilización / Epistemología | 5 / 15 |
| Wrangham | *Catching Fire* | Neurociencia y Biología / Biología y Longevidad | 5 / 18 |
| Weiner | *The Beak of the Finch* | Neurociencia y Biología / Biología y Longevidad | 5 / 15 |
| de Waal | *Mama's Last Hug* | Neurociencia y Biología / Biología y Longevidad | 5 / 15 |
| Duckworth | *Grit* | Desarrollo Humano / Crecimiento Personal | 5 / 15 |

**Hallazgos de los verificadores que cambiaron el contenido:**
- *The Silk Roads*: las críticas de la entrada de Wikipedia (Guha, Leonzini) no se pudieron contrastar con los originales y se atribuyen «según Wikipedia»; lo que se decía de Leonzini («refuerza la centralidad de Europa») no tenía respaldo (Wikipedia recoge que enfatiza las atrocidades europeas e ignora las eurasiáticas); se quitó la autoría de la reseña de Brown Pundits y una frase atribuida a Evans (LSE) que no aparece; «University of California Press» es el editor de la revista, no el autor de la reseña (es de Michael R. Drompp en *Studies in Late Antiquity*).
- *Plagues and Peoples*: Jones (2003) no apunta a McNeill por nombre; el artículo de Fancy y Green es de 2021 y habla de Bagdad (1258), no de «el asedio»; «critical community size» se asocia al trabajo de Bartlett de 1960 además del de 1957; «la genética probó la hipótesis» sobrevendía (la genética contrastó el origen geográfico de la cepa, no el mecanismo mongol).
- *The Great Leveler*: la reseña de Comegna (Cato Journal) es favorable y no se confirma que advierta de los casos soviético y maoísta; se eliminó una «conversación recogida por Oxfam» no localizada.
- *The Great Escape*: la reseña «wrong on aid» de Oxfam (marzo de 2014) es una reseña invitada de Ricardo Fuentes en el blog de Duncan Green; Green escribió después su propia réplica (abril de 2014).
- *Phishing for Phools*: lo de Galles (Independent Review) no coincidía con lo que se pudo leer; la analogía del aguacate sí es del libro; la distinción psicológico/informacional es del libro, no nuestra.
- *Merchants of Doubt*: el memorando de 1969 fue de una sola empresa (Brown & Williamson); se quitó una crítica de BioSocieties que no se pudo confirmar y la entrada del blog del INET se quedó solo como «entrada de blog».
- *SPQR*: no existe pieza de LARB sobre el libro (se citaba como fuente del 212); «fuente única» de Cicerón contradecía a Salustio; se quitó la lista de grupos que se atribuía a la editorial sin confirmar.
- *Catching Fire*: Roebroeks y Villa (PNAS 2011) revisan yacimientos europeos (~300.000-400.000 años), no el mundo; se quitaron atribuciones no confirmadas a The Councilor y «varias reseñas» (queda Savage Minds); «grasa y locomoción» son propuesta de Navarrete, no de Aiello y Wheeler.
- *The Beak of the Finch*: la inversión de la selección se midió sobre todo en los años posteriores a El Niño de 1982-83, no en «1983».
- *Mama's Last Hug*: Barbara King solo reprocha el optimismo sobre los zoos; el estudio sobre reconocimiento tras décadas es de Lewis, Wessling, Kano y colegas (PNAS 2023), no «de Kano».
- *Grit*: Maddi et al. (2012) hallaron que hardiness y grit aportan cada uno información propia sobre la retención y solo hardiness predice el rendimiento (el texto decía otra cosa); el efecto de las intervenciones de mentalidad de crecimiento se apoya en Sisk et al. (2018).
- *Poor Economics*: se quitaron la frase sobre réplicas de la escasez y la de «élites depredadoras» por no localizar la fuente.

**Incidencia de carga:** al cargar *Plagues and Peoples* la comprobación con huellas detectó que el agente había «corregido» una palabra del texto («mongol» → «mongola»). Se resolvió cambiando el paquete a «mongola» (es lo correcto en español) y la comprobación quedó en 0 diferencias. A los cargadores siguientes se les pidió expresamente no corregir ni una palabra.

**Cautelas que se mantienen:**
- No se pudo leer el texto de ninguno de los libros (reseñas, índices, fichas y estudios originales); los verificadores trabajaron con extractos de búsqueda porque WebFetch estaba bloqueado.
- Varias críticas de *The Silk Roads* y los datos de reseñas de *The Great Leveler*, *Merchants of Doubt* y *Mama's Last Hug* se conocen solo por fragmentos; las lecciones lo indican.
- *Catching Fire* es una hipótesis discutida y la lección 5 (cocina, pareja, reparto de tareas) es la más especulativa; sin consejo dietético.
- Las cifras de Bartlett (1957 y 1960) constan como «verificadas» porque el lint solo admite ese estado, con fuentes que dicen que la atribución del concepto procede de revisiones posteriores.

**Libros donde conviene tener el texto a mano:** *The Silk Roads* (qué dice de verdad sobre Persia, el petróleo y la peste negra), *Plagues and Peoples* (capítulo mongol y tratamiento de América), *Mama's Last Hug* (cómo trata la distinción emoción/sentimiento), *The Great Escape* (si describe la disputa Sachs–Easterly), *Phishing for Phools* (capítulos 3 en adelante) y *Catching Fire* (respuesta de Wrangham a las objeciones).

**Visuales:** 61 diagramas (uno por lección) y 12 mapas; caché del service worker v87.

## Seguridad de la base (propuesta, sin aplicar)

Revisión del esquema de Supabase del proyecto: 25 tablas con RLS desactivado, de las cuales usa la app `repaso`, `eventos`, `compromisos`, `perfil_usuario`, `articulos` y las del módulo observatorio (`esquemas/observatorio.html`). Propuesta de SQL en `supabase/seguridad_rls.sql`; no se ha ejecutado. Límite del modelo: la app entra con la clave pública y `usuario_id='default'`, así que la protección real exigiría activar Supabase Auth.

## Ampliación de lecciones cortas (octubre 2026)

Se ampliaron **todas las lecciones activas de menos de 1.200 caracteres**, en dos fases: 63 libros (≈ 360 lecciones de menos de 900 caracteres) y otros 80 libros (237 lecciones de 900–1.199 caracteres, varios ya tocados en la primera fase). Cada lección pasó a ~1.800–2.700 caracteres (tope duro 2.700). Hoy no queda ninguna lección activa por debajo de 1.200.

**Proceso (el mismo de los libros nuevos):** un expansor escribe el cuerpo nuevo conservando íntegro el texto antiguo y rotulando lo añadido («Fuera del libro…», «Lectura nuestra:», «Nota de la biblioteca:», «Según resúmenes…»); un verificador independiente comprueba con búsqueda web cada afirmación nueva, el `md5` del texto antiguo y las preguntas existentes; un corrector aplica los hallazgos; la carga usa un `update` por lección con guarda `md5(cuerpo)` del texto antiguo y se comprueba después la huella del texto cargado contra el texto final (0 diferencias en todas las cargas de ambas fases). Ninguna pregunta cambió de respuesta correcta.

**Hallazgos de los verificadores que cambiaron el contenido (selección):**
- Errores de hecho corregidos antes de cargar (fase 1): caballitos de mar → pez pipa (*The Evolution of Desire*); resultado de Tetlock invertido (*The Most Important Thing*); cifra de Tamiflu (*Bad Pharma*); Solon y el ingreso del padre (*The Son Also Rises*); fecha de muerte de Graeber (*Bullshit Jobs*, texto antiguo); «miles de penaltis» (*The Art of Strategy*, texto antiguo); «elección inducida» (*Nudge*, texto antiguo); frase atribuida a Jackall que no está en la entrevista (*Moral Mazes*).
- Errores de hecho corregidos antes de cargar (fase 2): Churchill «en minoría» en Múnich (se abstuvo; 366–144) en *Lead Yourself First*; Joffre sí esperaba el paso alemán por Bélgica en *The Guns of August*; el libro no «añade un mecanismo» a Friedman (*Hidden Games*); resultado de la acción punitiva invertido en *Nonviolent Communication*; Sachs y Easterly atribuidos a una reseña que no lo dice (*Poor Economics*); atribución de «get along and get ahead» (*The Status Game*); Hoerger 2010/2012 y un escenario inexistente en Gilbert et al. 1998 (*Stumbling on Happiness*); fecha de *Poor Charlie's Almanack* (*Seeking Wisdom*); capítulo VIII.4 de Clausewitz (*De la guerra*); donación de órganos y la revisión de Rithalia (*Gut Feelings*); cifra 8 % de Golder y Tellis no sostenible (*Originals*); el coste físico está en el borrado, no en adquirir información (*The Information*, texto antiguo); «algo mejor que el azar» (*Expert Political Judgment*, texto antiguo).
- Decisiones de prudencia: se eliminó un párrafo sobre un vínculo comercial de una persona real (*Spoon-Fed*) y una atribución a un reseñista sin respaldo (*Power*).
- Cambios mínimos al texto antiguo (siempre solo en el texto final, registrados por el corrector): *Expert Political Judgment* L2, *The Information* L6, *Basic Economics* L5 («no hay consenso»), *Four Thousand Weeks* L5 («tres principios»), *Impossible Conversations* L5 (remisión a otro campo), *A Mind for Numbers* L1 (servicio militar), *De la guerra* L5 (Napoleón en Rusia), *Extraordinary Popular Delusions* L3 (Bubble Act) y *Gut Feelings* L4.
- Dos explicaciones de preguntas corregidas: *The Selfish Gene* («capítulo 11») y *Nudge* (norma social).
- Regla: en la app el campo `autocorreccion` se muestra como «El matiz»; ninguna lección debe remitir a una «nota crítica» ni a «la autocorrección».

**Revisión posterior de los pendientes (aplicada):**
- «Autocorrección» en preguntas: no es un fallo puntual. 657 preguntas activas de toda la biblioteca la mencionan en su enunciado o explicación; es la forma habitual de redactarlas y no se toca.
- *Seeing Like a State* L5 e *Historia del Pensamiento Económico II* L8 usan «autocorrección» como palabra normal (corregirse con la experiencia), no como remisión al campo: sin cambios.
- Remisiones reales al campo `autocorreccion`, quitadas (solo la cláusula): *The Vital Question* L6 («…como se verá en la autocorrección») y *The 4-Hour Workweek* L4 («…algo que se analiza en la autocorrección»).
- *De la guerra*: la pregunta «¿Qué campaña cita Clausewitz…?» pasó a «¿Qué campaña analizó Clausewitz…?» (misma respuesta: Napoleón en Rusia, 1812).

**Sigue pendiente / para revisar a mano:**
- *Four Thousand Weeks* L5 conserva la lista antigua de principios y el párrafo nuevo da otra lista de los resúmenes; ambas están rotuladas, pero conviene unificarlas.
- *How to Win Every Argument*: tres preguntas citan «notas de la biblioteca» que no están en el cuerpo (L3, L4 y L6).
- Lecciones anteriores con `<`/`>` (*Principles for Dealing with the Changing World Order* L3, *Trade Like a Stock Market Wizard* L9, *Consciousness and the Brain* L1, *The Selfish Gene* L3, esta con «rB > C»).
- Dudas menores de *A Mind for Numbers* L3 y L7 (fase 1) y de *Scarcity* L2.

**Cautelas:** nadie pudo leer el texto de los libros; lo atribuido a ellos se apoya en reseñas, índices y fichas, y así consta en las lecciones. Varios agentes de verificación recibieron instrucciones incrustadas en resultados de búsqueda y las ignoraron.

## Entrega de noviembre 2026: marcos, estatus y dinámicas de conversación + Mantak Chia (10 libros)

**Pedido:** una lista de 9 libros sobre marcos, estatus y dinámicas de superioridad en las conversaciones (solo los que no estuvieran) y, aparte, los libros de Mantak Chia, sobre todo *The Multi-Orgasmic Man*, sin descalificarlos por esotéricos. De la lista ya estaban *The Status Game*, *La presentación de la persona en la vida cotidiana*, *Never Split the Difference*, *Las 48 leyes del poder*, *Las leyes de la naturaleza humana* e *Influencia*. Se añadieron tres de la lista y siete de Chia; los manuales de artes marciales de Chia quedaron fuera por indicación del usuario.

| Libro | Eje / sub-eje | Lecciones · preguntas |
|---|---|---|
| *Impro* (Keith Johnstone, 1979) | Psicología y Conducta / Social | 6 · 18 |
| *Games People Play* / *Juegos en que participamos* (Eric Berne, 1964) | Psicología y Conducta / Interpersonal | 6 · 18 |
| *Pitch Anything* (Oren Klaff, 2011) | Psicología y Conducta / Influencia | 6 · 18 |
| *The Multi-Orgasmic Man* (Chia y Abrams Arava, 1996) | Desarrollo Humano / Crecimiento Personal | 6 · 18 |
| *The Multi-Orgasmic Couple* (Chia, Chia, Abrams Arava y Abrams, 2000) | ídem | 6 · 18 |
| *Taoist Secrets of Love* (Chia y Winn, 1984) | ídem | 6 · 18 |
| *Healing Love Through the Tao* (Chia y Chia, 1986) | ídem | 6 · 12 |
| *Taoist Ways to Transform Stress into Vitality* (Chia, 1985) | ídem | 6 · 18 |
| *Chi Self-Massage* (Chia, 1986) | ídem | 5 · 15 |
| *Awaken Healing Energy Through the Tao* (Chia, 1983) | ídem | 5 · 15 |

**Proceso:** el de siempre (generador, verificador independiente con búsqueda web, corrector, carga en borrador oculta, comprobación por huellas `md5` con 0 diferencias en los diez, y publicación). *Pitch Anything*, *Taoist Secrets of Love* y *Awaken Healing Energy* pasaron por una segunda verificación independiente porque la primera encontró errores de contenido. Ningún verificador pudo leer el texto de los libros: contrastaron con reseñas, índices y su conocimiento de las obras, así que lo no confirmado quedó atribuido («según el autor», «según los resúmenes») o suavizado.

**Criterio editorial de Chia (pedido por el usuario):** se trata como tradición práctica. La energía (*ching*, *chi*, *shen*), la Órbita Microcósmica y las correspondencias órgano-emoción se exponen como tesis del libro o de la tradición, nunca como hechos probados ni como disparates. La crítica (campo `autocorreccion`, «El matiz» en la app) separa lo que cada lector puede comprobar por sí mismo (relajación, respiración, suelo pélvico, atención) de lo difícil de contrastar, e indica qué haría falta para ponerlo a prueba, sin tono despectivo. **Sustituido el 22 dic 2026:** el matiz ya no pide pruebas a la tradición; la critica desde dentro (ver `docs/auditoria/2026-12-22-matiz/README.md`).

**Hallazgos de los verificadores que cambiaron el contenido:**
- *Pitch Anything*: el título de la lección 6 invertía el «marco de premio» (quien se cualifica es la otra parte); los marcos de poder, tiempo y analista se presentaban como estrategia de Klaff cuando son marcos que trae la otra parte y hay que contrarrestar; una pregunta atribuía al libro un «límite reconocido» que es crítica nuestra; la definición del punto de enganche y la «O» de STRONG no eran confirmables y se suavizaron a «según los resúmenes»; se quitó la idea de «pares» y la explicación por escasez quedó rotulada como lectura nuestra.
- *Impro*: el mecanismo por el que la máscara libera conducta («dejar de vigilar la imagen») era del generador y no de Johnstone: ahora el trance es de Johnstone y el mecanismo, lectura nuestra; se quitaron gestos de estatus y una frase sobre la simpatía no atribuibles; un distractor era defendible como bloqueo.
- *Games People Play*: «Pateme» → «Patéame»; el premio de ese juego ya no se describe como «injusticia»; se corrigió la fórmula del juego (gancho, respuesta, giro, desconcierto, premio) y «cesación» no es término de Berne; se añadió que revisiones recientes desde el propio campo del análisis transaccional afirman efectos de la terapia, con estudios de calidad dispar y sin validar los constructos de Berne, y que los estados del yo se apoyaron en estudios de Penfield, interpretación hoy descartada.
- Seguridad (todos los libros de Chia sobre energía sexual): se añadió que los estudios observacionales grandes asocian una eyaculación más frecuente con menor riesgo de cáncer de próstata (asociación, no causalidad; sin cifras), que no hay base de salud para espaciarla y que quien lo pruebe lo haga como experimento personal con sus controles médicos; que presionar el perineo o retener el aire puede dañar y no se recomienda; que las prácticas no son anticoncepción ni tratamiento de fertilidad ni de problemas prostáticos; y, en *Healing Love*, que el masaje de pechos no sustituye cribados ni consulta ante bultos. En *Chi Self-Massage* se ampliaron las precauciones oculares (globos oculares, glaucoma, desprendimiento de retina, cirugía reciente, lentes de contacto).
- *Taoist Secrets of Love*: una frase afirmaba que el libro «insiste en no apretar con fuerza»; no se podía sostener (sus técnicas incluyen esfuerzo fuerte) y se sustituyó por lo que sí se puede afirmar y la nota de que esta biblioteca no las recomienda.
- *Awaken Healing Energy*: no se pudo confirmar que los Seis Sonidos Curativos estén en este libro de 1983, así que se eliminó esa lección (quedan 5); la Sonrisa Interior se presenta como práctica del sistema de Chia. Un segundo verificador halló en el índice que «Secret of the Inner Smile» es un capítulo de este libro; se deja la redacción prudente.
- Autores: «Kabat-Zinn», «Gallwey», «Pfeffer» y «Fisher» no están en el corpus (`autores-corpus.json`); se sustituyeron por autores del corpus y se alinearon `autores_relacionados` y `conexion_cruzada`.
- Una atribución apócrifa («un espacio entre estímulo y respuesta» a Frankl) se sustituyó por una descripción de su tesis.

**Incidencia del proceso:** los generadores compartían un script (`gen.js`) en la carpeta común y se pisaron entre sí; un fichero (*Multi-Orgasmic Man*) quedó sin barajar, se volvió a barajar y se comprobó que el contenido era el verificado. Regla para la próxima vez: cada agente escribe en su propio directorio y con scripts de nombre único.

**Pendiente:** otros libros de Chia (los de artes marciales y qigong, descartados por ahora: *Iron Shirt Chi Kung*, *Bone Marrow Nei Kung*, *Fusion of the Five Elements*, *Tan Tien Chi Kung*, *Cosmic Healing*…).

## *Piense y hágase rico* (Napoleon Hill, 1937) — noviembre 2026

Añadido a petición del usuario: eje Desarrollo Humano / Mentalidad, 8 lecciones y 24 preguntas (los trece principios de Hill, los seis miedos, la «mente maestra», la transmutación y el sexto sentido, y una lección sobre la verificabilidad de los relatos fundacionales). Proceso habitual: un generador, un verificador independiente con búsqueda web (veredicto «corregir»: 1 error y 10 dudas), corrección, carga en borrador, huellas `md5` con 0 diferencias y publicación.

- **Tratamiento:** todo se expone como «Hill sostiene…» o «según Hill». El encargo de Carnegie, las entrevistas a «medio millar» de hombres ricos y la anécdota de Edwin Barnes se presentan como su versión; la crítica de la lección 8 recoge que su biógrafo, David Nasaw, no halló evidencia de que Carnegie y Hill se conocieran, y que la Fundación Napoleon Hill sostiene que sí. Críticas del resto: sesgo de supervivencia, falta de evidencia de la autosugestión, la transmutación y el sexto sentido, no falsabilidad y la culpabilización del individuo. Lo defendible (objetivo definido, persistencia, planes por escrito) se acota sin darle más respaldo del que tiene.
- **Errores corregidos:** la lección 7 llamaba «último» al capítulo del sexto sentido (en la edición de 1937 el último es el de los seis fantasmas del miedo); se afirmaba que la perseverancia es la «combinación de» siete elementos (Hill da más); «impregnar» iba entre comillas sin poder confirmarlo; conexiones con Kahneman y Munger demasiado laxas; la mención a *Burlar al Diablo* atribuía un «estilo de exposición» sin revisar esa obra.
- **Homonimia:** el Carnegie del relato es Andrew; el corpus tiene a Dale Carnegie. La lección 8 lo aclara.
- **Límite:** el verificador no pudo abrir el texto del libro ni encontró nada web sobre Barnes ni sobre las diferencias entre ediciones; esas partes quedan atribuidas y sin afirmar qué pasajes cambian.

## *Rodeado de idiotas* (Thomas Erikson, 2014) — noviembre 2026

Añadido a petición del usuario: Psicología y Conducta / Interpersonal, 5 lecciones y 15 preguntas (la premisa del libro, los cuatro colores, fortalezas y puntos ciegos, adaptar la comunicación, mezclas y contexto). Proceso habitual con dos verificaciones independientes (la primera: 1 ERROR de atribución y 8 DUDA; la segunda sobre el texto corregido: 0 ERROR y 5 DUDA menores, aplicadas), carga oculta, huellas `md5` con 0 diferencias y publicación.

- **Tratamiento editorial:** divulgación popular cuyo modelo de cuatro colores viene de la tradición DISC (Marston, *Emotions of Normal People*, 1928) y tiene un respaldo empírico débil frente a los cinco grandes. Todo se expone como «el modelo del libro»; cada lección lleva su crítica (validez y fiabilidad, efecto Barnum/Forer, encasillamiento, anécdotas sin estudio controlado, baja falsabilidad) y se recoge que psicólogos y divulgadores suecos lo han calificado de pseudociencia. Las aplicaciones hablan de conducta en una situación, nunca de etiquetar personas.
- **Límite:** ningún verificador pudo leer el libro ni hallar su índice; lo que se atribuye a capítulos concretos se suavizó o se eliminó. Confianza media.

## *The Hour Between Dog and Wolf* (John Coates, 2012) — noviembre 2026

Añadido a petición del usuario (portada enviada): Neurociencia y Biología / Neurociencia, 5 lecciones y 17 preguntas (el riesgo se decide también con el cuerpo, efecto ganador y testosterona, cortisol y estrés agudo frente a crónico, dopamina y anticipación, «entre el perro y el lobo» y la intuición). Proceso habitual: una verificación independiente (0 ERROR, 5 DUDA menores, suavizadas), carga oculta, huellas `md5` con 0 diferencias y publicación, más un esquema por lección y el mapa del libro.

- **Tratamiento editorial:** sin cifras ni citas literales salvo el dato de la muestra del estudio de Coates y Herbert (2008, 17 operadores). La dirección causal «ganar sube la testosterona y eso aumenta el riesgo» y el papel de la dopamina en los mercados se exponen como hipótesis de Coates; cada lección lleva su límite (evidencia humana desigual, muestras pequeñas, intuición fiable solo en entornos estables).
- **Límite:** el verificador no pudo leer el libro (solo reseñas y el estudio base); no se incluyeron las propuestas de política del autor. El marco novedad-incertidumbre-falta de control se atribuye a «la investigación que Coates recoge», no a él. Confianza media.

## Lote de 24 libros pedidos por el usuario — noviembre 2026

Lista del usuario (31 títulos + *Pilgrim at Tinker Creek* + 3 más). 9 ya estaban en la biblioteca y no se repitieron (*Antifrágil*, *Shop Class as Soulcraft*, *The Man Who Mistook His Wife for a Hat*, *Seeing Like a State*, *Thinking in Systems*, *Death and Life of Great American Cities*, *Walden*, *The (Mis)Behavior of Markets* = «Fractales y finanzas», *Cartas a Lucilio*). *Range* se detectó como duplicado en plena verificación y se descartó (error de comprobación inicial: el resultado de la consulta se perdió).

Publicados (todos con proceso completo: generador → verificador independiente con web → corrector → [segunda verificación si hubo ERROR] → carga oculta → huellas `md5` con 0 diferencias → publicación → un esquema por lección y mapa): *El lenguaje de patrones*, *Zen y el arte del mantenimiento de la motocicleta*, *Juegos finitos e infinitos*, *Divertirse hasta morir*, *La fatal arrogancia*, *El desasosiego de América*, *Surely You're Joking, Mr. Feynman!*, *Lo pequeño es hermoso*, *Tierra de hombres*, *Los ojos de la piel* (reclasificado a Pensamiento y Civilización / Filosofía), *Complicaciones*, *Cibernética y sociedad*, *El aroma del tiempo*, *El emboscado*, *El orden del tiempo*, *La dimensión oculta*, *La montaña viva*, *H de halcón*, *El leopardo de las nieves*, *El libro de los cinco anillos*, *El río de la vida*, *Pilgrim at Tinker Creek*, *Navegando en solitario alrededor del mundo*, *El libro del té*.

- **Errores (ERROR) encontrados por los verificadores y corregidos antes de publicar:** cargo y política atribuidos a la persona equivocada (Berry), autor homónimo (Karl/Michael Polanyi en Schumacher), escena de Feynman descrita al revés, tesis atribuida a Rovelli que él rechaza (universo de bloque), emboscado de Jünger presentado solo como pasivo, olfato clasificado como receptor de contacto (Hall). Los libros con ERROR pasaron una segunda verificación sobre el texto corregido.
- **Aprendido:** el generador falla sobre todo en nombres, cargos, capítulos y anécdotas de memoria, y en homónimos; el prompt (`tools/libros/prompts/generador.md`) incluye ahora esas lecciones. La lista `tools/libros/autores-corpus.json` está algo desactualizada respecto a la tabla `libros`.
- **Límite general:** ningún verificador pudo leer el texto íntegro de los libros (solo reseñas, fichas y búsqueda web); lo no confirmado se suavizó o se rotuló como lectura de la lección. Confianza media en todos.

## Visuales del lote de 12 (Lector/Grok)
Añadidos 66 diagramas (uno por lección) y 12 mapas para: Wilber, The Blueprint, Complex PTSD, *El sueño de un hombre ridículo*, Existentialism and Human Emotions, Livewired, *Memorias del subsuelo*, Superintelligence, Foundations of the Science of War, The Orchid and the Dandelion, Thought Reform, You Are Not Your Brain. Generados solo a partir del texto de las lecciones (sin fuentes externas), con lint sin rechazos. Los pies conservan los matices («según el autor», «hipótesis»). Revisión pendiente de ojo humano: la matriz de ortogonalidad de Superintelligence (celdas «Menos capaz» deducidas de «casi cualquier grado de inteligencia»).

## Lote 3 (6 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- La tabla rasa (Pinker), Un mundo feliz (Huxley), Las moléculas de la emoción (Pert), El efecto ganador (Robertson), La respuesta de relajación (Benson), El poder de los hábitos (Duhigg).
- Los hallazgos del verificador (atribuciones, afirmaciones científicas suavizadas, datos de la novela) se corrigieron antes de publicar.

## Lote 4 (6 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- Los 7 hábitos de la gente altamente efectiva (Covey), La guerra del arte (Pressfield), Can't Hurt Me (Goggins), El cuento de la criada (Atwood), El monje que vendió su Ferrari (Sharma), La semana laboral de 4 horas (Ferriss).
- Los hallazgos del verificador se aplicaron antes de publicar. En *El monje que vendió su Ferrari* se eliminaron elementos de la fábula que las búsquedas no confirmaron (jardín, faro, dharma) y la lección 2 se reescribió sin segunda verificación (solo reduce contenido). *La semana laboral de 4 horas* se presenta con cautela (anecdótico, sesgo de supervivencia, época).

## Lote 5 (6 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- Xenogénesis (Butler), Las penas del joven Werther (Goethe), Manufacturing Consent (Herman y Chomsky), La guía del autoestopista galáctico (Adams), El mar de la fertilidad (Mishima), The Bell Curve (Herrnstein y Murray).
- La ficción se presenta como lecturas temáticas. *Manufacturing Consent* y *The Bell Curve* exponen las tesis como tesis de los autores, con las críticas conocidas incluidas. *Autoestopista* necesitó 3 rondas de verificación y *El mar de la fertilidad* 2; los errores hallados se corrigieron antes de cargar.

## Lote 6 (6 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- Human Smoke (Baker), Las moléculas de la emoción (Pert), La respuesta de relajación (Benson), Un mundo feliz (Huxley), El poder de los hábitos (Duhigg), La tabla rasa (Pinker).
- *Human Smoke*, *Moléculas de la emoción*, *Tabla rasa* y *Respuesta de relajación* exponen las tesis como de sus autores, con las críticas conocidas incluidas. *Un mundo feliz* se presenta como lectura temática. Los hallazgos del verificador (todos de nivel DUDA) se corrigieron antes de cargar.
- *El poder de los hábitos*: la primera carga no coincidía con el JSON final (20 huellas distintas); se borró y recargó desde el SQL actual hasta obtener 0 diferencias.
- Incoherencia menor conocida: en *Moléculas de la emoción*, lección 5, una opción correcta aún dice «un masaje puede liberar», mientras que el texto dice «terapias corporales» (no es falso, solo menos preciso).

## Lote 7 (6 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- Game Changers (Asprey), Tools of Titans (Ferriss), Boundless (Greenfield), Tribe of Mentors (Ferriss), El chef de 4 horas (Ferriss), No More Mr. Nice Guy (Glover).
- *Game Changers* y *Boundless* (biohacking) tienen confianza baja y base sobre todo anecdótica con interés comercial de los autores; las lecciones lo señalan y presentan sus tesis como de los autores. Los libros de Ferriss se presentan como recopilaciones o consejos curados, no como método demostrado. *No More Mr. Nice Guy* se presenta como tesis clínica del autor (edición de 2003), no como diagnóstico reconocido.
- Los hallazgos del verificador (todos de nivel DUDA, sin ERROR) se corrigieron antes de cargar. En *Tribe of Mentors* se retiró un autor relacionado que no aparecía en la conexión cruzada.
- Nota menor: en *Boundless* el generador incluyó al propio autor (Greenfield) entre los autores relacionados (el lint lo admite).

## Lote 8 (5 libros publicados, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- *Der Fragebogen* (von Salomon), *El Kybalion* (Tres Iniciados, 1908), *Sartor Resartus* (Carlyle), *Sex, Time, and Power* (Shlain, 2003), *Deja de ser tú* (Dispenza, 2012).
- *Der Fragebogen* se presenta como relato propio del autor, con la crítica de la autojustificación (confianza media). *El Kybalion* se presenta como esoterismo, con su genealogía «hermética egipcia» discutida. *Sartor Resartus* es una lectura temática. *Sex, Time, and Power* es una hipótesis especulativa de un cirujano (no consenso científico). *Deja de ser tú* tiene confianza baja: sus afirmaciones sobre física cuántica y curación se presentan como tesis del autor con las críticas conocidas.
- Los hallazgos del verificador (DUDA) se corrigieron antes de cargar.
- **Descartado:** *Felicidad* (Osho). El verificador lo rechazó (3 ERROR, 6 DUDA): el título «Happiness: Finding Joy Within» y el año 2007 no corresponden a ningún libro real y las lecciones eran genéricas, sin anclaje en un texto concreto. Podría reintentarse con el título correcto («Alegría», 2004, o «Felicidad: la única riqueza verdadera», 2024).
- Aviso menor del lint en *Sex, Time, and Power* (lección 5, pregunta 1): un distractor tiene más solape textual con la lección que la opción correcta. El verificador confirmó que la clave es correcta; no se modificó.

## Lote 9 (6 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- *Models: Attract Women Through Honesty* (Mark Manson), *El camino del hombre superior* (Deida, 1997), *El varón domado* (Esther Vilar), *Fundamental Neuroscience* (Zigmond, Bloom, Landis, Roberts y Squire, eds., 1999), *Reflections of a Russian Statesman* (Pobedonostsev, 1896), *The Autobiography of Lincoln Steffens*.
- Confianza media en todos. *Models* se presenta como tesis del autor con base anecdótica y orientada a hombres (la descripción aclara que no es un manual general de relaciones). *Deida* expone sus tesis espirituales y de polaridad como tesis del autor, discutidas y sin respaldo empírico en el libro. *El varón domado* se presenta como ensayo provocador, con las críticas conocidas. *Fundamental Neuroscience* es un manual de edición colectiva (primera edición, 1999). *Pobedonostsev* se lee como documento de la reacción conservadora, en su contexto y con las críticas recibidas; el verificador halló un ERROR (Maquiavelo habría escrito *El príncipe* desde el poder, cuando lo hizo tras su destitución), que se corrigió y se reverificó (0 ERROR). *Steffens* es unas memorias con sesgos propios (p. ej. simpatía por la Revolución rusa).
- Los demás hallazgos del verificador (DUDA) se corrigieron antes de cargar. En varios libros se retiró un año o cifra que el lint no podía declarar.
- Aviso menor del lint en *El camino del hombre superior* (lección 1, pregunta 1): un distractor tiene más solape textual con la lección que la opción correcta. El verificador confirmó la clave; no se modificó.

## Lote 10 (5 libros, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- *The Life of John Marshall* (Beveridge, 1916–1919), *A Political and Social History of Modern Europe* (Hayes, 1916), *The Shortest-Way with the Dissenters* (Defoe, 1702), *The Life of Canning* (Temperley, 1905), *The Awakened Ape* (Pradas, 2016).
- Ningún libro tuvo ERROR; todos los hallazgos (DUDA) se corrigieron antes de cargar. *Defoe* se presenta como sátira por impostura (las frases del narrador no son tesis del autor); confianza media. *Marshall* y *Hayes* se presentan como obras de época con sus sesgos (nacionalismo/federalismo en Beveridge; manual escrito en plena guerra en Hayes); el verificador no pudo leer el texto de ninguno, por lo que las lecciones sobre su contenido son generales y las lecturas propias están marcadas como tales. En *Hayes* se retiró el alcance «1500-1815» del vol. I por no poder declararlo y confirmarlo.
- *Canning* (Temperley) y *The Awakened Ape* tienen confianza baja: el verificador solo pudo contrastar el libro con sinopsis y reseñas, así que las lecciones son lecturas generales y contexto histórico, con las tesis atribuidas al autor y las interpretaciones propias etiquetadas. *The Awakened Ape* tiene base anecdótica y las lecciones lo señalan.
- Nota: la lista de pendientes tiene entradas desactualizadas (p. ej. *El efecto ganador* ya estaba en la biblioteca).

## Lote 11 (4 libros publicados, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- *The Anglosphere Challenge* (Bennett, 2004), *The True History of the American Revolution* (Fisher, 1902), *Libérate de tóxicos* (Nicolás Olea, RBA, 2019), *Hard Times Create Strong Men* (Stefan Aarnio, 2019).
- *Anglosphere* y *Fisher* (confianza media) se presentan como tesis de sus autores, discutidas, con sus críticas; los hallazgos del verificador fueron DUDA menores y se corrigieron. *Libérate de tóxicos* tiene confianza baja: autor, título, editorial y año se confirmaron, pero el verificador no pudo contrastar el contenido por capítulos, así que las lecciones son lecturas generales de salud ambiental, con el principio de precaución y sus críticas, y lo atribuido a otros autores marcado como lectura propia.
- *Hard Times Create Strong Men* fue rechazado en una primera verificación (2 ERROR: autor y año erróneos, y género equivocado del autor; la lección 4 negaba la tesis central del ciclo de ~80 años). Se reescribió y un segundo verificador independiente dio «publicar» (0 ERROR). Las lecciones 1 a 3 son lecturas propias, la 4 expone la tesis del autor, y la premisa se trata como discutible (sesgo de supervivencia, el trauma no forja carácter automáticamente). Confianza baja.
- Aviso menor del lint en *Fisher* (lección 4, pregunta 1) y en *Anglosphere* (lección 1, pregunta 1): un distractor tiene más solape textual con la lección que la correcta; el verificador confirmó la clave y no se modificó.
- **Descartado:** *The Neoreactionary Canon*. El verificador no encontró ninguna recopilación con ese título, editor y año (2013); lo más cercano es una guía de terceros de 2025, que es otra obra. Podría reintentarse si se aclara qué texto es (p. ej. los escritos de Moldbug/Yarvin, o una antología concreta).

## Lote 12 (5 libros publicados, de la lista de 63 pendientes)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro. Confianza baja en todos.
- *Sex God Method* (Daniel Rose, 2008), *Psicología del éxito* (Mario Luna, 2015), *Sex Code* (Mario Luna, 2007), *La pornografía online. Una nueva adicción* (Óscar Tokumura, 2015), *Mode One* (Alan Roger Currie, 2006).
- Son manuales de seducción o divulgación de autoayuda con base anecdótica y sin respaldo empírico verificado: las lecciones los presentan como tesis y método de sus autores, con sus críticas (sesgo de selección, frontera entre comunicar y manipular, consentimiento). *La pornografía online* expone la «adicción» como tesis del autor y recoge que no es diagnóstico oficial (DSM-5) y que la CIE-11 recoge el trastorno de comportamiento sexual compulsivo.
- *Mode One*: el verificador halló un ERROR de año (2008); se corrigió a 2006 sin una segunda verificación independiente. *Sex God Method*: el nombre y el autor (Daniel Rose) se aclararon en la verificación.
- Aviso menor del lint en *Sex Code* (lección 2, pregunta 1) y *La pornografía online* (lección 5, pregunta 1): un distractor tiene más solape con la lección que la correcta; el verificador confirmó la clave y no se modificó.
- **Descartado:** *The Possibility of Sex*. El verificador halló que las lecciones atribuían mal la tesis del libro.
- **Sin procesar (título o autor sin confirmar):** *La ventaja hormonal*, *Sexo, drogas y longevidad*, *Glosario MGTOW*, los libros de Evert (*Amor* / *Masculinidad al descubierto*), *Escape* (homónimo de Nitti), el libro de Hackauthor sobre dejar la pornografía, el *Felicidad* de Osho (reintento), y los dos sin autor. *Cómo follar con todas* (Tony Clink, 2008) está confirmado pero aún no generado.

## Lote 13 (1 libro publicado, de la lista de 63 pendientes)
Publicado tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias). Con diagrama por lección y mapa por libro.
- *Cómo follar con todas* (Tony Clink; edición española de 2008). Manual de seducción de base anecdótica; confianza baja: el verificador no pudo acceder al contenido, así que las 4 lecciones son lecturas generales del género, marcadas como tales, con la crítica de consentimiento y sesgo de selección.
- Hallazgos del verificador: ERROR en la descripción (daba «How to Have Sex With All of Them» como título original; según Goodreads el original sería *The Layguide*, 2004, no confirmado con más fuentes), por lo que se retiró cualquier mención al título original; el 2008 corresponde a la edición española. Se quitaron dos autores relacionados no citados en el texto. No se repitió la verificación tras la corrección (solo se eliminó texto).
- **Sin procesar** (título o autor sin confirmar): *La ventaja hormonal*, *Sexo, drogas y longevidad*, *Glosario MGTOW*, los libros de Evert, *Escape* (homónimo de Nitti), el libro de Hackauthor sobre dejar la pornografía, *Felicidad* de Osho (reintento) y los dos sin autor.

## Lote 14 (6 libros publicados, de la lista de 52)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 6). Con diagrama por lección y mapa por libro. Confianza baja salvo *The Virtue of Selfishness* (media).
- *The Oxford Handbook of Identity Development* (eds. McLean y Syed, 2015), *The Virtue of Selfishness* (Ayn Rand con Nathaniel Branden, 1964), *Rewire Your Brain* (John B. Arden, 2010), *How to Cheat at Everything* (Simon Lovell, 2007), *Predatory Thinking* (Dave Trott, 2013), *The Supreme Doctrine* (Hubert Benoit; edición inglesa de 1955 con prólogo de Huxley, original francés «La Doctrine suprême», 1951).
- *Oxford Handbook*: manual colectivo; las lecciones son lecturas generales del campo (Erikson, Marcia, narrativa, contexto), sin atribuir capítulos concretos. Veredicto «publicar» con 3 DUDA menores corregidas; se quitó un autor relacionado no citado.
- *Virtue*, *Rewire*: «publicar» con DUDA menores (frases suavizadas, autores no citados retirados).
- *How to Cheat at Everything*: primera verificación con ERROR (se atribuía al libro una tesis que no tiene); se reescribió como catálogo de trucos con lecturas generales marcadas, y un segundo verificador independiente dio «publicar».
- *Predatory Thinking*: «corregir» con 4 DUDA y ningún ERROR; corregido sin segunda verificación.
- *The Supreme Doctrine*: primera verificación con ERROR (1955 presentado como año del original francés); corregido (1951 declarado) y segundo verificador independiente dio «publicar» (2 DUDA menores aplicadas: obra francesa en dos volúmenes desde 1951, y fuente de la cifra).
- De la lista de 52, 22 títulos ya estaban en la biblioteca. Pendientes de confirmar con el usuario: *Sadhana*, *Concentration*, *Psychological Warfare*, el ensayo de C. S. Lewis y si «Blueprint» era otro libro distinto del de Plomin.

## Lote 15 (6 libros publicados, de la lista de 52)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 6). Con diagrama por lección y mapa por libro. En ningún caso el verificador pudo leer el texto del libro: se apoyó en bibliografía y reseñas, así que las lecciones se limitan a tesis generales y las lecturas propias están marcadas.
- *The Wages of Destruction* (Adam Tooze, 2006; confianza media), *The Strange Death of Europe* (Douglas Murray, 2017; media), *Genghis Khan and the Making of the Modern World* (Jack Weatherford, 2004; media), *American Caesar* (William Manchester, 1978; media), *Twelve Against the Gods* (William Bolitho, 1929; baja), *Eichmann en Jerusalén. Informe sobre la banalidad del mal* (Hannah Arendt; original inglés 1963; media).
- *Genghis Khan*: la primera verificación halló un ERROR de redacción (frase invertida sobre la tolerancia religiosa); se corrigió y un segundo verificador independiente dio «publicar» (2 DUDA menores aplicadas: «el papel» → «la imprenta», «los historiadores» → «algunos historiadores»).
- *Strange Death* (ensayo polémico): las tesis van como del autor, con las críticas; se retiraron dos afirmaciones no comprobadas (que la inmigración «por sí sola» no sería decisiva; que el autor rechaza la etiqueta de «reemplazo»).
- *Eichmann*: DUDA corregidas (motivación atribuida a Arendt, «odio profundo», sobre los consejos judíos); se nombra a Stangneth sin año.
- *Twelve Against the Gods*: no se enumeran los doce personajes (las fuentes dan listas distintas); lecciones generales sobre el aventurero frente al orden, con lecturas propias marcadas.
- *Wages* y *American Caesar*: solo DUDA menores (suavizados: «factor de peso», «relativamente», analogía César–MacArthur como tesis central).

## Lote 16 (7 libros publicados, de la lista de 52)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 7). Con diagrama por lección y mapa por libro. En ningún caso el verificador pudo leer el texto del libro (sin acceso a mises.org, Wikisource, etc.): se apoyó en bibliografía, reseñas y conocimiento sólido, así que las lecciones son de tesis generales y las lecturas propias están marcadas.
- *The Vision of the Anointed* (Sowell, 1995; media), *The Revolt of the Public* (Gurri, 2014, ed. ampliada 2018; media), *On Power* (Jouvenel; original francés 1945, ed. inglesa 1949; media), *The Fiat Standard* (Ammous, 2021; media), *What Has Government Done to Our Money?* (Rothbard, 1963; alta), *La ley* (Bastiat, 1850; alta), *Lo que se ve y lo que no se ve* (Bastiat, 1850; media).
- Obras de tesis fuertes (Sowell, Gurri, Jouvenel, Ammous, Rothbard): se presentan como tesis del autor, con las críticas de la corriente contraria en la autocorrección de cada lección.
- *La ley*: la primera verificación halló un ERROR (se decía que la última línea del ensayo era la crítica a la mentalidad del legislador; es un pasaje central, no el final). Corregido y segundo verificador independiente: «publicar»; 3 DUDA menores aplicadas.
- *Rothbard*: la primera verificación halló un ERROR (se decía que el libro dejaba abierta la vía de transición al patrón oro, cuando detalla un plan por pasos). Corregido y segundo verificador independiente: «publicar»; DUDA menor aplicada (definición de inflación). El año 1963 (primera edición, Pine Tree Press) tiene discrepancia con fichas que dan 1964.
- *On Power*: el verificador no halló fuente de la edición inglesa de 1948; se dejó 1949; el «trinquete» se atribuye a Higgs como imagen posterior.
- *Anointed*: «the benighted» traducido como «ignorantes»; se aclara que la «visión restringida» viene de *A Conflict of Visions*.
- *Revolt*, *Fiat*, *Lo que se ve*: solo DUDA menores (suavizados; asimetría de grupos atribuida a categorías posteriores de la lección).

## Lote 17 (7 libros publicados, últimos de la lista de 52)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 7). Con diagrama por lección y mapa por libro. Los verificadores no pudieron leer los textos (ni las ediciones concretas), así que las lecciones son de tesis generales y las lecturas propias están marcadas. Ningún ERROR de contenido en los libros del lote salvo uno menor (descripción de *La guerra de las Galias*, ver abajo); el resto, DUDA menores aplicadas.
- *The Scientific Analysis of Personality* (Cattell, 1965; media), *Masters of Doom* (Kushner, 2003; media), *Steve Jobs* (Isaacson, 2011; media), *Tempestades de acero* (Jünger, edición original 1920; media), *La guerra de las Galias* (Julio César, c. 58–50 a. C., con el libro VIII de Hircio; año aproximado −50; media), *La Ilíada* (Homero, c. s. VIII a. C.; año aproximado −750, fecha y autoría discutidas; media), *The Story of Civilization* (Will Durant con Ariel Durant; vol. I 1935, serie hasta 1975; media).
- *Cattell*: la lección 5 presentaba como contenido del libro (1965) el debate posterior con los «cinco grandes»; se reescribió como debate posterior y la replicación se describe como «resultados mixtos».
- *Masters of Doom*: narrativa periodística con diálogos reconstruidos; se retiraron las afirmaciones sin fuente (que los protagonistas «discrepan sobre cuánto aportó cada uno», «versiones distintas» de la ruptura, «muchos profesionales aprendieron modificando») y se atribuye el shareware a Scott Miller (Apogee).
- *Steve Jobs*: biografía autorizada con críticas en ambos sentidos (poca atención a lo técnico; dureza o exceso de mérito como inventor), sin nombrar críticos. Se retiró «aprendió a delegar» y «no exija manual».
- *Tempestades de acero*: «de un solo grado militar» → «rango subalterno»; la lección 4 explica ahora que hubo varias versiones del libro (la primera más cercana al diario) y que existe edición crítica; la lectura del soldado como pieza impersonal se marca como lectura posible.
- *La guerra de las Galias*: ERROR menor (descripción decía «segunda mitad del siglo I a. C.» → «hacia mediados»). Cifra −50 marcada como aproximada (composición hacia 52–49 a. C., sin evidencia externa fiable); Alesia = Alise-Sainte-Reine respaldada por excavaciones, alternativas minoritarias. Corrección solo de redacción (sin segundo verificador).
- *La Ilíada*: la dicotomía de lo que depende de uno se atribuye sobre todo a Epicteto; el doble destino de Aquiles se cita como dicho por él (IX), no por Tetis; se quitaron autores relacionados sin conexión explicada.
- *Story of Civilization*: lecciones sobre el enfoque y las críticas, sin resumir volúmenes; se retiraron «seguridad de tono» criticada y «juicios sobre pueblos y religiones» por no ser verificables.

## Lote 18 (4 libros publicados; los 4 «PARCIAL» de la lista de 52, confirmados por el usuario)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 4). Con diagrama por lección y mapa por libro. Sin ERROR de contenido en ninguno; solo DUDA menores aplicadas. Los verificadores no pudieron abrir los textos, así que las lecciones son de tesis generales y las lecturas propias están marcadas.
- *Sadhana: The Realisation of Life* (Tagore, Macmillan 1913; media), *Concentration: An Approach to Meditation* (Ernest Wood; c. 1949 aproximado, publicado antes como *Concentration: A Practical Course*; las fichas discrepan en las fechas; confianza baja), *Psychological Warfare* (Linebarger, Infantry Journal Press, 1948; media), *La teoría humanitaria del castigo* (C. S. Lewis, ensayo de 1949, publicado en *20th Century*, recogido en *God in the Dock* 1970; media).
- *Sadhana*: «conferencias dadas en Harvard» → «en EE. UU. (entre ellas en Harvard)»; erratas de concordancia; «críticos…» → «se ha objetado que». Las preguntas 3 de cada lección preguntan por la cautela de la propia lección (aceptado).
- *Concentration*: obra práctica de tradición teosófica/yóguica, sin base experimental; las tesis de «calma frente a fuerza» y «notar y regresar» se presentan como orientación de la tradición, no como tesis verificada del libro.
- *Psychological Warfare*: la clasificación blanca/gris/negra «ya circulaba» (el libro la sistematiza); «multiplicador de efectos» es formulación de la lectura, no del libro; las críticas pasan a «puede objetarse que…».
- *Teoría humanitaria*: la réplica de los reformadores se separa de la tesis de Lewis (sin merecimiento no hay barrera contra la arbitrariedad); la glosa «paga la deuda y queda en paz» se marca como «podría decirse»; el jurado, «en muchos sistemas solo decide la culpabilidad».
- «Blueprint» de la lista era el de Plomin, ya existente en la biblioteca.

## Lote 19 (2 libros publicados, pedidos por el usuario)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 2). Sin ERROR de contenido; solo DUDA, todas aplicadas. Los verificadores no pudieron abrir los textos (solo fragmentos de búsqueda). Sin diagramas ni mapa todavía.
- *Theory of Constraints* (Goldratt, 1990; media). Complementa *The Goal*, ya en la biblioteca. 6 DUDA: el mecanismo de resistencia de la lección 5 se reescribió (y su pregunta 1); se retiró que *The Goal* «dejaba las preguntas anotadas»; el ejemplo del tamaño de lote se atribuye al libro; lo del techo de gastos y el coste por unidad se atribuye con cautela (*The Haystack Syndrome* lo desarrolla).
- *The Education of a Speculator* (Niederhoffer, 1997; media). 2 DUDA: la crítica a los gráficos pasa a «pronósticos de supuestos oráculos»; la idea clave de la lección 4 se redacta como resumen de la lección. Datos biográficos comprobados (padre policía y luego sociólogo; Harvard 1964; doctorado en Chicago 1969; campeón de squash de EE. UU.). La quiebra de su fondo en octubre de 1997 se verificó pero no aparece en las lecciones.

**Visuales (2026-12-13):** 10 diagramas (uno por lección) y 2 mapas (uno por libro) para *Theory of Constraints* y *The Education of a Speculator*, con `tools/datos/agregar.mjs` (0 rechazados por el lint). Solo resumen las lecciones; los pies llevan la cautela de la `autocorreccion` y lo que es lectura o ejemplo nuestro va rotulado. Revisados renderizados con la hoja de estilos de la app: se reordenó la nube de Goldratt (líneas cruzadas) y se partió una fila de la tabla de Niederhoffer. Versión de caché: v170.

## Lote 20 (1 libro publicado, pedido por el usuario)
- *Your Inner Fish* (Neil Shubin, 2008; media). Eje Neurociencia y Biología (el menos poblado), sub_eje Biología y Longevidad. 8 lecciones, 24 preguntas. Verificador independiente con web (reseñas y resúmenes; no pudo abrir el texto): «publicar», 0 ERROR, 3 DUDA aplicadas: las displasias ectodérmicas se aclaran como hecho clínico que no procede del libro; «elementos más pequeños por delante» → «en el extremo de la aleta»; las gónadas de los peces «se extienden hacia la parte anterior, hasta cerca del corazón». Comprobado que el libro sí compara la cabeza con la de un tiburón, menciona a Owen, recoge el hipo como posible herencia de los renacuajos (hipótesis) y trata el organizador y los Hox. Las críticas de la biblioteca (huellas de Zachełmie, revisión del olfato humano, abandono de la recapitulación) están rotuladas como tales. Huellas: 0 diferencias.
- **Visuales:** 8 diagramas y 1 mapa con `tools/datos/agregar.mjs` (0 rechazados), revisados renderizados; lo que no es del libro va rotulado. Caché v171.

## Lote 21 (7 libros publicados, pedidos por el usuario: pareja, familia y elección)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga. Sin ERROR de contenido sin corregir; los ERROR que aparecieron se corrigieron y pasaron una segunda verificación. Los verificadores no pudieron abrir los textos, así que las lecciones son de tesis generales y las lecturas propias están marcadas. Con diagrama por lección y mapa por libro (39 diagramas, 7 mapas).
- *The Science of Happily Ever After* (Tashiro, 2014; media), *In Quest of the Mythical Mate* (Bader y Pearson, 1988; media), *Mating in Captivity* (Perel, 2006; media), *Why Love Hurts* (Illouz, ed. inglesa 2012, primera edición alemana 2011; media), *Why Marriages Succeed or Fail* (Gottman con Nan Silver, 1994; media), *Passionate Marriage* (Schnarch, 1997; media), *A Treatise on the Family* (Becker, 1981, ed. ampliada 1991; media).
- *Gottman*: se evitó duplicar *Seven Principles*; las parejas volátil+evitador como «combinación más frágil» no es tesis del libro (se quitó); la réplica de Gottman no era a Heyman y Slep (se quitó). *Schnarch*: ERROR: el «gridlock» de Gottman no equivale a «problemas perpetuos» (corregido; segunda verificación sin ERROR). *Becker*: ERROR: el dilema del samaritano es de Buchanan, aplicado al teorema por Bruce y Waldman (corregido; segunda verificación «publicar»).
- *Perel*: la motivación comunal no choca con Perel, la apoya en parte (matizado). *Illouz*: la mención a Mattan Shachak solo va en la lección del capítulo escrito con él; el feminismo no se cuenta entre las fuerzas desencantadoras (verificador). *Bader y Pearson*: los nombres de las fases varían entre el libro de 1988 y textos posteriores.
- Los 4 primeros se cargaron antes de perder los paquetes por un cambio de contenedor: se comprobaron leyendo el texto de la BD (sin huellas). Gottman, Schnarch y Becker, con huellas: 0 diferencias.
- Visuales revisados renderizados con la hoja de estilos de la app. Caché v176. Páginas de compartir: +39.

## Lote 22 (8 libros publicados, pedidos por el usuario: búsqueda, cortejo y elección)
Publicados tras generar, verificar (verificador independiente con web), corregir y comprobar la carga con huellas (0 diferencias en los 8). Los verificadores no pudieron abrir los textos de los libros, así que las lecciones son de tesis generales y las lecturas propias están marcadas. Con diagrama por lección y mapa por libro (44 diagramas, 8 mapas).
- *Dollars and Sex* (Adshade, 2013; media), *Date-onomics* (Birger, 2015; media), *Anatomy of Love* (Fisher, 1992; media), *The Red Queen* (Ridley, 1993; media), *Everything I've Ever Needed to Know About Economics I Learned from Online Dating* (Oyer, 2014; media), *Why We Love* (Fisher, 2004; media), *The Mating Mind* (Miller, 2000; media), *How to Not Die Alone* (Ury, 2021; media).
- *Miller*: ERROR: la objeción atribuida a Pinker no existe como réplica a Miller (lo documentado es Pinker y Bloom sobre el lenguaje como adaptación); título español inventado, quitado (corregido; segunda verificación sin ERROR).
- *Fisher, Why We Love*: ERROR: el estudio de personas rechazadas es de 2010, posterior al libro (2004); se presenta como trabajo posterior (corregido; segunda verificación «publicar»).
- *Ury*: ERROR: los tipos se llaman Romanticizer, Maximizer y Hesitater; el título es «How to Not Die Alone»; el Hesitater es quien no da pasos por sentirse «no listo»; la «regla de las tres citas» no se confirmó y se quitó (tres rondas; la tercera sin ERROR).
- *Oyer*: el libro trata cheap talk, señales, selección adversa y mercados espesos; lo que no está anclado en capítulos va rotulado como extensión propia. *Birger*: la tesis de que las comunidades religiosas contrarrestan el mercado va como lectura propia. *Ridley*: la lógica del hándicap de Zahavi se separó de Hamilton y Zuk. *Adshade*: la hipótesis de Akerlof, Yellen y Katz es discutida y no es tesis del libro. *Fisher, Anatomy*: la cifra de «cuatro años» es la interpretación de Fisher, no un hecho.
- Visuales revisados renderizados con la hoja de estilos de la app. Caché v177. Páginas de compartir: +44.

## Lote 23 (14 libros publicados, pedidos por el usuario: sexología y deseo)
Publicados como públicos por indicación expresa del usuario (los libros ocultos de seducción/sexo anteriores siguen ocultos). Generados, verificados (verificador independiente con web), corregidos y comprobados con huellas (0 diferencias en los 14). Los verificadores no pudieron abrir los textos; las lecciones son de tesis generales y las lecturas propias están marcadas. Con diagrama por lección y mapa por libro (70 diagramas, 14 mapas). Tono científico y sobrio, sin contenido explícito.
- *Why Women Have Sex* (Meston y Buss, 2009), *The Evolution of Human Sexuality* (Symons, 1979), *Sperm Wars* (Baker, 1996), *A Billion Wicked Thoughts* (Ogas y Gaddam, 2011), *What Do Women Want?* (Bergner, 2013), *Come As You Are* (Nagoski, 2015), *Sex at Dawn* (Ryan y Jethá, 2010), *Human Sexual Response* (Masters y Johnson, 1966), *Bonk* (Roach, 2008), *Magnificent Sex* (Kleinplatz y Ménard, 2020), *Sexual Intelligence* (Marty Klein, 2012), *She Comes First* (Kerner, 2004), *The Science of Orgasm* (Komisaruk, Beyer-Flores y Whipple, 2006), *Tell Me What You Want* (Lehmiller, 2018). Confianza media en todos.
- *Kerner*: ERROR en la primera verificación: el paquete diluía la tesis real (guía práctica centrada en el sexo oral hacia la mujer, «coreplay», orgasmo de ella como meta) y atribuía «no perseguir resultado»; se reescribió y la segunda verificación no encontró ERROR. *Symons*: la versión embriológica del orgasmo femenino como subproducto se atribuye a Gould y Lloyd, no a Symons. *Ryan y Jethá*: libro muy criticado; las réplicas van en la autocorrección. *Nagoski*: el ciclo de respuesta al estrés se desarrolla sobre todo en *Burnout*, no en este libro. *Ogas y Gaddam*, *Roach* y *Klein*: lo no confirmado se marca como lectura propia o de reseñas. *Masters y Johnson*: Walker (*Why We Sleep*) retirado de las conexiones por críticas a sus datos.
- Visuales revisados renderizados con la hoja de estilos de la app (los mapas, solo con los límites de `Mapa.validar`). Caché v178. Páginas de compartir: +70.

## Lote 24 (3 libros publicados: un epub aportado por el usuario y dos de neurociencia del placer)
Publicados tras verificación independiente, corrección y comprobación de la carga con huellas (0 diferencias en los 3). Con diagrama por lección y mapa por libro (16 diagramas, 3 mapas).
- *End State 2030 (Estado final 2030)* (David Scott Patterson, 2026; confianza alta): generado a partir del texto íntegro del epub que aportó el usuario (resúmenes por parte + capítulos), y verificado contra ese texto además de la web. Es un libro de pronósticos con escenas de ficción: las lecciones presentan tesis y predicciones como del autor, las escenas como ilustrativas, y la autocorrección recoge concesiones reales del autor. ERROR en la primera verificación: se decía que el autor admitía que muchos anuncios del «fin de los inventos» resultaron falsos, cuando el cap. 1 dice que la frase atribuida a Duell «nunca la dijo» (corregido; segunda verificación sin ERROR). DUDA: la consulta de «un dólar» no tiene fecha en el libro; Buchanan y Tullock encajaban mal (cambiado por Buchanan y Wagner); «el peligro principal es la vigilancia» no es literal. No confundir con Kerry Patterson (*Crucial Conversations*).
- *Why Good Sex Matters* (Nan Wise, 2020; media): ERROR: subtítulo mal copiado («Purpose-Filled», no «Purposeful»). Lo no confirmado (atención y seguridad, entrevistas como método, «anticipa, busca y valora») pasó a lectura de la lección; Sex at Dawn retirado de las conexiones.
- *This Is Your Brain on Sex* (Kayt Sukel, 2012; media): la oxitocina intranasal, la confianza/desconfianza (De Dreu), la distinción querer/disfrutar (Berridge y Robinson) y los topillos sin receptor de oxitocina se rotulan como literatura general, no del libro.
- Caché v179. Páginas de compartir: +16.


## Lote 25 (21 libros publicados: clásicos y divulgación que estaban verificados y ocultos)
Ya tenían verificación independiente, huellas con 0 diferencias y puerta en «publicar». Antes de publicarlos, seis lectores contestaron a ciegas sus 343 preguntas solo con el texto de cada lección: las 343 coinciden con la clave guardada. Con esquema por lección y mapa por libro (112 lecciones, 21 mapas), revisados dibujados con la hoja de estilos de la app.
- *Predictably Irrational*, *The Power of Habit*, *Essentialism*, *Blink*, *Outliers*, *The Tipping Point*, *The Crowd*, *Capital in the Twenty-First Century*, *Sapiens*, *Public Opinion*, *History of the Peloponnesian War*, *The Cheese and the Worms*, *The Human Condition*, *Essays* (Montaigne, selección), *What Is Life?* (Margulis y Sagan), *Kinds of Minds*, *Affective Neuroscience*, *Grooming, Gossip, and the Evolution of Language*, *Mindstorms*, *How Children Fail*, *Man, Play and Games*.
- Las lecciones nuevas están asignadas a temas (`datos/temas.json`). Caché v186. Páginas de compartir: +112 (y 900 actualizadas con las ideas ya corregidas).

## Lote 26 (2 libros publicados, pedidos por el usuario)
Generados, verificados dos veces por revisores independientes, corregidos y cargados con huellas (0 diferencias). Los revisores no pudieron abrir los libros, solo extractos del buscador: confianza media, tesis generales y lecturas propias rotuladas. Con esquema por lección y mapa por libro (14 figuras, 2 mapas).
- *Systemantics* (John Gall, edición de 1977; primera de 1975, *General Systemantics*; ampliado como *The Systems Bible*): ERROR en la primera verificación: el ejemplo de la manzana estaba invertido (según Gall, la del supermercado apenas se parece a la original). Corregido; segunda verificación sin ERROR.
- *The Art of Doing Science and Engineering* (Richard Hamming, 1997): ERROR: la ingeniería de sistemas ocupa un capítulo, no varios. Corregido; segunda verificación sin ERROR. Se quitó el ejemplo del guiado de un misil por no poder confirmarlo.
- Ya estaban en la biblioteca otros títulos pedidos: *Risk Savvy*, *Gut Feelings*, *Poor Charlie's Almanack* y *The Logic of Failure*.
- Los ficheros de carga están en `supabase/datos/20261228/`: la base los descarga por commit y comprueba el md5 antes de ejecutarlos. Caché v187. Páginas de compartir: +13.

## Lote 27 (8 libros publicados: historia, demografía y evolución; el de Turchin, pedido por el usuario)
Generados, verificados por revisores independientes, corregidos y cargados con huellas (0 diferencias). Los revisores no pudieron abrir los libros, solo extractos del buscador: confianza media, tesis generales y lecturas propias rotuladas. Con esquema por lección y mapa por libro (56 figuras, 8 mapas), revisados dibujados.
- *War and Peace and War* (Peter Turchin, 2006; a la venta desde 2005): sin ERROR. Lo de *Secular Cycles*, *Ages of Discord* y *End Times* va separado.
- *Muqaddimah* (Ibn Jaldún): ERROR en la primera verificación: los impuestos bajos del principio tienen dos causas según el autor (la ley religiosa o la sencillez de la vida del campo), y la práctica intercalada no «choca» con su consejo de no estudiar dos materias a la vez (se cambió también la pregunta). Segunda verificación sin ERROR.
- *Other Minds* (Peter Godfrey-Smith, 2016): ERROR: los guppies de Reznick (2004) se criaron en laboratorio y sí perdían antes la capacidad de nadar. Segunda verificación sin ERROR.
- *The Collapse of Complex Societies* (Tainter, 1988), *The Human Tide* (Morland, 2019), *Against the Grain* (James C. Scott, 2017), *The Great Divergence* (Pomeranz, 2000) y *The Secret of Our Success* (Henrich, 2015): sin ERROR; se aplicaron las DUDA.
- La puerta dio «revisar» en Henrich por 6 avisos léxicos del lint (respuestas correctas parafraseadas). Se revisaron sus 18 preguntas a mano: claves correctas y únicas.
- Audios de los lotes 25 y 26 activados (125). Caché v188. Páginas de compartir: +54.

## Lote 28, primera tanda (10 libros publicados, pedidos por el usuario)
Generados, verificados por revisores independientes, corregidos y cargados con huellas (0 diferencias). Los revisores no pudieron abrir los libros, solo extractos del buscador: confianza media, tesis generales y lecturas propias rotuladas. Con esquema por lección y mapa por libro (65 figuras, 10 mapas), revisados dibujados.
- *Energy and Civilization* (Smil, 2017), *Prisoners of Geography* (Marshall, 2015), *The Pyramid Principle* (Minto), *The Checklist Manifesto* (Gawande, 2009), *The Nature of Technology* (Arthur, 2009) y *The Accidental Superpower* (Zeihan, 2014): sin ERROR; se aplicaron las DUDA.
- *The Logic of Collective Action* (Olson, 1965): 2 ERROR en la primera verificación; segunda sin ERROR.
- *Six Easy Pieces* (Feynman, 1994): ERROR en las historias de los bloques y del ajedrez; segunda sin ERROR.
- *Built to Move* (Kelly y Juliet Starrett, 2023): ERROR en una cita invertida y una concordancia; segunda sin ERROR. Se reforzaron los avisos de salud.
- *Story* (McKee, 1997): ERROR: faltaba el arco del personaje en el contraste con Sartre; segunda sin ERROR.
- Quedan en revisión los otros 9 de la lista. Ficheros de carga en `supabase/datos/20261229/`. Caché v190.

## Lote 28, segunda tanda (8 libros publicados y 1 cargado oculto)
Mismo proceso y mismos límites que la primera tanda (64 figuras más con sus mapas).
- *How Not to Be Wrong* (Ellenberg, 2014), *Zonal Marking* (Michael Cox, 2019), *How to Do Nothing* (Odell, 2019), *Brilliant Orange* (David Winner, 2000) y *The Matter With Things* (McGilchrist, 2021): sin ERROR; se aplicaron las DUDA. Las preguntas de Ellenberg, Odell y McGilchrist se revisaron a mano por avisos léxicos del lint.
- *The Numbers Game* (Anderson y Sally, 2013): ERROR: los 53,4 segundos con balón son de un estudio de Carling, no de los autores; segunda sin ERROR.
- *The Varieties of Religious Experience* (James, 1902): ERROR sobre la «ley del justo medio», que James sí invoca; segunda sin ERROR.
- *Fever Pitch* (Hornby, 1992): ERROR: era el primer título de liga en dieciocho años, no el primer título; segunda sin ERROR.
- *The Dao of Capital* (Spitznagel, 2013): ERROR en el ejemplo de Yellowstone, contado sin su objeción; segunda sin ERROR. La puerta pidió visto bueno por ser tema de finanzas; el usuario lo aprobó y está publicado.
- Ficheros de carga en `supabase/datos/20261229/`. Caché v191.

## Lote 29 (6 libros publicados y 1 cargado oculto, pedidos por el usuario)
Mismo proceso y mismos límites que el lote 28: los revisores no pudieron abrir los libros. De la lista, *The Inner Game of Tennis*, *How Emotions Are Made*, *Seven and a Half Lessons About the Brain*, *Behave* y *Livewired* ya estaban.
- *Chatter* (Kross, 2021), *Being You* (Seth, 2021) y *The Predictive Mind* (Hohwy, 2013): sin ERROR; se aplicaron las DUDA.
- *The Untethered Soul* (Singer, 2007): ERROR sobre cómo termina el libro; segunda sin ERROR.
- *Choke* (Beilock, 2010): ERROR sobre qué experimento repitió la réplica de Camerer; segunda sin ERROR.
- *The Tell-Tale Brain* (Ramachandran, 2011): 2 ERROR (experimento de las gaviotas y edades del estudio de la onda mu); segunda sin ERROR.
- *A Liberated Mind* (Hayes, 2019): sin ERROR. La puerta pidió visto bueno por ser tema de salud; el usuario lo aprobó y está publicado.
- Ficheros de carga en `supabase/datos/20261230/`. Caché v192.

## Lote 30 (8 libros publicados: diseño, lenguaje, lectura, escritura y sociedad)
Mismo proceso y mismos límites: los revisores no pudieron abrir los libros. *El Arte de Amar* y *Peak* se propusieron y ya estaban.
- *The Design of Everyday Things* (Norman), *How to Read a Book* (Adler y Van Doren), *Bowling Alone* (Putnam), *How Buildings Learn* (Brand) y *Escape from Freedom* (Fromm): sin ERROR; se aplicaron las DUDA.
- *Bird by Bird* (Lamott): ERROR en la imagen de las piedras para cruzar; segunda sin ERROR.
- *The Sciences of the Artificial* (Simon): ERROR sobre la meta para las generaciones futuras; segunda sin ERROR.
- *Metaphors We Live By* (Lakoff y Johnson): ERROR de concordancia; segunda sin ERROR.
- Ficheros de carga en `supabase/datos/20261231/`. Caché v196.
