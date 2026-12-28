# Renderizar un lote de libros en tu ordenador

Para producir en serie sin depender de una sesión en la nube. Todo es gratuito y no pide claves.

## Una vez: preparar

Hace falta **Python 3.10+**, **ffmpeg** (con ffprobe) y **Google Chrome** o Chromium. En macOS: `brew install ffmpeg`.

Desde la raíz del repositorio, en la rama `claude/video-compartible`:

```bash
python3 -m venv tools/video/.venv
```

```bash
tools/video/.venv/bin/pip install -r tools/video/requirements.txt
```

## Un lote con una sola orden

Escribe los títulos completos en un archivo de texto, uno por línea (`libros.txt`), y lanza:

```bash
tools/video/.venv/bin/python -m tools.video.cli lote libros.txt
```

Por cada libro hace, en orden: guion → revisión de hechos → voz → render → escucha → registro → propuesta de cola.

- **Se puede cortar cuando quieras** (Ctrl-C, apagar el equipo) y retomar con la misma orden. Lo terminado no se repite: solo se pierde la pieza que estaba a medias. Relanzar sin cambios no rehace nada.
- **Si a una pieza le falta la revisión de hechos, espera y las demás siguen.** El lote deja el guion que hay que revisar en `docs/auditoria/lote-<nombre>/`. Cuando el informe esté al lado (`REVISION-HECHOS.md`), lanza la misma orden otra vez.
- **Un fallo no lo detiene.** La pieza se reintenta al final y, si vuelve a fallar, dice por qué.
- **No publica nada ni toca la cola.** Solo entra en el registro lo que ha pasado todas las comprobaciones, y la cola se propone en un archivo aparte para que la copies tú.

Todo queda en `tools/video/output/lotes/<nombre>/`:

| Archivo | Qué es |
|---|---|
| `index.html` | **La página de revisión**: ábrela con doble clic. Cada pieza con su vídeo, 24 fotogramas, duración, resultado de la escucha, avisos y guion. |
| `cola-propuesta.txt` | Qué libros se pueden añadir a `cola_youtube.txt` y qué les falta a los demás. |
| `estado.json` | El estado de cada pieza con su motivo y lo que ha tardado. Se puede mirar mientras corre. |

En qué puede quedar una pieza: **lista**; **espera revisión** (de hechos); **espera una decisión** (el informe señala una frase: se corrige o decides que se queda); **retenida** (no ha pasado la escucha u otra comprobación); **fallo**.

La orden termina con código 0 si todo está listo o en espera, y 1 si algo está retenido o ha fallado.

## Lanzar libros sueltos

Son los pasos sueltos del lote, por si hace falta uno solo.

Un libro entero, con todas sus piezas y con la voz elegida:

```bash
tools/video/.venv/bin/python -m tools.video.cli libro "Decisive" --format compartir
```

Los diez libros del lote de prueba, uno detrás de otro:

```bash
for libro in "Decisive" "Four Thousand Weeks" "Hábitos Atómicos" "El hombre en busca de sentido" "The War of Art" "Dopamine Nation" "Range" "Verbal Judo" "Attached" "Games People Play"; do tools/video/.venv/bin/python -m tools.video.cli libro "$libro" --format compartir; done
```

O los siguientes libros de la biblioteca que aún no estén completos, sin nombrarlos:

```bash
tools/video/.venv/bin/python -m tools.video.cli biblioteca --format compartir --limit 10
```

## Qué esperar

- **Tiempo.** Con cuatro núcleos, una pieza se monta en menos de la mitad de lo que dura. Las medidas están en `PLAN-MEJORA.md`.
- **Se puede cortar y retomar.** Si lo paras o se va la red, vuelve a lanzar la misma orden: las piezas ya hechas se saltan («sin cambios») y sigue por donde iba.
- **Un fallo no detiene el lote.** La pieza que falle queda anotada y las demás siguen. Al terminar, lanza la misma orden otra vez: solo reintenta las que faltan.
- **La voz necesita conexión.** Es un servicio gratuito en línea y a ratos no responde; el generador reintenta solo durante minuto y medio antes de dar la pieza por fallida.
- **Varios libros a la vez.** Se puede abrir una terminal por libro. Con más de dos a la vez en un portátil normal no se gana tiempo.

## Dónde queda todo

`tools/video/output/<libro>/compartir/9x16/`

- Una carpeta por pieza con `video.mp4`, `video.srt`, `miniatura.png`, `guion.md` y `publicacion.txt` (el texto para cada red).
- `manifiesto.md`: las piezas del libro, su duración, el orden de publicación sugerido y lo que no ha salido, con su motivo.

Con varios libros hechos, el calendario de publicación:

```bash
tools/video/.venv/bin/python -m tools.video.cli calendario --por-dia 2
```

## Variantes útiles

| Quiero… | Añade |
|---|---|
| Solo las piezas cortas y las de idea | `--piezas idea,pregunta,practica,caso,libro` |
| Solo la versión larga | `--piezas fondo` |
| Las piezas de un minuto, sin explicación | `--breve` |
| Cuadrado u horizontal | `--aspecto 1:1` o `--aspecto 16:9` |
| Ver el aspecto sin gastar voz (rápido) | `--engine mudo` |
| Otra voz | `--voice es-ES-AlvaroNeural` |
| Sin los efectos de sonido (van por defecto; sintetizados, sin archivos de terceros) | `--sin-sonidos` |
| Ver las imágenes propuestas aún sin aprobar (no publicar) | `--imagenes-propuestas` |
| Ver los iconos propuestos aún sin aprobar (no publicar) | `--iconos-propuestos` |
| Solo la lección 3 de un libro | `--only 3` |

## Publicar en la web

Los vídeos no van en el repositorio: se suben a YouTube y la web los incrusta. La web solo necesita saber qué pieza es qué vídeo.

1. Sube los vídeos a YouTube. El título y la descripción de cada uno están en su `publicacion.txt`.
2. Abre `tools/video/publicados.csv` (hay una fila por pieza generada) y pega en la columna `youtube` el enlace de cada vídeo subido. Vale cualquier enlace de YouTube o el identificador suelto. No toques las demás columnas.
3. Lanza:

```bash
tools/video/.venv/bin/python -m tools.video.cli publicados
```

4. Sube al repositorio los dos archivos que cambian: `tools/video/publicados.csv` y `datos/videos.json`.

Qué sale en la web:

- **En la lección:** «Ver en vídeo» (la pieza `idea`) y «Versión larga» (la `fondo`).
- **En la ficha del libro:** «El libro en vídeo» (la pieza `libro`) e «Idea a idea» (la `recorrido`).
- Las piezas de pregunta, práctica y caso se pueden registrar igual, pero la web no las muestra: son para redes.
- Una lección sin vídeo registrado no muestra nada.

Qué avisa la orden:

- **Enlace que no es de YouTube, o el mismo vídeo en dos filas:** no se publica.
- **Guion cambiado:** si regeneras una pieza y su guion ya no es el del vídeo subido, ese vídeo deja de salir en la web. Sube el nuevo y cambia el enlace de la fila.
- Si lanzas la orden en un equipo donde no están generados todos los libros, los vídeos ya publicados de los demás se conservan.

Qué piezas entran en el registro: solo las elegidas hoy. Lo que ya no lo es (otro tipo de pieza, lección no elegida, desactivada o retirada) pasa a `tools/video/publicados-apartadas.csv` con su motivo; no se borra, y vuelve si se elige otra vez. Una fila con enlace no se aparta nunca: se avisa para que decidas si retirar ese vídeo de YouTube.

En `tools/video/seleccion.csv`, `no` quita la pieza propia de una lección. **`retirada`** es para un problema de hechos: esa lección no sale en ningún vídeo, tampoco nombrada en la presentación del libro.

## Subir a YouTube

`python -m tools.video.subir_youtube` **simula**: dice qué archivo exacto subiría, con qué título, y qué no y por qué. Con `--subir` sube las piezas renderizadas que aún no tienen enlace (las largas, en su versión horizontal si existe) y apunta cada enlace en `publicados.csv`. Quedan **privadas** salvo que se pida otra cosa con `--privacidad`.

Hace falta, una sola vez, dar permiso de subida al canal (pasos en Google Cloud con la cuenta dueña del canal; los nombres de los menús pueden variar):

1. En `console.cloud.google.com`, crear un proyecto.
2. «APIs y servicios» → «Biblioteca» → **YouTube Data API v3** → «Habilitar».
3. «Pantalla de consentimiento de OAuth»: tipo **Externo**, nombre y correo; después, **publicar la app** («En producción»). En «pruebas» el permiso caduca a los 7 días.
4. «Credenciales» → «Crear credenciales» → «ID de cliente de OAuth» → **Aplicación web**, con este URI de redireccionamiento autorizado: `https://developers.google.com/oauthplayground`. Guarda el ID de cliente y el secreto.
5. En `https://developers.google.com/oauthplayground`: rueda dentada → «Use your own OAuth credentials» → pega ID y secreto. En el paso 1 escribe el permiso `https://www.googleapis.com/auth/youtube.upload` → «Authorize APIs» → elige la cuenta del canal (si avisa de que la app no está verificada: «Configuración avanzada» → continuar) → «Exchange authorization code for tokens». Copia el **Refresh token**.
6. En GitHub, en el repositorio: «Settings» → «Secrets and variables» → «Actions» → tres secretos: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`.

Esas tres claves no se escriben nunca en el repositorio ni en un chat.

### Que suba solo cada día (GitHub Actions)

El flujo `.github/workflows/youtube.yml` («Subir a YouTube») renderiza las siguientes piezas pendientes y las sube sin que tengas el ordenador encendido.

1. En el repositorio: Settings → Secrets and variables → Actions → New repository secret. Crea `YT_CLIENT_ID`, `YT_CLIENT_SECRET` y `YT_REFRESH_TOKEN` con los valores de Google (el Refresh token es el que sale en el OAuth Playground). Nunca los pegues en un chat ni en un archivo.
2. Lanza una vez a mano: Actions → «Subir a YouTube» → Run workflow, elegida la rama `claude/video-compartible`. Con «simular» marcado solo muestra lo que subiría.
3. Los libros que entran en la cola están en `tools/video/cola_youtube.txt`, en orden; añade uno cuando su selección de lecciones esté revisada.

Los vídeos quedan **privados**; los pasas a públicos en YouTube Studio. Cada ejecución sube como mucho las que pongas en «cuántas» (2 por defecto) y se para sola cuando Google dice que se acabó el cupo del día. El horario diario solo funciona cuando el archivo del flujo está en la rama principal; mientras no lo esté, se lanza a mano.

### Lo que acompaña a cada vídeo

Al subir, cada vídeo lleva además:

- **Capítulos** (vídeos largos): las secciones del guion con su minuto, en la descripción. YouTube los convierte en capítulos.
- **Miniatura** propia (`miniatura.png`). YouTube solo la acepta si el canal está verificado por teléfono.
- **Subtítulos** con el texto exacto de la pieza (`video.srt`).
- **Lista de reproducción** del libro (se crea la primera vez; su id queda en `tools/video/listas_youtube.json`).

Los subtítulos y las listas piden un permiso más amplio que el de solo subir: al autorizar en el OAuth Playground, escribe los dos permisos separados por un espacio: `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl`. El segundo permite gestionar los vídeos y listas del canal, no solo subir. Sin él, el vídeo se sube igual y esos dos extras quedan anotados como aviso.

### Antes de entrar en la cola, se revisan los hechos

Un libro no se añade a `cola_youtube.txt` sin la revisión independiente de `REVISION-HECHOS.md` (el guion se vuelca con `python -m tools.video.guion_para_revision`).

Que el libro tenga informe no basta: cada frase que se va a oír tiene que ser la que se revisó. Lo comprueba, sin renderizar, `python -m tools.video.revision` (con `--frases` enseña cuáles no). Ni la cola ni la subida dejan pasar una pieza que no esté vigente.

### Antes de renderizar, se mide la pantalla

El render se para si un texto queda tapado, cortado o no cabe. Para saberlo antes, sin generar vídeo:

```
python -m tools.video.revisar_visual "Drive"
python -m tools.video.revisar_visual --registrados --rapida
```

### Antes de subir, se escucha

Un reconocedor de voz (Whisper, local y gratuito) escucha cada vídeo y comprueba que dice todo su guion y en español. Así se cazaron una voz que el servicio había cambiado por otra con fonética francesa y lecturas como «diez de octubre» por «10/10/10».

```
pip install faster-whisper
python -m tools.audio.verificar --piezas tools/video/output --marcar --pendientes
python -m tools.video.subir_youtube                # simulación: qué subiría y, de lo demás, por qué no
```

`--marcar` deja un `voz.json` junto a cada vídeo, atado al contenido exacto (SHA-256) del vídeo, de sus subtítulos y de su guion: si cambia cualquiera de los tres, la escucha caduca. `subir_youtube` solo sube, y `--simular` solo enseña, lo que cumple todo esto (`vigencia.py`), sin opción para saltárselo:

1. el guion es el que saldría hoy de la biblioteca (si la lección se corrigió después, hay que volver a generar el vídeo);
2. el vídeo, los subtítulos y la miniatura son los que se generaron, y el título y la descripción, los de hoy;
3. la escucha es de ese mismo contenido y pasó;
4. la revisión de hechos está al día para ese texto (`REVISION-HECHOS.md`).

Los vídeos generados antes de este cambio no llevan huella y se vuelven a generar una vez.

El flujo de GitHub lo hace siempre: lo que no pasa no se sube, la ejecución queda en rojo y los vídeos se guardan como artefacto para oírlos. Un vídeo que falla la escucha se aparta en `tools/video/retenidas.csv` (libro, pieza y motivo): no se vuelve a generar ni ocupa el sitio de los que vienen detrás, y solo pone en rojo la ejecución en la que falló. Arreglada la causa, se quita su línea y vuelve a la cola.

El latín y los nombres propios el reconocedor los escribe a su manera («fecistinos adt» por «fecisti nos ad te»). Si un vídeo queda algo por debajo del umbral sin ningún tramo sin oír, se compara letra a letra y sin espacios: si ahí coincide, pasa con un aviso. Así se vio que la voz deletreaba en inglés el «cor» de «inquietum est cor nostrum»; ahora lo dice de corrido.

## La voz desde Azure

> Desde diciembre de 2026 los vídeos usan `en-AU-WilliamMultilingualNeural` (Edge TTS, gratis), elegida de oído al desaparecer la anterior. Lo que sigue solo hace falta si se quiere recuperar la voz antigua.

En diciembre de 2026 Edge TTS dejó de dar la voz de los vídeos y del audiolibro (`fr-FR-RemyMultilingualNeural`): la quitó de su lista y lo que devuelve lee el español con fonética francesa. El generador lo detecta y se para. Esa misma voz sigue en **Azure AI Speech**, el servicio oficial, que tiene un nivel gratuito mensual (comprueba la cifra en su página de precios) y pide una clave.

1. Entra en `portal.azure.com` con una cuenta de Microsoft (crear la cuenta de Azure puede pedir una tarjeta aunque no cobre).
2. «Crear un recurso» → busca **Speech** (Voz) → Crear. Elige una región cercana (por ejemplo *West Europe*) y el plan de precios **Free F0**.
3. Abre el recurso → «Claves y punto de conexión». Ahí están la **clave** (KEY 1) y la **región** (por ejemplo `westeurope`).
4. En GitHub → Settings → Secrets and variables → Actions, crea `AZURE_SPEECH_KEY` (la clave) y `AZURE_SPEECH_REGION` (la región). Nunca pegues la clave en un chat ni en un archivo.

Con esos dos secretos, el flujo «Subir a YouTube» usa Azure solo; sin ellos, Edge TTS. En tu ordenador:

```bash
AZURE_SPEECH_KEY=… AZURE_SPEECH_REGION=westeurope tools/video/.venv/bin/python -m tools.video.cli libro "Decisive" --format compartir --seleccionadas --engine azure
```

Para que el texto en pantalla vaya al compás exacto de la voz, instala también `pip install azure-cognitiveservices-speech` (sin él funciona, con los tiempos estimados).

## Calibración editorial fuera del lote

La revisión es privada. En el [procedimiento de calibración](editorial/README.md) se detallan los requisitos de la banda y los modelos locales. Estas órdenes no registran nada en YouTube.

```sh
python -m tools.video.editorial "$HOME/mf-revision" --modelo "$HOME/modelos/sem"
python -m tools.video.editorial.monty mezcla.wav "$HOME/mf-piloto-01"
python -m tools.video.editorial.verificar "$HOME/mf-piloto-01" --modelo "$HOME/modelos/whisper-base"
```
