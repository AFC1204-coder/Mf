"""Montaje: une fotogramas, voz y subtítulos de un episodio en un MP4 vertical (1080×1920).

La línea de tiempo la manda la voz: cada escena dura lo que su locución (más una pausa para
asimilar) y cada cambio en pantalla entra en la palabra que lo nombra. El vídeo se arma como una
lista de imágenes fijas con su duración (con fundidos precalculados) y una sola pasada de ffmpeg.
"""

from __future__ import annotations

import array
import hashlib
import itertools
import os
import shutil
import subprocess
import threading
import wave
from concurrent.futures import Future, ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from PIL import Image, ImageChops, ImageDraw, ImageFont

from .frames import HEIGHT, WIDTH, State, comprobar_fotogramas, episode_pages, find_chrome, render_frames
from .scriptwriter import Episode
from .text import split_sentences
from .tts.base import TTSEngine, WordTiming

FPS = 30
SAMPLE_RATE = 48000
FONTS_DIR = Path(__file__).resolve().parent / "assets" / "fonts"

LEAD_IN_S = 0.35  # silencio antes de la primera palabra
FADE_SCENE_S = 0.40  # fundido entre escenas
FADE_BEAT_S = 0.24  # fundido cuando aparece un elemento dentro de la escena
FADE_PAGE_S = 0.12  # fundido con el que se retira una frase antes de que entre la siguiente
FADE_STEP_S = 1 / 15  # resolución de los fundidos
SUB_Y = 1390  # franja de subtítulos (debajo del escenario)
SUB_H = 260


@dataclass
class RenderStyle:
    """Cómo se monta un formato. Los valores por defecto son los del formato «clase»."""

    width: int = WIDTH
    height: int = HEIGHT
    burn_subs: bool = True  # barra de subtítulos quemada (las piezas compartibles llevan el texto en el propio fotograma)
    lead_in_s: float = LEAD_IN_S
    fade_scene_s: float = FADE_SCENE_S
    fade_beat_s: float = FADE_BEAT_S
    progress_color: str = ""
    trim_tail_s: float | None = None  # si se da: el silencio que el motor deja tras la última palabra se recorta a esto  # «#rrggbb»: barra de progreso continua arriba (vacío = sin barra)
    push_s: float = 0.0  # si > 0: al cambiar de sección, el fotograma nuevo entra empujando al anterior (en vez de fundirse)
    reveal_s: float = 0.0  # si > 0: lo que cambia en un esquema no aparece de golpe, se dibuja de arriba abajo en este tiempo
    move_s: float = 0.0  # si > 0: duración del movimiento de los paneles de un esquema al cambiar de pieza (con `tweens`)
    reveal_text_s: float = 0.0  # si > 0: cada ráfaga de texto entra con un barrido breve de izquierda a derecha
    aire_frase_s: float = 0.0  # si > 0: entre el final de una frase y la siguiente hay al menos este silencio
    sfx: bool = False  # efectos de sonido sintetizados (ver `_pista_sfx`): cambio de sección, pieza de esquema, cuenta atrás
    extra_deps: list[Path] = field(default_factory=list)  # estilos propios, para la huella de los fotogramas


@dataclass
class SceneTiming:
    start_s: float
    speech_s: float  # duración de la voz (0 si la escena no tiene)
    total_s: float  # voz + pausa, o el silencio fijado
    words: list[tuple[str, float, float]] = field(default_factory=list)  # (palabra mostrada, inicio, fin) relativos


@dataclass
class RenderInfo:
    video: Path
    duration_s: float
    chapters: list[tuple[str, float]]  # (sección, segundo de inicio)
    voices: list[str]
    frames: int
    thumbnail: Path | None = None
    letra_min: float | None = None  # el texto más pequeño del escenario, en px (None: ese formato no se mide)


# ───────────────────────── audio ─────────────────────────

def _decode_pcm(audio_path: Path) -> bytes:
    """Cualquier audio → PCM 16 bits mono a 48 kHz (para sumar duraciones con exactitud de muestra)."""
    res = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(audio_path), "-f", "s16le", "-ac", "1", "-ar", str(SAMPLE_RATE), "pipe:1"],
        capture_output=True,
        check=True,
    )
    return res.stdout


def _silence(seconds: float) -> bytes:
    return b"\x00\x00" * max(0, int(round(seconds * SAMPLE_RATE)))


def align_words(tokens: list[str], timings: list[WordTiming], duration_s: float) -> list[tuple[str, float, float]]:
    """Asigna a cada palabra del texto mostrado su tramo de audio.

    Si el motor devuelve una marca por palabra, se usan tal cual; si no cuadran (el motor parte o
    une palabras, o el texto para la voz lleva algún cambio), se interpolan sobre las marcas.
    """
    if not tokens:
        return []
    if not timings:
        paso = duration_s / len(tokens)
        return [(t, round(i * paso, 3), round((i + 1) * paso, 3)) for i, t in enumerate(tokens)]
    if len(timings) == len(tokens):
        return [(t, w.start_s, max(w.end_s, w.start_s + 0.04)) for t, w in zip(tokens, timings)]
    n, m = len(tokens), len(timings)
    out: list[tuple[str, float, float]] = []
    for i, t in enumerate(tokens):
        a = timings[min(m - 1, int(i * m / n))]
        b = timings[min(m - 1, max(int(i * m / n), int((i + 1) * m / n) - 1))]
        out.append((t, a.start_s, max(b.end_s, a.start_s + 0.04)))
    return out


def respirar(pcm: bytes, words: list[tuple[str, float, float]], aire_s: float) -> tuple[bytes, list[tuple[str, float, float]]]:
    """Alarga el silencio que sigue a cada frase hasta `aire_s`, para que se distinga de una coma. No toca la voz.

    El silencio se añade en el punto más callado entre la última palabra de una frase y la primera de la siguiente; si
    ahí el motor no calla (enlaza las dos), se deja como está. Devuelve el audio y las palabras con sus tiempos nuevos.
    """
    tokens = [w for w, _, _ in words]
    largos = [len(f.split()) for f in split_sentences(" ".join(tokens), unir_restos=False)]
    trozos = [len(t.split()) for t in tokens]  # una raya suelta viaja pegada a su palabra
    if sum(largos) != sum(trozos):
        return pcm, words
    finales = set(itertools.accumulate(largos))
    muestras = array.array("h", pcm)
    paso = int(0.01 * SAMPLE_RATE)
    salida: list[bytes] = []
    nuevas: list[tuple[str, float, float]] = []
    corrido, desde, vistos = 0.0, 0, 0
    for i, (w, a, b) in enumerate(words):
        nuevas.append((w, round(a + corrido, 3), round(b + corrido, 3)))
        vistos += trozos[i]
        if vistos not in finales or i + 1 == len(words):
            continue
        sig = words[i + 1][1]
        falta = aire_s - (sig - b)
        x, y = int(max(a, b - 0.12) * SAMPLE_RATE), int((sig + 0.05) * SAMPLE_RATE)
        ventanas = [(sum(map(abs, muestras[k : k + paso])) / paso, k) for k in range(x, min(y, len(muestras)) - paso, paso)]
        if falta <= 0.02 or not ventanas:
            continue
        minimo = min(ventanas)[0]
        if minimo > 120:  # ≈ −49 dBFS: no hay silencio donde cortar
            continue
        callados = [k for v, k in ventanas if v <= max(minimo * 1.5, 12)]
        k = callados[len(callados) // 2] + paso // 2
        salida += [muestras[desde:k].tobytes(), _silence(falta)]
        desde = k
        corrido += len(salida[-1]) / 2 / SAMPLE_RATE
    salida.append(muestras[desde:].tobytes())
    return b"".join(salida), nuevas


def _spoken_tokens(narration: str) -> tuple[list[str], list[int]]:
    """Palabras que se pronuncian (las rayas sueltas no) y, para cada token del texto, su posición entre ellas."""
    hablados: list[str] = []
    mapa: list[int] = []
    for tok in narration.split():
        if any(ch.isalnum() for ch in tok):
            mapa.append(len(hablados))
            hablados.append(tok)
        else:
            mapa.append(max(0, len(hablados) - 1))
            if hablados:
                hablados[-1] = f"{hablados[-1]} {tok}"  # la raya no suena, pero se ve junto a su palabra
    return hablados, mapa


# ───────────────────────── subtítulos ─────────────────────────

def _font(filename: str, size: int, weight: int | None = None) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(FONTS_DIR / filename), size)
    if weight is not None:
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
    return f


Chunk = tuple[float, float, list[tuple[str, float, float]]]


def build_subtitle_chunks(timings: list[SceneTiming]) -> list[Chunk]:
    """Bloques de 3-4 palabras que nunca cruzan el final de una frase, con el tiempo de cada palabra."""
    chunks: list[Chunk] = []
    for st in timings:
        if not st.words:
            continue
        absolutas = [(w, st.start_s + a, st.start_s + b) for w, a, b in st.words]
        grupos: list[list[tuple[str, float, float]]] = []
        cur: list[tuple[str, float, float]] = []
        chars = 0
        for item in absolutas:
            largo = len(item[0]) + 1
            if cur and (len(cur) >= 4 or chars + largo > 26):
                grupos.append(cur)
                cur, chars = [item], len(item[0])
            else:
                cur.append(item)
                chars += largo
            if item[0].rstrip("\"'»”)").endswith((".", "!", "?", "…")):
                grupos.append(cur)
                cur, chars = [], 0
        if cur:
            grupos.append(cur)
        fin_voz = st.start_s + st.speech_s
        for i, g in enumerate(grupos):
            inicio = g[0][1]
            fin = grupos[i + 1][0][1] if i + 1 < len(grupos) else min(fin_voz + 0.25, st.start_s + st.total_s)
            chunks.append((round(inicio, 3), round(max(inicio + 0.25, fin), 3), g))
    return chunks


def _fmt_srt_time(sec: float) -> str:
    ms_total = int(round(max(0.0, sec) * 1000))
    h, resto = divmod(ms_total, 3_600_000)
    m, resto = divmod(resto, 60_000)
    s, ms = divmod(resto, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def _split_balanced(frase: list[tuple[str, float, float]], max_words: int = 14) -> list[list[tuple[str, float, float]]]:
    """Parte una frase larga en trozos parecidos, cortando en una coma si hay una cerca."""
    n = len(frase)
    if n <= max_words:
        return [frase]
    partes = -(-n // max_words)
    trozos: list[list[tuple[str, float, float]]] = []
    inicio = 0
    for k in range(1, partes):
        ideal = round(k * n / partes)
        candidatos = [j for j in range(max(inicio + 3, ideal - 3), min(n - 2, ideal + 3)) if frase[j - 1][0].rstrip("\"'»”)").endswith((",", ";", ":"))]
        corte = min(candidatos, key=lambda j: abs(j - ideal)) if candidatos else ideal
        if corte <= inicio:
            continue
        trozos.append(frase[inicio:corte])
        inicio = corte
    trozos.append(frase[inicio:])
    return trozos


def write_srt(timings: list[SceneTiming], out_srt: Path) -> Path:
    """Subtítulos por frase (para subir junto al vídeo): más legibles que los de 3-4 palabras."""
    lines: list[str] = []
    n = 0
    for st in timings:
        frase: list[tuple[str, float, float]] = []
        for i, item in enumerate(st.words):
            frase.append(item)
            if item[0].rstrip("\"'»”)").endswith((".", "!", "?", "…")) or i == len(st.words) - 1:
                for trozo in _split_balanced(frase):
                    n += 1
                    ini = st.start_s + trozo[0][1]
                    fin = st.start_s + trozo[-1][2]
                    lines += [str(n), f"{_fmt_srt_time(ini)} --> {_fmt_srt_time(max(fin, ini + 0.4))}", " ".join(w for w, _, _ in trozo), ""]
                frase = []
    out_srt.write_text("\n".join(lines), encoding="utf-8")
    return out_srt


def _subtitle_track(chunks: list[Chunk], total_s: float, sub_dir: Path) -> Path:
    """Pista de subtítulos con la palabra activa resaltada: una imagen por palabra, unidas con `concat`."""
    if sub_dir.exists():
        shutil.rmtree(sub_dir)
    sub_dir.mkdir(parents=True)
    f_sub = _font("Outfit-Regular.ttf", 54, 700)
    medida = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    blank = sub_dir / "blank.png"
    Image.new("RGBA", (WIDTH, SUB_H), (0, 0, 0, 0)).save(blank, compress_level=1)

    entries: list[tuple[Path, float]] = []
    cursor = 0.0
    n = 0
    for start, end, words in chunks:
        if start > cursor + 0.04:
            entries.append((blank, start - cursor))
            cursor = start
        texto = " ".join(w[0] for w in words)
        tb = medida.textbbox((0, 0), texto, font=f_sub)
        total_w, text_h = tb[2] - tb[0], tb[3] - tb[1]
        box_w = min(WIDTH - 80, total_w + 68)
        box_h = max(86, text_h + 40)
        bx0, by0 = (WIDTH - box_w) // 2, (SUB_H - box_h) // 2
        avances = [medida.textbbox((0, 0), w[0] + " ", font=f_sub)[2] for w in words]
        for i, (_, w_start, _) in enumerate(words):
            seg_start = max(cursor, w_start if i > 0 else cursor)
            seg_end = words[i + 1][1] if i + 1 < len(words) else end
            seg_dur = max(0.06, seg_end - seg_start)
            n += 1
            png = sub_dir / f"sub_{n:05d}.png"
            im = Image.new("RGBA", (WIDTH, SUB_H), (0, 0, 0, 0))
            draw = ImageDraw.Draw(im)
            draw.rounded_rectangle([bx0, by0, bx0 + box_w, by0 + box_h], radius=24, fill=(10, 10, 10, 238), outline=(62, 62, 62, 255), width=2)
            x = (WIDTH - total_w) // 2
            y = by0 + (box_h - 56) // 2 - 4
            for j, (tok, _, _) in enumerate(words):
                draw.text((x, y), tok, font=f_sub, fill=(232, 197, 106, 255) if j == i else (237, 232, 223, 255))
                x += avances[j]
            im.save(png, compress_level=1)
            entries.append((png, seg_dur))
            cursor += seg_dur
    if total_s > cursor + 0.02:
        entries.append((blank, total_s - cursor))
    return _write_concat(entries, sub_dir / "subs.txt")


SFX_NIVEL = 1.0  # volumen de los efectos frente a la voz ya normalizada


def _pista_sfx(eventos: list[tuple[float, str]], total_s: float, out_wav: Path) -> Path:
    """Efectos de sonido **sintetizados aquí** (ningún archivo de terceros): un tono o un soplo breve y bajo en cada
    cambio que se ve. `paso`: cambio de sección (soplo que sube) · `pieza`: entra o se abre una pieza del esquema
    (toque corto) · `tic`: cuenta atrás de la pausa para pensar · `resp`: llega la respuesta (dos notas).
    Mismo guion, mismos sonidos: el ruido sale de una semilla fija."""
    import math
    import random

    n = int((total_s + 0.5) * SAMPLE_RATE)
    buf = [0.0] * n
    rng = random.Random(7)

    def poner(t0: float, muestras: list[float]) -> None:
        i0 = int(t0 * SAMPLE_RATE)
        for k, v in enumerate(muestras):
            if 0 <= i0 + k < n:
                buf[i0 + k] += v

    def tono(hz: float, dur: float, amp: float, caida: float = 5.0, hz_fin: float | None = None) -> list[float]:
        m = int(dur * SAMPLE_RATE)
        out, fase = [], 0.0
        for k in range(m):
            x = k / m
            f = hz + ((hz_fin or hz) - hz) * x
            fase += 2 * math.pi * f / SAMPLE_RATE
            ataque = min(1.0, k / (0.004 * SAMPLE_RATE))
            out.append(amp * ataque * math.exp(-caida * x) * math.sin(fase))
        return out

    def soplo(dur: float, amp: float) -> list[float]:
        m = int(dur * SAMPLE_RATE)
        out, y = [], 0.0
        for k in range(m):
            x = k / m
            alfa = 0.02 + 0.10 * x  # el filtro se abre: el soplo «sube»
            y += alfa * (rng.uniform(-1, 1) - y)
            out.append(amp * math.sin(math.pi * x) ** 2 * y)
        return out

    for t0, tipo in eventos:
        if tipo == "paso":
            poner(t0, soplo(0.34, 0.5))
        elif tipo == "pieza":
            poner(t0, tono(740, 0.09, 0.13, caida=6, hz_fin=660))
        elif tipo == "tic":
            poner(t0, tono(520, 0.07, 0.16, caida=7))
        elif tipo == "resp":
            poner(t0, tono(587, 0.16, 0.14, caida=4))
            poner(t0 + 0.11, tono(880, 0.30, 0.14, caida=4))
    pcm = array.array("h", (int(max(-1.0, min(1.0, v)) * 32767 * SFX_NIVEL) for v in buf))
    with wave.open(str(out_wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(pcm.tobytes())
    return out_wav


def _write_concat(entries: list[tuple[Path, float]], out_txt: Path) -> Path:
    lines: list[str] = []
    for p, d in entries:
        lines.append(f"file '{p.resolve().as_posix()}'")
        lines.append(f"duration {d:.4f}")
    if entries:
        lines.append(f"file '{entries[-1][0].resolve().as_posix()}'")  # el demuxer necesita repetir el último
    out_txt.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out_txt


# ───────────────────────── imagen ─────────────────────────

def _formato_montaje(work_dir: Path, cortes: int, size: tuple[int, int]) -> str:
    """Con qué formato se guardan las imágenes de paso: «.ppm» (sin comprimir) si sobra disco; si no, «.png».

    Comprimir y descomprimir PNG era casi la mitad del montaje. El vídeo sale idéntico, pero cada imagen ocupa unos 6 MB
    hasta que termina: en una pieza de cuatro minutos, unos 6 GB. Se exige ese hueco con holgura."""
    hace_falta = cortes * 7 * size[0] * size[1] * 3 + 2 * 10**9  # cada corte trae de media unas cuatro imágenes; se cuentan siete
    return ".ppm" if shutil.disk_usage(work_dir).free > hace_falta else ".png"


def _sin_comprimir(entries: list[tuple[Path, float]], destino: Path) -> list[tuple[Path, float]]:
    """Las mismas entradas con todas las imágenes en PPM (ffmpeg pide que las de una lista sean del mismo tipo)."""
    pngs = [p for p in dict.fromkeys(p for p, _ in entries) if p.suffix == ".png"]
    destino.mkdir(parents=True, exist_ok=True)
    nuevas = {p: destino / f"{i:05d}_{p.stem}.ppm" for i, p in enumerate(pngs)}

    def pasar(p: Path) -> None:
        with Image.open(p) as im:
            im.convert("RGB").save(nuevas[p])

    with ThreadPoolExecutor(max_workers=max(1, min(6, os.cpu_count() or 2))) as pool:
        list(pool.map(pasar, pngs))
    return [(nuevas.get(p, p), d) for p, d in entries]


def _guardar(im: Image.Image, p: Path) -> None:
    im.save(p, **({"compress_level": 1} if p.suffix == ".png" else {}))


def _blend_frames(a: Path, b: Path, steps: int, blend_dir: Path, ext: str = ".png") -> list[Path]:
    """Fotogramas intermedios de un fundido de `a` a `b` (se guardan y se reutilizan).

    Pasa por lo que los dos tienen en común (lo más oscuro de cada punto): una frase se va antes de que llegue la
    siguiente y nunca se leen las dos una encima de otra. Lo que no cambia no parpadea."""
    clave = hashlib.sha256(f"{a.name}|{b.name}|{steps}".encode()).hexdigest()[:16]
    outs = [blend_dir / f"b_{clave}_{i}{ext}" for i in range(steps)]
    if all(p.exists() for p in outs):
        return outs
    blend_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(a) as ia, Image.open(b) as ib:
        ia, ib = ia.convert("RGB"), ib.convert("RGB")
        medio = ImageChops.darker(ia, ib)
        for i, p in enumerate(outs):
            t = 2 * (i + 1) / (steps + 1)
            _guardar(Image.blend(ia, medio, t) if t <= 1 else Image.blend(medio, ib, t - 1), p)
    return outs


def _push_frames(a: Path, b: Path, steps: int, blend_dir: Path, ext: str = ".png") -> list[Path]:
    """Fotogramas de un empuje lateral de `a` a `b`: el nuevo entra por la derecha y frena al llegar."""
    clave = hashlib.sha256(f"empuje|{a.name}|{b.name}|{steps}".encode()).hexdigest()[:16]
    outs = [blend_dir / f"e_{clave}_{i}{ext}" for i in range(steps)]
    if all(p.exists() for p in outs):
        return outs
    blend_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(a) as ia, Image.open(b) as ib:
        ia, ib = ia.convert("RGB"), ib.convert("RGB")
        ancho = ia.width
        for i, p in enumerate(outs):
            t = (i + 1) / (steps + 1)
            dx = int(round(ancho * (1 - (1 - t) ** 3)))  # sale deprisa y frena
            lienzo = Image.new("RGB", ia.size)
            lienzo.paste(ia, (-dx, 0))
            lienzo.paste(ib, (ancho - dx, 0))
            _guardar(lienzo, p)
    return outs


def _reveal_frames(a: Path, b: Path, steps: int, blend_dir: Path, hacia: str = "abajo", ext: str = ".png") -> list[Path]:
    """Fotogramas en los que lo que cambia de `a` a `b` se va descubriendo con un barrido de borde suave
    (hacia «abajo» o hacia la «derecha»): la pieza nueva de un esquema se dibuja, no aparece de golpe.
    Solo se toca la zona que cambia; el resto del fotograma no se mueve. [] si no cambia nada."""
    from PIL import ImageChops

    clave = hashlib.sha256(f"barrido|{hacia}|{a.name}|{b.name}|{steps}".encode()).hexdigest()[:16]
    outs = [blend_dir / f"r_{clave}_{i}{ext}" for i in range(steps)]
    if all(p.exists() for p in outs):
        return outs
    blend_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(a) as ia, Image.open(b) as ib:
        ia, ib = ia.convert("RGB"), ib.convert("RGB")
        caja = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v > 10 else 0).getbbox()
        if not caja:
            return []
        x0, y0, x1, y1 = caja
        ra, rb = ia.crop(caja), ib.crop(caja)
        w, h = x1 - x0, y1 - y0
        if hacia == "derecha" and h > ia.height * 0.45:
            hacia = "abajo"  # un cambio que ocupa media pantalla no es una palabra que entra
        largo = h if hacia == "abajo" else w
        suave = max(24, int(largo * 0.22))
        for i, p in enumerate(outs):
            t = (i + 1) / (steps + 1)
            t = 1 - (1 - t) ** 2  # sale deprisa y frena
            frente = t * (largo + suave)
            rampa = bytes(max(0, min(255, int(255 * (frente - k) / suave))) for k in range(largo))
            mascara = Image.frombytes("L", (1, largo) if hacia == "abajo" else (largo, 1), rampa).resize((w, h))
            lienzo = ia.copy()
            lienzo.paste(Image.composite(rb, ra, mascara), (x0, y0))
            _guardar(lienzo, p)
    return outs


def _video_entries(
    cuts: list[tuple[float, Path, bool]],
    total_s: float,
    blend_dir: Path,
    fade_scene_s: float = FADE_SCENE_S,
    fade_beat_s: float = FADE_BEAT_S,
    push_s: float = 0.0,
    reveal_s: float = 0.0,
    reveal_text_s: float = 0.0,
    movimientos: dict[int, list[Path]] | None = None,
    move_s: float = 0.0,
    ext: str = ".png",
) -> list[tuple[Path, float]]:
    """De una lista de cortes (segundo, imagen, ¿cambia de escena?) a imágenes con duración, con fundidos."""
    entries: list[tuple[Path, float]] = []
    with ThreadPoolExecutor(max_workers=max(1, min(6, os.cpu_count() or 2))) as pool:
        encargos: dict[tuple, Future] = {}

        def encargar(fn, *args) -> Future:
            """Cada transición se dibuja aparte y a la vez que las demás; la que se repite, una sola vez."""
            clave = (fn, *args)
            if clave not in encargos:
                encargos[clave] = pool.submit(fn, *args)
            return encargos[clave]

        # Por cada corte: (transición que lleva a él, lo que dura, en cuántos pasos, imagen de llegada, su hueco).
        tramos: list[tuple[Future | list[Path], float, int, Path, float]] = []
        for i, (t0, png, new_scene) in enumerate(cuts):
            t1 = cuts[i + 1][0] if i + 1 < len(cuts) else total_s
            slot = t1 - t0
            if slot <= 0:
                continue
            antes = cuts[i - 1][1] if i > 0 else png
            distinto = antes != png
            fade = 0.0
            if distinto:
                fade = fade_scene_s if new_scene in (1, 2, 3) else FADE_PAGE_S if new_scene == 5 else fade_beat_s
                if slot < fade + (0.05 if new_scene == 5 else 0.2):
                    fade = 0.0
            mov = (movimientos or {}).get(i)
            barrido = (reveal_s if new_scene == 3 else reveal_text_s if new_scene == 4 else 0.0) if distinto else 0.0
            if mov and move_s and slot >= move_s + 0.1:
                # Movimiento real: los paneles del esquema van de donde estaban a donde van, fotograma a fotograma.
                tramos.append((mov, move_s, len(mov), png, slot))
            elif barrido and slot >= barrido + 0.08:
                steps = max(2, int(round(barrido * FPS)))
                tramos.append((encargar(_reveal_frames, antes, png, steps, blend_dir, "abajo" if new_scene == 3 else "derecha", ext), barrido, steps, png, slot))
            elif fade and push_s and new_scene == 2 and slot >= push_s + 0.2:
                steps = max(4, int(round(push_s * FPS)))
                tramos.append((encargar(_push_frames, antes, png, steps, blend_dir, ext), push_s, steps, png, slot))
            elif fade:
                steps = max(2, int(round(fade / FADE_STEP_S)))
                tramos.append((encargar(_blend_frames, antes, png, steps, blend_dir, ext), fade, steps, png, slot))
            else:
                tramos.append(([], 0.0, 1, png, slot))
        for origen, dura, steps, png, slot in tramos:
            cuadros = origen.result() if isinstance(origen, Future) else origen
            entries += [(b, dura / steps) for b in cuadros]
            entries.append((png, slot - (dura if cuadros else 0.0)))
    return entries


# ───────────────────────── escenas en movimiento ─────────────────────────

@dataclass
class Capa:
    """Un dibujo ya filmado: su vídeo, dónde va, de cuándo a cuándo, y el fotograma entero con el que se despide."""

    video: Path
    x: int
    y: int
    inicio: float
    fin: float
    ultimo_corte: int
    salida: Path


FPS_CALMA = 15  # entre un cambio y el siguiente el dibujo solo respira: la mitad de fotogramas bastan
CAMBIO_S = 0.75  # tras cada cambio, y al entrar, todos los fotogramas


def _instantes(dura: float, sucesos: list[float]) -> list[tuple[float, int]]:
    """Qué instantes se filman: (segundo, cuántos fotogramas del vídeo dura). Todos junto a un cambio; en calma, uno sí y uno no."""
    n, k, out = max(1, round(dura * FPS)), 0, []
    paso = FPS // FPS_CALMA
    while k < n:
        t = k / FPS
        vivo = t < 1.4 or any(s - 0.04 <= t <= s + CAMBIO_S for s in sucesos)
        d = 1 if vivo else min(paso, n - k)
        out.append((t, d))
        k += d
    return out


def _filmar_vivas(
    vivas: list[Any], entradas: list[tuple[float, int]], total_s: float, style: RenderStyle, carpeta: Path, size: tuple[int, int], frames_dir: Path,
) -> list[Capa]:
    """Filma los dibujos (`compartir_frames.EscenaViva`) con los segundos reales de la locución.

    Cada capa empieza cuando su sección ya ha entrado y acaba cuando empieza la siguiente: las transiciones mueven el fotograma entero."""
    if not vivas:
        return []
    from .cdp import Viva, capture_vivas

    carpeta.mkdir(parents=True, exist_ok=True)
    pedidos: list[tuple[Any, float, float, Viva, list[int]]] = []
    salidas: list[str] = []
    for v in vivas:
        a, b = v.estados[0], v.estados[-1]
        entra, codigo = entradas[a]
        inicio = entra + (0.0 if a == 0 else style.push_s if codigo == 2 else style.fade_scene_s if codigo in (1, 3) else FADE_PAGE_S if codigo == 5 else style.reveal_text_s)
        inicio = round(inicio * FPS) / FPS
        fin = entradas[b + 1][0] if b + 1 < len(entradas) else total_s
        if fin - inicio < 0.3:
            continue
        segundos = [entradas[e][0] - inicio for e in v.estados]
        n = len(pedidos)
        html = carpeta / f"v{n:02d}.html"
        html.write_text(v.pagina(segundos), encoding="utf-8")
        marcas = _instantes(fin - inicio, segundos)
        cuadros = carpeta / f"v{n:02d}"
        cuadros.mkdir(exist_ok=True)
        pedidos.append((v, inicio, fin, Viva(html, [t for t, _ in marcas], cuadros), [d for _, d in marcas]))
        salidas.append(v.pagina(segundos, ahora=fin - inicio, estado=len(v.estados) - 1))
    capture_vivas(find_chrome(), [p[3] for p in pedidos], *size, workers=max(1, min(4, os.cpu_count() or 2)))
    pngs = render_frames(salidas, frames_dir, size=size, extra_deps=style.extra_deps)
    capas = []
    for (v, inicio, fin, filmada, duras), png in zip(pedidos, pngs):
        fotos = [(filmada.carpeta / f"{k:05d}.jpg", d / FPS) for k, d in enumerate(duras)]
        video = filmada.carpeta.with_suffix(".mp4")
        res = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(_write_concat(fotos, filmada.carpeta.with_suffix(".txt"))),
             "-vf", f"scale=out_range=tv:out_color_matrix=bt601,format=yuv420p,fps={FPS}", "-t", f"{sum(duras) / FPS:.4f}",
             "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", str(video)],
            capture_output=True, text=True,
        )
        if res.returncode != 0:
            raise RuntimeError(f"ffmpeg falló al montar una escena en movimiento: {res.stderr.strip()[-400:]}")
        shutil.rmtree(filmada.carpeta, ignore_errors=True)
        capas.append(Capa(video, filmada.rect[0], filmada.rect[1], inicio, fin, v.estados[-1], png))
    return capas


# ───────────────────────── episodio ─────────────────────────

def _chapters_file(chapters: list[tuple[str, float]], total_s: float, episode: Episode, out: Path) -> Path:
    def esc(v: str) -> str:
        return "".join("\\" + c if c in "=;#\\\n" else c for c in v)

    lines = [";FFMETADATA1", f"title={esc(episode.title)}", f"album={esc(episode.book_title)}"]
    if episode.book_author:
        lines.append(f"artist={esc(episode.book_author)}")
    if episode.number:
        lines.append(f"track={episode.number}/{episode.total}")
    for i, (name, start) in enumerate(chapters):
        end = chapters[i + 1][1] if i + 1 < len(chapters) else total_s
        lines += ["[CHAPTER]", "TIMEBASE=1/1000", f"START={int(start * 1000)}", f"END={int(end * 1000)}", f"title={esc(name)}"]
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out


def render_episode(
    episode: Episode,
    tts: TTSEngine,
    work_dir: Path,
    out_mp4: Path,
    frames_dir: Path | None = None,
    voice: str | None = None,
    photo: Path | None = None,
    log=print,
    style: RenderStyle | None = None,
    pages: tuple[list[State], list[str]] | None = None,
    thumb_page: str | None = None,
    tweens: dict[int, list[str]] | None = None,
    vivas: list[Any] | None = None,
) -> RenderInfo:
    """Renderiza un episodio completo. Devuelve duración, capítulos (para la descripción) y voces usadas.

    `style`, `pages` y `thumb_page` permiten montar otro formato (las piezas compartibles) con la misma
    línea de tiempo: otro tamaño, otros fotogramas, sin barra de subtítulos y con miniatura propia.
    """
    style = style or RenderStyle()
    work_dir.mkdir(parents=True, exist_ok=True)
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    frames_dir = frames_dir or (work_dir / "frames")
    size = (style.width, style.height)

    # 0 · La voz se va pidiendo mientras se dibujan los fotogramas: son esperas de red, no compiten por la máquina.
    audio_dir = work_dir / "audio"

    sin_voz = threading.Event()

    def pedir_voces() -> list[Any]:
        voces = []
        for i, scene in enumerate(episode.scenes):
            if sin_voz.is_set():  # los fotogramas han fallado: no se pide más
                break
            # La segunda voz que pide una escena es una voz de Edge: con otro motor se lee todo con la voz de siempre.
            otra = scene.view.get("voz") if isinstance(scene.view, dict) and getattr(getattr(tts, "engine", tts), "name", "") == "edge" else None
            voces.append(tts.synthesize(scene.speech, audio_dir / f"escena_{i + 1:02d}.mp3", voice=otra or voice) if scene.narration else None)
        return voces

    hilo_voz = ThreadPoolExecutor(max_workers=1)
    voz_pedida = hilo_voz.submit(pedir_voces)
    hilo_voz.shutdown(wait=False)

    # 1 · Fotogramas.
    try:
        states, docs = pages if pages is not None else episode_pages(episode, photo)
        # Fotogramas intermedios (movimiento dentro de un esquema): índice del estado de llegada → sus HTML.
        tweens = tweens or {}
        docs = list(docs)
        for viva in vivas or []:
            docs[viva.estados[0]] = viva.vacia
        docs_mov = [d for n in sorted(tweens) for d in tweens[n]]
        todos = render_frames(docs + docs_mov + ([thumb_page] if thumb_page else []), frames_dir, size=size, extra_deps=style.extra_deps)
        letra_min = comprobar_fotogramas(todos)  # lo que no se lee no se monta
    except BaseException:
        sin_voz.set()
        raise
    pngs = todos[: len(docs)]
    mov_pngs: dict[int, list[Path]] = {}
    k = len(docs)
    for n in sorted(tweens):
        mov_pngs[n] = todos[k : k + len(tweens[n])]
        k += len(tweens[n])
    log(f"      ✓ {len(set(pngs))} fotogramas")
    voces = voz_pedida.result()

    # 2 · Voz, escena a escena, y línea de tiempo.
    pcm = bytearray(_silence(style.lead_in_s))
    timings: list[SceneTiming] = []
    voices: list[str] = []
    cursor = style.lead_in_s
    for scene, res in zip(episode.scenes, voces):
        if res is not None:
            datos = _decode_pcm(res.audio_path)
            if style.trim_tail_s is not None and res.word_timings:
                # Edge deja ~1 s de silencio tras la última palabra, que se suma a la pausa del guion: en un vídeo
                # corto son segundos de aire muerto. La pausa la manda el guion (pause_after_s), no el motor.
                fin = int((max(w.end_s for w in res.word_timings) + style.trim_tail_s) * SAMPLE_RATE) * 2
                datos = datos[: max(2, min(len(datos), fin))]
            speech_s = len(datos) / 2 / SAMPLE_RATE
            etiqueta = f"{res.engine_name} · {res.voice}"
            if etiqueta not in voices:
                voices.append(etiqueta)
            hablados, _ = _spoken_tokens(scene.narration)
            palabras = align_words(hablados, res.word_timings, speech_s)
            if style.aire_frase_s and res.word_timings:
                datos, palabras = respirar(datos, palabras, style.aire_frase_s)
                speech_s = len(datos) / 2 / SAMPLE_RATE
            total = speech_s + scene.pause_after_s
            pcm += datos + _silence(scene.pause_after_s)
            timings.append(SceneTiming(cursor, speech_s, total, palabras))
        else:
            total = scene.hold_s + scene.pause_after_s
            pcm += _silence(total)
            timings.append(SceneTiming(cursor, 0.0, total, []))
        cursor += timings[-1].total_s
    # La duración real es la del audio (las pausas se redondean a muestras).
    total_s = len(pcm) / 2 / SAMPLE_RATE
    log(f"      ✓ locución: {total_s / 60:.1f} min [{', '.join(voices) or 'sin voz'}]")

    # 3 · Cuándo entra cada estado.
    cuts: list[tuple[float, Path, bool]] = []
    states_prev: list[State] = []
    eventos: list[tuple[float, str]] = []  # (momento, tipo) de los efectos de sonido, si el estilo los pide
    movimientos: dict[int, list[Path]] = {}  # índice del corte → fotogramas intermedios que llevan a él
    entradas_estado: list[tuple[float, int]] = []  # de cada estado: cuándo entra y con qué transición
    for n_estado, (st, png) in enumerate(zip(states, pngs)):
        scene = episode.scenes[st.scene_index]
        tm = timings[st.scene_index]
        es_inicio = st.at_word == 0 and st.at_s == 0.0
        if es_inicio:
            t = 0.0 if st.scene_index == 0 else tm.start_s
        elif st.at_s is not None:
            t = tm.start_s + st.at_s
        else:
            _, mapa = _spoken_tokens(scene.narration)
            pos = mapa[min(len(mapa) - 1, max(0, st.at_word or 0))] if mapa else 0
            t = tm.start_s + (tm.words[min(pos, len(tm.words) - 1)][1] if tm.words else 0.0) - st.antes_s
        t = min(max(t, cuts[-1][0] if cuts else 0.0), max(0.0, tm.start_s + tm.total_s - 0.12))
        # 0: cambio dentro de la escena · 1: escena nueva · 2: escena nueva que además cambia de sección
        cambia = st.scene_index > 0 and (scene.section, scene.kind) != (episode.scenes[st.scene_index - 1].section, episode.scenes[st.scene_index - 1].kind)
        # · 3: cambio dentro de un esquema (se dibuja) · 4: ráfaga de texto (entra con un barrido)
        # Cada cambio, con la transición que le corresponde:
        #  · se AÑADE algo sobre lo que había (una pieza del esquema, una ráfaga de texto en la misma página) → se dibuja;
        #  · se SUSTITUYE lo que había (otra pieza abierta, otra página de texto) → fundido: un barrido mezclaría dos textos.
        if es_inicio:
            codigo = 2 if cambia else 1
        elif scene.kind == "c-figura" and style.reveal_s:
            codigo = 3
        elif scene.kind == "c-frase" and style.reveal_text_s:
            limpia = st.view.get("shown") == ((st.view.get("pages") or [[0]])[int(st.view.get("page") or 0)][0])  # se retira la frase anterior
            misma_pagina = bool(states_prev) and states_prev[-1].scene_index == st.scene_index and states_prev[-1].view.get("page") == st.view.get("page")
            codigo = 4 if misma_pagina and not limpia else 5
        else:
            codigo = 0
        if es_inicio and cambia and st.scene_index > 0:
            eventos.append((t, "resp" if scene.section == "Respuesta" else "tic" if scene.kind == "c-pausa" else "paso"))
        elif scene.kind == "c-pausa" and not es_inicio:
            eventos.append((t, "tic"))
        elif codigo == 3 and (st.view.get("mode") == "pieza" or st.view.get("shown") is not None):
            eventos.append((t, "pieza"))
        states_prev.append(st)
        if n_estado in mov_pngs:
            movimientos[len(cuts)] = mov_pngs[n_estado]
        cuts.append((t, png, codigo))
        entradas_estado.append((t, codigo))

    # 3b · Lo que se mueve entre corte y corte: cada dibujo se filma aparte y va encima de sus fotogramas.
    capas = _filmar_vivas(vivas or [], entradas_estado, total_s, style, work_dir / "vivas", size, frames_dir)
    for capa in capas:
        # Al irse, la transición parte del dibujo tal como estaba en ese instante, no de la imagen quieta.
        k = capa.ultimo_corte + 1 + sum(1 for c in capas if c.ultimo_corte < capa.ultimo_corte)
        cuts.insert(k, (max(cuts[k - 1][0], capa.fin - 0.02), capa.salida, 0))
        movimientos = {(n + 1 if n >= k else n): v for n, v in movimientos.items()}
    if capas:
        log(f"      ✓ {len(capas)} escenas en movimiento ({sum(c.fin - c.inicio for c in capas):.0f} s)")

    blend_dir = work_dir / "fundidos"
    ext = _formato_montaje(work_dir, len(cuts), size)
    entradas_video = _video_entries(cuts, total_s, blend_dir, style.fade_scene_s, style.fade_beat_s, style.push_s, style.reveal_s, style.reveal_text_s, movimientos, style.move_s, ext)
    if ext == ".ppm":
        entradas_video = _sin_comprimir(entradas_video, work_dir / "sin_comprimir")
    video_txt = _write_concat(entradas_video, work_dir / "video.txt")

    # 4 · Capítulos: dónde empieza cada sección del índice.
    chapters: list[tuple[str, float]] = []
    con_seccion = [i for i, s in enumerate(episode.scenes) if s.section]
    for i, (scene, tm) in enumerate(zip(episode.scenes, timings)):
        nombre = scene.section or ("Inicio" if (not con_seccion or i < con_seccion[0]) else "Cierre")
        if not chapters or chapters[-1][0] != nombre:
            chapters.append((nombre, 0.0 if not chapters else round(tm.start_s, 2)))

    # 5 · Subtítulos y audio.
    chunks = build_subtitle_chunks(timings)
    write_srt(timings, out_mp4.with_suffix(".srt"))
    wav = work_dir / "locucion.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(bytes(pcm))
    con_voz = any(array.array("h", bytes(pcm[: 2 * SAMPLE_RATE * 30])))  # el motor «mudo» no se normaliza
    meta = _chapters_file(chapters, total_s, episode, work_dir / "capitulos.txt")

    # 6 · Mezcla final.
    # Entradas: 0 fotogramas · 1 locución · 2 metadatos · (3 subtítulos, si se queman).
    audio_filter = "[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]" if con_voz else "[1:a]anull[a]"
    entradas = ["-f", "concat", "-safe", "0", "-i", str(video_txt), "-i", str(wav), "-f", "ffmetadata", "-i", str(meta)]
    # Primero el color y luego los 30 por segundo: así cada imagen se convierte una vez y no una por fotograma (sale idéntico).
    video_filter = f"[0:v]format=yuv420p,fps={FPS}[v0]"
    ultimo = "v0"
    if style.sfx and eventos and not style.burn_subs:
        fx = _pista_sfx(eventos, total_s, work_dir / "efectos.wav")
        entradas += ["-i", str(fx)]  # entrada 3: va antes que los subtítulos, que aquí no se queman
        audio_filter = audio_filter.replace("[a]", "[voz]") + ";[3:a]aresample=48000[fx];[voz][fx]amix=inputs=2:duration=first:normalize=0[a]"
    for capa in capas:
        n = entradas.count("-i")
        entradas += ["-i", str(capa.video)]
        video_filter += f";[{n}:v]setpts=PTS-STARTPTS+{capa.inicio:.4f}/TB[c{n}];[{ultimo}][c{n}]overlay={capa.x}:{capa.y}:eof_action=pass[w{n}]"
        ultimo = f"w{n}"
    if style.burn_subs:
        subs_txt = _subtitle_track(chunks, total_s, work_dir / "subs")
        entradas += ["-f", "concat", "-safe", "0", "-i", str(subs_txt)]
        video_filter += f";[{ultimo}][3:v]overlay=0:{SUB_Y}:eof_action=pass[v1]"
        ultimo = "v1"
    if style.progress_color:
        # Barra de progreso continua: lo único que se mueve entre corte y corte (el vídeo no parece una diapositiva).
        color = "0x" + style.progress_color.lstrip("#")
        video_filter += (
            f";color=c={color}:s={style.width}x10:r={FPS}[pb];"
            f"[{ultimo}][pb]overlay=x='-W+W*t/{total_s:.3f}':y=0:shortest=0:eof_action=pass[v2]"
        )
        ultimo = "v2"
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        *entradas,
        "-filter_complex", f"{video_filter};{audio_filter}",
        "-map", f"[{ultimo}]", "-map", "[a]", "-map_metadata", "2", "-map_chapters", "2",
        "-t", f"{total_s:.3f}",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
        "-movflags", "+faststart",
        str(out_mp4),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not out_mp4.exists():
        for d in (blend_dir, work_dir / "sin_comprimir"):  # son gigas: no se dejan atrás si el montaje falla
            shutil.rmtree(d, ignore_errors=True)
        raise RuntimeError(f"ffmpeg falló al montar {out_mp4.name}: {res.stderr.strip()[-600:]}")

    thumb = out_mp4.with_name("miniatura.png")
    # La miniatura es la portada (título y lugar en la serie), no el gancho que la precede.
    if thumb_page:
        portada = todos[-1]
    else:
        portada = next((png for st, png in zip(states, pngs) if episode.scenes[st.scene_index].kind in ("portada", "libro")), pngs[0])
    shutil.copyfile(portada, thumb)
    return RenderInfo(out_mp4, round(total_s, 2), chapters, voices, len(set(pngs)), thumb, letra_min)


def probe_duration(path: Path) -> float:
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def merge_videos(parts: list[tuple[str, Path]], out_mp4: Path, title: str, author: str = "") -> list[tuple[str, float]]:
    """Une los episodios en un solo vídeo del libro (sin recodificar) con un capítulo por episodio."""
    work = out_mp4.parent / "_unir"
    work.mkdir(parents=True, exist_ok=True)
    chapters: list[tuple[str, float]] = []
    cursor = 0.0
    lista = []
    for name, p in parts:
        chapters.append((name, round(cursor, 2)))
        cursor += probe_duration(p)
        lista.append(f"file '{p.resolve().as_posix()}'")
    (work / "lista.txt").write_text("\n".join(lista) + "\n", encoding="utf-8")

    def esc(v: str) -> str:
        return "".join("\\" + c if c in "=;#\\\n" else c for c in v)

    meta = [";FFMETADATA1", f"title={esc(title)}"] + ([f"artist={esc(author)}"] if author else [])
    for i, (name, start) in enumerate(chapters):
        end = chapters[i + 1][1] if i + 1 < len(chapters) else cursor
        meta += ["[CHAPTER]", "TIMEBASE=1/1000", f"START={int(start * 1000)}", f"END={int(end * 1000)}", f"title={esc(name)}"]
    (work / "capitulos.txt").write_text("\n".join(meta) + "\n", encoding="utf-8")
    res = subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(work / "lista.txt"),
            "-f", "ffmetadata", "-i", str(work / "capitulos.txt"),
            "-map", "0", "-map_metadata", "1", "-map_chapters", "1",
            "-c", "copy", "-movflags", "+faststart", str(out_mp4),
        ],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg falló al unir el libro: {res.stderr.strip()[-500:]}")
    shutil.rmtree(work, ignore_errors=True)
    return chapters
