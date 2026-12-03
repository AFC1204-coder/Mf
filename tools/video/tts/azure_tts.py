"""Voz de Azure AI Speech: el servicio oficial del que salen las voces de Edge TTS.

Sirve para seguir usando una voz que Edge TTS ha dejado de dar (en diciembre de 2026 retiró
«fr-FR-RemyMultilingualNeural», la de los vídeos y el audiolibro). Tiene un nivel gratuito mensual; pide una clave:

    AZURE_SPEECH_KEY     la clave del recurso de Speech (nunca en el repositorio)
    AZURE_SPEECH_REGION  su región, p. ej. «westeurope»

A diferencia de Edge TTS, aquí la etiqueta <lang> sí funciona: a las voces multilingües se les dice que el texto es
español, en vez de dejar que lo adivinen frase a frase.

Con el paquete `azure-cognitiveservices-speech` instalado llegan las marcas de cada palabra (el texto en pantalla va
al compás de la voz). Sin él se usa la API REST, que no las da: los tiempos se estiman a partir de la duración.
"""

from __future__ import annotations

import os
import time
from pathlib import Path
from xml.sax.saxutils import escape

import requests

from .base import TTSEngine, TTSResult, WordTiming, estimate_word_timings, probe_duration
from .edge_tts_engine import RITMO, TONO, _ajuste, incompleta, para_la_voz, unir_marcas

VOZ = "fr-FR-RemyMultilingualNeural"
IDIOMA = "es-ES"
FORMATO = "audio-24khz-48kbitrate-mono-mp3"
REINTENTOS = 4
ESPERA_S = 3.0


class AzureSinClave(RuntimeError):
    pass


def ssml(texto: str, voz: str, ritmo: str = RITMO, tono: str = TONO, idioma: str = IDIOMA) -> str:
    """El texto, tal cual, dentro de la voz; a las multilingües se les declara el idioma."""
    cuerpo = f'<prosody rate="{ritmo}" pitch="{tono}">{escape(para_la_voz(texto))}</prosody>'
    if "Multilingual" in voz:
        cuerpo = f'<lang xml:lang="{idioma}">{cuerpo}</lang>'
    return f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="{idioma}"><voice name="{escape(voz)}">{cuerpo}</voice></speak>'


class AzureTTSEngine(TTSEngine):
    name = "azure"

    def __init__(self, voice: str | None = None, rate: str | None = None, pitch: str | None = None) -> None:
        self.voice = (voice or os.getenv("AZURE_SPEECH_VOICE") or VOZ).strip()
        self.rate = _ajuste(rate or os.getenv("EDGE_RATE"), "%", RITMO)  # los mismos ajustes que con Edge
        self.pitch = _ajuste(pitch or os.getenv("EDGE_PITCH"), "Hz", TONO)
        self.key = (os.getenv("AZURE_SPEECH_KEY") or "").strip()
        self.region = (os.getenv("AZURE_SPEECH_REGION") or "").strip().lower()

    def default_voice(self) -> str:
        return self.voice

    def sample_voices(self) -> list[str]:
        return [VOZ, "es-ES-AlvaroNeural", "es-ES-ElviraNeural"]

    def ajustes(self) -> str:
        return "" if (self.rate, self.pitch) == (RITMO, TONO) else f"{self.rate},{self.pitch}"

    def _exigir_clave(self) -> None:
        if not self.key or not self.region:
            raise AzureSinClave("Faltan AZURE_SPEECH_KEY y AZURE_SPEECH_REGION (ver tools/video/LOTE.md, «La voz desde Azure»).")

    def _por_sdk(self, texto: str, out_path: Path, voz: str) -> list[WordTiming] | None:
        """Con el SDK: el audio y las marcas de palabra. None si el SDK no está instalado."""
        try:
            import azure.cognitiveservices.speech as sdk
        except ImportError:
            return None
        cfg = sdk.SpeechConfig(subscription=self.key, region=self.region)
        cfg.set_speech_synthesis_output_format(sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3)
        sint = sdk.SpeechSynthesizer(speech_config=cfg, audio_config=None)
        marcas: list[WordTiming] = []

        def al_marcar(evt) -> None:
            if evt.boundary_type != sdk.SpeechSynthesisBoundaryType.Word:
                return
            ini = evt.audio_offset / 10_000_000.0
            marcas.append(WordTiming(text=evt.text, start_s=round(ini, 3), end_s=round(ini + evt.duration.total_seconds(), 3)))

        sint.synthesis_word_boundary.connect(al_marcar)
        res = sint.speak_ssml_async(ssml(texto, voz, self.rate, self.pitch)).get()
        if res.reason != sdk.ResultReason.SynthesizingAudioCompleted:
            detalle = getattr(res, "cancellation_details", None)
            raise RuntimeError(f"Azure Speech no devolvió audio: {getattr(detalle, 'error_details', None) or res.reason}")
        out_path.write_bytes(res.audio_data)
        return unir_marcas(texto, marcas)

    def _por_rest(self, texto: str, out_path: Path, voz: str) -> list[WordTiming]:
        r = requests.post(
            f"https://{self.region}.tts.speech.microsoft.com/cognitiveservices/v1",
            headers={"Ocp-Apim-Subscription-Key": self.key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": FORMATO, "User-Agent": "video-tts"},
            data=ssml(texto, voz, self.rate, self.pitch).encode("utf-8"),
            timeout=120,
        )
        if r.status_code in (401, 403):
            raise AzureSinClave(f"Azure Speech no acepta la clave o la región ({r.status_code}).")
        if not r.ok or len(r.content) < 500:
            raise RuntimeError(f"Azure Speech: {r.status_code} {r.text[:160]}")
        out_path.write_bytes(r.content)
        return []

    def synthesize(self, text: str, out_path: Path, voice: str | None = None) -> TTSResult:
        self._exigir_clave()
        voz = voice or self.voice
        out_path.parent.mkdir(parents=True, exist_ok=True)
        ultimo: Exception | None = None
        marcas: list[WordTiming] = []
        for intento in range(REINTENTOS):
            try:
                con_sdk = None if os.getenv("AZURE_SPEECH_REST") else self._por_sdk(text, out_path, voz)
                marcas = con_sdk if con_sdk is not None else self._por_rest(text, out_path, voz)
                duracion = probe_duration(out_path)
                falta = incompleta(text, marcas, duracion) if marcas else ("" if duracion > 0.2 else "audio vacío")
                if not falta:
                    ultimo = None
                    break
                ultimo = RuntimeError(f"Azure Speech devolvió un audio incompleto ({falta})")
            except AzureSinClave:
                raise  # no es pasajero
            except Exception as exc:  # noqa: BLE001
                ultimo = exc
            if intento < REINTENTOS - 1:
                time.sleep(ESPERA_S * (2**intento))
        if ultimo is not None:
            raise ultimo
        duracion = probe_duration(out_path)
        return TTSResult(audio_path=out_path, duration_s=duracion, engine_name="azure-tts", voice=voz, word_timings=marcas or estimate_word_timings(text, duracion))
