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

## Lanzar el lote

Lo normal: una sola orden, con los títulos o con un fichero que los liste (uno por línea).

```bash
tools/video/.venv/bin/python -m tools.video.lote "Drive" "Range"
tools/video/.venv/bin/python -m tools.video.lote --lista libros.txt
```

Por cada libro genera su vídeo de presentación en vertical y los largos de sus lecciones elegidas en horizontal, escucha cada uno y monta `tools/video/output/revision.html`, la página para decidir. Si algún texto no consta como revisado, deja su guion en `output/_hechos/` listo para el revisor. No publica nada. La escucha necesita una vez `pip install faster-whisper`; con `--sin-escucha` se salta y los vídeos quedan retenidos.

Lo que sigue son los pasos sueltos, por si hace falta uno solo.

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

- **Tiempo.** Cada pieza tarda más o menos lo que dura (algo más en un equipo lento). Un libro son unas 25 piezas y 40 minutos de vídeo: cuenta con una hora por libro.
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

## Subir a YouTube

`python -m tools.video.subir_youtube` sube las piezas renderizadas que aún no tienen enlace (las largas, en su versión horizontal si existe) y apunta cada enlace en `publicados.csv`. Quedan **privadas** salvo que se pida otra cosa con `--privacidad`. `--simular` enseña qué subiría.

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

Que el libro tenga informe no basta: cada frase que se va a oír tiene que ser la que se revisó. Lo comprueba, sin renderizar, `python -m tools.video.revision_hechos` (con `--frases` enseña cuáles no). Ni la cola ni la subida dejan pasar una pieza que no esté vigente.

### Antes de renderizar, se mide la pantalla

El render se para si un texto queda tapado, cortado o no cabe. Para saberlo antes, sin generar vídeo:

```
python -m tools.video.revisar_visual "Drive"
python -m tools.video.revisar_visual --registrados --rapida
```

### Con el lote hecho, se mira en una página

```
python -m tools.video.revision_lote
```

Deja `tools/video/output/revision.html`: por cada vídeo, unos fotogramas, el reproductor y lo que falta para poder publicarlo.

### Antes de subir, se escucha

Un reconocedor de voz (Whisper, local y gratuito) escucha cada vídeo y comprueba que dice todo su guion y en español. Así se cazaron una voz que el servicio había cambiado por otra con fonética francesa y lecturas como «diez de octubre» por «10/10/10».

```
pip install faster-whisper
python -m tools.audio.verificar --piezas tools/video/output --marcar --pendientes
python -m tools.video.subir_youtube --exigir-voz
```

`--marcar` deja un `voz.json` junto a cada vídeo y `--exigir-voz` solo sube los que pasaron la escucha de ese mismo archivo con ese mismo guion (se comparan por SHA-256; las marcas anteriores al 24 de diciembre de 2026 no la llevan y hay que repetirlas). El flujo de GitHub lo hace siempre: lo que no pasa no se sube, la ejecución queda en rojo y los vídeos se guardan como artefacto para oírlos. Un vídeo que falla la escucha se aparta en `tools/video/retenidas.csv` (libro, pieza y motivo): no se vuelve a generar ni ocupa el sitio de los que vienen detrás, y solo pone en rojo la ejecución en la que falló. Arreglada la causa, se quita su línea y vuelve a la cola.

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
