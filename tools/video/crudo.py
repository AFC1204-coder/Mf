"""Fotogramas con su duración, de Python a ffmpeg por una tubería y sin comprimir.

Antes cada fotograma de una transición se guardaba como PNG y ffmpeg lo volvía a abrir: comprimirlos era un tercio del
tiempo de un vídeo. Aquí viajan en crudo (RGB) dentro del Matroska más simple que ffmpeg sabe leer: una pista de vídeo sin
comprimir y un instante por imagen. Una imagen fija de diez segundos se manda una sola vez, y nada pasa por el disco.
"""

from __future__ import annotations

import contextlib
import queue
import struct
import subprocess
import tempfile
import threading
from pathlib import Path
from typing import Any, BinaryIO, Iterable, Iterator

from PIL import Image

UNIDADES_POR_S = 10_000  # los instantes van en décimas de milisegundo


def _tam(n: int) -> bytes:
    """Un tamaño EBML de ocho bytes."""
    return struct.pack(">Q", (1 << 56) | n)


def _el(ident: str, datos: bytes) -> bytes:
    return bytes.fromhex(ident) + _tam(len(datos)) + datos


def _num(ident: str, valor: int) -> bytes:
    return _el(ident, valor.to_bytes(max(1, (valor.bit_length() + 7) // 8), "big"))


def cabecera(ancho: int, alto: int) -> bytes:
    ebml = _num("4286", 1) + _num("42F7", 1) + _num("42F2", 4) + _num("42F3", 8) + _el("4282", b"matroska") + _num("4287", 4) + _num("4285", 2)
    info = _num("2AD7B1", 1_000_000_000 // UNIDADES_POR_S) + _el("4D80", b"mente-fria") + _el("5741", b"mente-fria")
    video = _num("B0", ancho) + _num("BA", alto) + _el("2EB524", b"RGB\x18")
    pista = _num("D7", 1) + _num("73C5", 1) + _num("83", 1) + _num("9C", 0) + _el("86", b"V_UNCOMPRESSED") + _el("E0", video)
    segmento = bytes.fromhex("18538067") + b"\x01" + b"\xff" * 7  # tamaño desconocido: se escribe sobre la marcha
    return _el("1A45DFA3", ebml) + segmento + _el("1549A966", info) + _el("1654AE6B", _el("AE", pista))


def escribir(salida: BinaryIO, cuadros: Iterable[tuple[Image.Image, float]], size: tuple[int, int]) -> int:
    """Manda cada (imagen, segundos) y repite la última al final, para que dure lo que tiene que durar. Devuelve cuántas."""
    salida.write(cabecera(*size))
    t, n = 0.0, 0
    crudo = b""

    def poner(instante: float) -> None:
        marca = _num("E7", int(round(instante * UNIDADES_POR_S)))
        bloque = b"\x81\x00\x00\x80"  # pista 1 · instante relativo 0 · fotograma completo
        ident = bytes.fromhex("A3") + _tam(len(bloque) + len(crudo)) + bloque
        salida.write(bytes.fromhex("1F43B675") + _tam(len(marca) + len(ident) + len(crudo)) + marca + ident)
        salida.write(crudo)

    for im, dur in cuadros:
        if im.size != size:
            raise ValueError(f"fotograma de {im.size}, se esperaba {size}")
        crudo = im.tobytes()
        poner(t)
        t += dur
        n += 1
    if n:
        poner(t)
    return n


def por_adelantado(cuadros: Iterable[Any], cuantos: int = 12) -> Iterator[Any]:
    """Los mismos elementos, preparados en otro hilo mientras ffmpeg trabaja con los anteriores."""
    cola: queue.Queue = queue.Queue(maxsize=cuantos)
    fin, parar = object(), threading.Event()
    error: list[BaseException] = []

    def poner(x: Any) -> bool:
        while not parar.is_set():
            try:
                cola.put(x, timeout=0.2)
                return True
            except queue.Full:
                continue
        return False

    def preparar() -> None:
        try:
            for x in cuadros:
                if not poner(x):
                    return
        except BaseException as exc:  # noqa: BLE001 (se relanza en el hilo que consume)
            error.append(exc)
        poner(fin)

    hilo = threading.Thread(target=preparar, daemon=True)
    hilo.start()
    try:
        while (x := cola.get()) is not fin:
            yield x
        if error:
            raise error[0]
    finally:
        parar.set()
        hilo.join(timeout=5)


def montar(cmd: list[str], cuadros: Iterable[tuple[Image.Image, float]], size: tuple[int, int], salida: Path) -> None:
    """Ejecuta ffmpeg (que lee los fotogramas de su entrada estándar) y deja `salida` solo si ha terminado bien."""
    with tempfile.TemporaryFile() as err:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=err)
        assert proc.stdin is not None
        try:
            try:
                escribir(proc.stdin, por_adelantado(cuadros), size)
                proc.stdin.close()
            except BrokenPipeError:
                pass  # ffmpeg se ha cerrado antes: su error se lee abajo
            codigo = proc.wait()
        finally:
            if proc.poll() is None:  # un fallo nuestro o Ctrl-C: no se deja un ffmpeg suelto
                proc.kill()
                proc.wait()
            with contextlib.suppress(OSError):  # lo que quedara por mandar ya no le importa a nadie
                proc.stdin.close()
        if codigo != 0:
            err.seek(0)
            raise RuntimeError(f"ffmpeg falló al montar {salida.name}: {err.read().decode('utf-8', 'replace').strip()[-600:]}")
