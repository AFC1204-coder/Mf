"""Motor Edge TTS (gratuito, sin clave, español de España con marcas por palabra)."""

from __future__ import annotations

import asyncio
import os
import re
import ssl
import subprocess
import tempfile
import time
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import proxy_bypass_environment

import edge_tts

from .base import TTSEngine, TTSResult, WordTiming, estimate_word_timings, probe_duration

EDGE_VOICES = [
    "es-ES-AlvaroNeural",
    "es-ES-ElviraNeural",
    "es-ES-XimenaNeural",
    # Voces multilingües de última generación: hablan español y pronuncian bien los títulos y
    # términos en inglés («Never Split the Difference»). Su acento en español no es peninsular.
    "en-US-BrianMultilingualNeural",
    "en-US-AvaMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "fr-FR-VivienneMultilingualNeural",
    "fr-FR-RemyMultilingualNeural",
]


EDGE_HOST = "speech.platform.bing.com"


def proxy_de_entorno(host: str = EDGE_HOST) -> str | None:
    """El proxy HTTPS del entorno (HTTPS_PROXY…), salvo que NO_PROXY excluya el host.

    edge-tts habla por WebSocket (wss://) y aiohttp no aplica a esas conexiones el proxy del entorno:
    detrás de un proxy obligatorio (una red corporativa, un contenedor) intentaba salir directo y fallaba.
    """
    for clave in ("HTTPS_PROXY", "https_proxy", "ALL_PROXY", "all_proxy"):
        valor = (os.getenv(clave) or "").strip()
        if valor and urlparse(valor).scheme in ("http", "https"):
            return None if proxy_bypass_environment(host) else valor
    return None


def _contexto_tls() -> ssl.SSLContext | None:
    """Certificados de confianza: los de edge-tts (certifi) más los que el entorno declare (SSL_CERT_FILE,
    REQUESTS_CA_BUNDLE). Un proxy que inspecciona TLS firma con su propia autoridad, que certifi no conoce."""
    extra = [f for f in (os.getenv("SSL_CERT_FILE"), os.getenv("REQUESTS_CA_BUNDLE")) if f and os.path.isfile(f)]
    if not extra:
        return None
    import certifi

    ctx = ssl.create_default_context(cafile=certifi.where())
    for f in dict.fromkeys(extra):
        ctx.load_verify_locations(cafile=f)
    return ctx


def _preparar_red() -> str | None:
    """Ajusta edge-tts a la red del entorno y devuelve el proxy que hay que usar (o None)."""
    ctx = _contexto_tls()
    comunicacion = getattr(edge_tts, "communicate", None)
    if ctx is not None and comunicacion is not None and hasattr(comunicacion, "_SSL_CTX"):
        comunicacion._SSL_CTX = ctx  # edge-tts fija su contexto TLS a nivel de módulo y no admite otro por parámetro
    return proxy_de_entorno()


RITMO, TONO = "-8%", "-2Hz"

# Las voces multilingües deciden el idioma frase a frase. Con una frase de una a tres palabras («Antojo.», «Señal.»,
# «El matiz.») no tienen de dónde sacarlo y a menudo la dicen con acento inglés: medido con un reconocedor de voz
# (Whisper), 20 de 40 rótulos cortos sonaban en inglés. Declarar el idioma en el SSML no cambia nada y la etiqueta
# <lang> la rechaza el servicio. Lo que funciona es decir antes, en la misma frase, una frase de apoyo en español
# y recortarla del audio: con ella, 35 de 40 suenan en español, lo mismo que con una voz nativa (los cinco restantes
# son palabras que el reconocedor tampoco da por españolas con la voz nativa: «Zinc», «Ching», siglas, apellidos).
APOYO_ES = "Lo que sigue se dice en español:"
APOYO_HASTA = 3  # palabras de la primera frase a partir de las cuales ya no hace falta
APOYO_CORTA = 16  # palabras: una locución así de breve con nombres propios dentro también lo necesita
_NOMBRE_PROPIO = re.compile(r"(?<=[a-záéíóúñ,;]\s)[A-Z][A-Za-z]+")  # una mayúscula a mitad de frase: un título o un nombre
APOYO_MARGEN_S = 0.04  # el corte cae en la pausa tras los dos puntos, un poco antes de la primera palabra
_PRIMERA_FRASE = re.compile(r"^(.*?[.!?…])(?:\s|$)", re.S)


def necesita_apoyo(texto: str, voz: str) -> bool:
    """¿Hay que darle a la voz el contexto en español? Solo voces multilingües y primera frase muy corta."""
    if "Multilingual" not in voz:
        return False
    t = " ".join((texto or "").split())
    m = _PRIMERA_FRASE.match(t)
    primera = m.group(1) if m else t
    if 0 < len(primera.split()) <= APOYO_HASTA:
        return True
    # Una locución breve con un título o un nombre en inglés («Del libro The War of Art, de Steven Pressfield.») arrastra
    # a la voz al inglés entera: medido con William, «Del libro Range, de David Epstein.» sonaba «The libro Range…».
    return len(t.split()) <= APOYO_CORTA and bool(_NOMBRE_PROPIO.search(t))
# «10/10/10» (la regla de Decisive) la voz lo lee como una fecha: «diez de octubre del diez». Tres cifras entre barras
# se le dan separadas por comas («10, 10, 10») y sus tres marcas se vuelven a unir en la palabra que se ve en pantalla.
_TRES_CIFRAS = re.compile(r"(?<![\d/])(\d{1,3})/(\d{1,3})/(\d{1,3})(?![\d/])")


_CIFRA_HA = re.compile(r"(\d) ha (?=[a-záéíóúñ]+(?:ado|ido|to|so|cho)\b)")


_COR = re.compile(r"\b[Cc]or\b")


def para_la_voz(texto: str) -> str:
    """El texto tal como hay que dárselo a la voz para que lo lea como se escribe."""
    t = _TRES_CIFRAS.sub(r"\1, \2, \3", texto or "")
    # «50 ha sido criticado» sonaba «cincuenta hectáreas sido criticado»: una coma tras la cifra lo evita.
    t = _CIFRA_HA.sub(r"\1, ha ", t)
    # El latín «cor» («inquietum est cor nostrum») lo deletreaba en inglés, «si-o-ar»: con k lo dice de corrido.
    return _COR.sub(lambda m: "K" + m.group(0)[1:] if m.group(0)[0] == "C" else "k" + m.group(0)[1:], t)


def unir_marcas(texto: str, timings: list[WordTiming]) -> list[WordTiming]:
    """Deshace en las marcas lo que `para_la_voz` separó: una marca por cada palabra del texto original."""
    out = list(timings)
    if _COR.search(texto or ""):
        out = [WordTiming(text=re.sub(r"\b([Kk])or\b", lambda m: ("C" if m.group(1) == "K" else "c") + "or", w.text), start_s=w.start_s, end_s=w.end_s) for w in out]
    desde = 0
    for m in _TRES_CIFRAS.finditer(texto or ""):
        cifras = list(m.groups())
        for i in range(desde, len(out) - 2):
            if [re.sub(r"\W", "", w.text) for w in out[i : i + 3]] == cifras:
                out[i : i + 3] = [WordTiming(text=m.group(0), start_s=out[i].start_s, end_s=out[i + 2].end_s)]
                desde = i + 1
                break
    return out


# El servicio corta a veces una locución antes del final sin dar error: el archivo llega, suena bien y le falta la
# última frase. Se vio al comprobar los audiolibros con un reconocedor de voz (2 de 74 lecciones, una frase del matiz
# sin decir). Dos señales lo delatan: llegan marcas para menos palabras de las que tiene el texto, o el audio dura
# menos que la última marca. Una locución así se trata como un fallo pasajero y se vuelve a pedir.
MARCAS_MIN = 0.85  # marcas de palabra recibidas / palabras del texto (lo normal es 0,97-1,03)
COLA_MIN_S = -0.05  # el audio termina, como poco, donde termina la última palabra (lo normal son 0,37 s de cola)


def incompleta(texto: str, timings: list[WordTiming], duracion_s: float) -> str:
    """Motivo por el que la locución no dice todo el texto, o cadena vacía si está entera."""
    palabras = len(re.findall(r"\w+", texto or ""))
    if not timings:
        return "" if palabras == 0 else "sin marcas de palabra"
    # En textos cortos el servicio funde a veces dos cifras con la palabra vecina («Lección 10: Las 42…»): se toleran
    # dos marcas de menos; el corte de verdad lo sigue delatando la duración.
    total = len((texto or "").split())
    # …y junta las cifras con su unidad o con la cifra vecina («400 a 1600 mg», «16.50 dólares»): cada palabra con
    # cifras puede venir sin marca propia.
    cifras = sum(1 for t in (texto or "").split() if any(c.isdigit() for c in t))
    if palabras >= 8 and len(timings) < min(MARCAS_MIN * total, total - 2) - cifras:
        return f"{len(timings)} marcas para {len(texto.split())} palabras"
    if duracion_s - timings[-1].end_s < COLA_MIN_S:
        return f"dura {duracion_s:.1f} s y la última palabra acaba en {timings[-1].end_s:.1f} s"
    return ""


REINTENTOS = 6  # intentos por locución ante un fallo pasajero del servicio (en total espera hasta minuto y medio)
ESPERA_REINTENTO_S = 3.0  # espera antes del segundo intento; se dobla en cada uno


def _ajuste(valor: str | None, unidad: str, por_defecto: str) -> str:
    """«0», «+0», «-8%» → «+0%», «+0%», «-8%» (edge-tts exige signo y unidad)."""
    v = (valor or "").strip().replace(" ", "")
    if not v:
        return por_defecto
    m = re.fullmatch(r"([+-]?)(\d{1,3})(?:%|[Hh]z)?", v)
    if not m:
        raise ValueError(f"Ajuste de voz no válido: «{valor}». Ejemplos: -8{unidad}, +0{unidad}, +5{unidad}.")
    return f"{m.group(1) or '+'}{m.group(2)}{unidad}"


class VozRetirada(RuntimeError):
    """La voz pedida ya no existe en el servicio: reintentar no lo arregla."""


class EdgeTTSEngine(TTSEngine):
    name = "edge"

    def __init__(
        self,
        voice: str | None = None,
        rate: str | None = None,
        pitch: str | None = None,
    ) -> None:
        self.voice = (voice or os.getenv("EDGE_VOICE", "es-ES-AlvaroNeural")).strip()
        # Ritmo y tono: «-8%», «+0%», «+5%» · «-2Hz», «+0Hz». Por parámetro, por entorno (EDGE_RATE, EDGE_PITCH) o los de siempre.
        self.rate = _ajuste(rate or os.getenv("EDGE_RATE"), "%", RITMO)
        self.pitch = _ajuste(pitch or os.getenv("EDGE_PITCH"), "Hz", TONO)
        self.proxy = _preparar_red()

    def default_voice(self) -> str:
        return self.voice

    def ajustes(self) -> str:
        """Lo que cambia el audio además de la voz (entra en la caché y en la huella). Vacío con los valores de siempre."""
        return "" if (self.rate, self.pitch) == (RITMO, TONO) else f"{self.rate},{self.pitch}"

    def sample_voices(self) -> list[str]:
        return EDGE_VOICES

    def variante(self, text: str, voice: str | None = None) -> str:
        """Para la caché: la misma frase dicha con apoyo es otro audio que la dicha sin él."""
        partes = ["apoyo-es-1"] if necesita_apoyo(text, voice or self.voice) else []
        if para_la_voz(text) != text:
            partes.append("cifras-1")
        return "+".join(partes)

    def _con_apoyo(self, text: str, out_path: Path, voice: str) -> list[WordTiming]:
        """Sintetiza «APOYO_ES + texto» y deja en `out_path` solo el texto, con sus marcas desplazadas."""
        n = len(APOYO_ES.split())
        with tempfile.TemporaryDirectory() as tmp:
            bruto = Path(tmp) / "con-apoyo.mp3"
            timings = asyncio.run(self._synth_async(f"{APOYO_ES} {text}", bruto, voice))
            if len(timings) <= n or not timings[n - 1].text.lower().startswith("espa"):
                raise RuntimeError("Edge TTS: las marcas de palabra no permiten recortar la frase de apoyo")
            corte = max(timings[n - 1].end_s, timings[n].start_s - APOYO_MARGEN_S)
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", str(bruto), "-ss", f"{corte:.3f}", "-c:a", "libmp3lame", "-b:a", "64k", "-ar", "24000", "-ac", "1", str(out_path)],
                check=True,
            )
        return [WordTiming(text=w.text, start_s=round(w.start_s - corte, 3), end_s=round(w.end_s - corte, 3)) for w in timings[n:]]

    # El servicio retira voces sin avisar y sigue contestando con otra: en diciembre de 2026 «fr-FR-RemyMultilingualNeural»
    # desapareció de su lista y lo que devolvía leía el español con fonética francesa, sin dar ningún error.
    # Antes de la primera locución se comprueba que la voz pedida sigue en la lista; si no, se para.
    _voces_servicio: frozenset[str] | None = None

    async def _comprobar_voz(self, voice: str) -> None:
        cls = type(self)
        if cls._voces_servicio is None:
            try:
                cls._voces_servicio = frozenset(v["ShortName"] for v in await edge_tts.list_voices(proxy=self.proxy))
            except Exception:  # noqa: BLE001 (si la lista no responde, no se bloquea por eso)
                cls._voces_servicio = frozenset()
        if cls._voces_servicio and voice not in cls._voces_servicio:
            raise VozRetirada(f"La voz «{voice}» ya no está en el servicio de Edge TTS: lo que devuelva puede no sonar en español. Elige otra voz (--voice).")

    async def _synth_async(self, text: str, out_path: Path, voice: str) -> list[WordTiming]:
        await self._comprobar_voz(voice)
        communicate = edge_tts.Communicate(
            para_la_voz(text),
            voice=voice,
            rate=self.rate,
            pitch=self.pitch,
            boundary="WordBoundary",
            proxy=self.proxy,
        )
        timings: list[WordTiming] = []
        out_path.parent.mkdir(parents=True, exist_ok=True)

        with out_path.open("wb") as audio_file:
            async for chunk in communicate.stream():
                ctype = chunk.get("type")
                if ctype == "audio":
                    audio_file.write(chunk["data"])
                elif ctype == "WordBoundary":
                    start_s = chunk["offset"] / 10_000_000.0
                    dur_s = chunk["duration"] / 10_000_000.0
                    timings.append(
                        WordTiming(
                            text=chunk["text"],
                            start_s=round(start_s, 3),
                            end_s=round(start_s + dur_s, 3),
                        )
                    )
        return unir_marcas(text, timings)

    def synthesize(self, text: str, out_path: Path, voice: str | None = None) -> TTSResult:
        chosen_voice = voice or self.voice
        # El servicio falla de vez en cuando sin motivo («No audio was received», un corte de red): en una tanda de
        # cientos de locuciones eso tumbaba una pieza de cada diez. Se reintenta con espera creciente antes de rendirse.
        ultimo: Exception | None = None
        timings: list[WordTiming] = []
        for intento in range(REINTENTOS):
            try:
                if necesita_apoyo(text, chosen_voice):
                    out_path.parent.mkdir(parents=True, exist_ok=True)
                    timings = self._con_apoyo(text, out_path, chosen_voice)
                else:
                    timings = asyncio.run(self._synth_async(text, out_path, chosen_voice))
                if out_path.exists() and out_path.stat().st_size > 0:
                    falta = incompleta(text, timings, probe_duration(out_path))
                    if not falta:
                        ultimo = None
                        break
                    ultimo = RuntimeError(f"Edge TTS devolvió un audio incompleto ({falta})")
                else:
                    ultimo = RuntimeError("Edge TTS devolvió un audio vacío")
            except VozRetirada:
                raise  # no es pasajero
            except Exception as exc:  # noqa: BLE001 (edge-tts y aiohttp lanzan tipos distintos para el mismo fallo pasajero)
                ultimo = exc
            if intento < REINTENTOS - 1:
                time.sleep(ESPERA_REINTENTO_S * (2**intento))
        if ultimo is not None:
            raise ultimo
        duration = probe_duration(out_path)
        if not timings:
            timings = estimate_word_timings(text, duration)
        return TTSResult(
            audio_path=out_path,
            duration_s=duration,
            engine_name="edge-tts",
            voice=chosen_voice,
            word_timings=timings,
        )
