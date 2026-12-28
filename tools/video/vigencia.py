"""¿Este vídeo es exactamente el que se generó, se escuchó y se revisó? Ata cada paso al contenido, no a tamaños ni nombres.

La cadena de una pieza, de la biblioteca a la subida (`estado_de_pieza` la recorre entera):

    lección de hoy ──huella del guion──▶ pieza.json ──SHA-256──▶ video.mp4, video.srt, miniatura.png
                                            │
    voz.json (la escucha) ──SHA-256 del vídeo, de los subtítulos y huella del guion──┘
    informe de hechos ──frase a frase──▶ el texto de hoy (`revision.py`)

Si se rompe un eslabón (cambia la lección, el guion, el vídeo o los subtítulos), la pieza queda retenida y se dice cuál.
"""

from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
from typing import Any

from .revision import sha256_archivo

ATADOS = ("video.mp4", "video.srt", "miniatura.png")  # lo que se sube de una pieza, además de sus textos
MARCA = "voz.json"
VERSION_ESCUCHA = 3  # sube cuando cambia el criterio de la escucha: las marcas anteriores dejan de valer (la última: una frase dudosa tiene que oírse de verdad)


def _json(ruta: Path) -> dict[str, Any]:
    try:
        d = json.loads(ruta.read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def escribir_json(ruta: Path, datos: Any) -> None:
    """Escribe entero o no escribe: un corte a mitad nunca deja medio archivo."""
    parcial = ruta.with_name(f".{ruta.name}.parcial")
    parcial.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    os.replace(parcial, ruta)


def huellas_de_archivos(carpeta: Path) -> dict[str, str]:
    """SHA-256 de cada archivo que se subiría de esa pieza."""
    return {n: sha256_archivo(carpeta / n) for n in ATADOS if (carpeta / n).is_file()}


def archivos_intactos(carpeta: Path, estado: dict[str, Any] | None = None) -> bool:
    """¿El vídeo, los subtítulos y la miniatura son los que dejó el montaje? Sin huellas guardadas no se puede saber: no."""
    guardadas = (_json(carpeta / "pieza.json") if estado is None else estado).get("archivos")
    return isinstance(guardadas, dict) and "video.mp4" in guardadas and guardadas == huellas_de_archivos(carpeta)


def huella_del_guion(script: Path) -> str:
    """La misma huella que `Episode.fingerprint()`, pero de un `script.json` en disco. Vacía si no se puede leer."""
    d = _json(script)
    return hashlib.sha256(json.dumps(d, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:16] if d else ""


def montaje_coherente(carpeta: Path) -> str:
    """"" si `script.json`, `pieza.json` y los archivos son del mismo montaje; si no, qué falla.

    El guion se escribe antes de renderizar: si el render falla, queda un guion nuevo junto a un vídeo viejo."""
    if not (carpeta / "video.mp4").is_file():
        return "no hay vídeo"
    estado = _json(carpeta / "pieza.json")
    guion = (estado.get("huella") or {}).get("guion")
    if not guion:
        return "el vídeo no dice de qué guion salió (pieza.json)"
    if guion != huella_del_guion(carpeta / "script.json"):
        return "el guion ha cambiado después de hacer el vídeo"
    if not archivos_intactos(carpeta, estado):
        return "el vídeo, los subtítulos o la miniatura no son los que se generaron"
    return ""


def sello_de_escucha(carpeta: Path) -> dict[str, Any]:
    """A qué contenido exacto corresponde una escucha: va dentro de `voz.json`."""
    srt = carpeta / "video.srt"
    return {
        "version": VERSION_ESCUCHA,
        "video_sha256": sha256_archivo(carpeta / "video.mp4"),
        "srt_sha256": sha256_archivo(srt) if srt.is_file() else "",
        "guion": huella_del_guion(carpeta / "script.json"),
    }


def escucha_al_dia(video: Path) -> dict[str, Any] | None:
    """La escucha guardada de un vídeo, si es de ese mismo vídeo, guion y subtítulos; None si no la hay o algo cambió."""
    marca = _json(video.with_name(MARCA))
    if marca.get("version") != VERSION_ESCUCHA or not marca.get("guion") or not video.is_file():
        return None
    return marca if all(marca.get(k) == v for k, v in sello_de_escucha(video.parent).items()) else None


def motivo_escucha(video: Path) -> str:
    """"" si la escucha vale y pasó; si no, por qué no."""
    marca = escucha_al_dia(video)
    if marca is None:
        return "su voz no se ha comprobado" if not video.with_name(MARCA).is_file() else "algo ha cambiado desde que se comprobó su voz"
    if not marca.get("ok"):
        falta = "; ".join(str(h)[:80] for h in marca.get("no_se_oye") or [])
        return f"la escucha falló (idioma {marca.get('idioma')}, parecido {marca.get('parecido')}{', no se oye: ' + falta if falta else ''})"
    return ""


def estado_de_pieza(carpeta: Path, pieza: Any, book: Any, revisa: Any) -> str:
    """"" si la pieza de esa carpeta se puede publicar tal como está; si no, el primer motivo por el que no.

    `pieza` es la que saldría **hoy** de la biblioteca (None si ya no se elige) y `revisa`, `cola_youtube.revisor()`."""
    from . import compartir as K

    if pieza is None:
        return "ya no está entre las piezas elegidas"
    motivo = montaje_coherente(carpeta)
    if motivo:
        return motivo
    if pieza.fingerprint() != (_json(carpeta / "pieza.json").get("huella") or {}).get("guion"):
        return "la lección ha cambiado después de hacer el vídeo: hay que volver a generarlo"
    if _json(carpeta / "publicacion.json") != K.textos_por_red(pieza):
        return "el título o la descripción no son los que saldrían hoy de la biblioteca"
    motivo = motivo_escucha(carpeta / "video.mp4")
    if motivo:
        return motivo
    v = revisa(pieza, book)
    return "" if v.ok else f"revisión de hechos: {v.estado}, {v.motivo}"
