"""Audiolibro de Mente Fría: un MP3 por lección, con la misma voz que los vídeos, y el índice que lee la web.

Cada audio dice, en este orden y sin reescribir nada:

  1. «Lección N: <título>.»            (fórmula fija + el título de la lección)
  2. el cuerpo de la lección, entero, párrafo a párrafo
  3. «El matiz.» + la autocorrección    (si la lección la tiene: la idea sin su límite exagera)

Salida:
  - `audio/<id de la lección>.mp3`      lo que reproduce la app (48 kbps mono, con título, autor y libro en las etiquetas)
  - `datos/audios.json`                 índice: por lección, duración, huella del texto y huella de la receta de voz
  - `tools/audio/output/<libro>/`       lista `.m3u`, `manifest.json` y, con `--merge`, el libro en un solo MP3

La huella del texto (`h`) se calcula igual aquí y en `lib/audio.js`: si la lección cambia después de grabarla, la app
deja de usar ese audio (ya no dice lo mismo que el texto) hasta que se vuelva a generar.

Una grabación que falla nunca se lleva por delante la anterior: el MP3 nuevo se monta aparte y solo ocupa su sitio cuando
está entero. Si falla, se conservan el archivo y su línea del índice, con `"desactualizado": true` si el texto o la receta
de voz ya son otros. Cuando los audios viven fuera (R2), lo recién grabado espera en `por_subir` y pasa a `lecciones` al
subirlo (`subir_r2`): hasta entonces la app no puede creer que el audio de allí ya dice el texto nuevo.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from tools.video import corpus as C
from tools.video import text as T
from tools.video.tts import get_tts_engine

REPO_ROOT = Path(__file__).resolve().parents[2]
AUDIO_DIR = Path(__file__).resolve().parent
SALIDA = REPO_ROOT / "audio"
INDICE = REPO_ROOT / "datos" / "audios.json"

VOZ = "fr-FR-RemyMultilingualNeural"  # la de los vídeos (tools/video/compartir.py, VOZ_EDGE)
ROTULO_MATIZ = "El matiz."  # el mismo rótulo que dicen los vídeos
RECETA = 2  # súbelo al cambiar qué se dice o cómo se monta: obliga a regenerar
PAUSA_PARRAFO_S, PAUSA_PARTE_S = 0.45, 0.9
VERSION = 1
TOLERANCIA_S = 1.0  # diferencia admitida entre el montaje y la suma de sus locuciones
EN_PARALELO = 4  # locuciones de una misma lección que se piden a la vez
MAX_CARACTERES = 2500  # por locución; un párrafo más largo se parte por frases enteras


# ───────────────────────── texto (puro) ─────────────────────────


def huella_texto(titulo: str | None, cuerpo: str | None, matiz: str | None) -> str:
    """FNV-1a de 32 bits sobre las unidades UTF-16 de los tres campos tal cual están en el corpus (salvo los espacios sueltos del borde).

    Es la misma cuenta que `AudioLeccion.huella` en `lib/audio.js`: la app la usa para saber si el audio grabado
    sigue correspondiendo al texto que muestra.
    """
    s = "\n".join((x or "").strip() for x in (titulo, cuerpo, matiz))
    h = 0x811C9DC5
    datos = s.encode("utf-16-le")
    for i in range(0, len(datos), 2):
        h ^= datos[i] | (datos[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def huella_receta(voz: str, ajustes: str = "", con_matiz: bool = True) -> str:
    """Lo que cambia el sonido sin cambiar el texto: voz, ritmo y tono, y la receta de montaje."""
    raw = json.dumps([RECETA, voz, ajustes, con_matiz], ensure_ascii=False)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:6]


def _titulo_dicho(orden: int, titulo: str) -> str:
    t = T.for_speech(titulo)
    return f"Lección {orden}: {t}" + ("" if t[-1:] in ".!?…" else ".")


def _trozos(parrafo: str, maximo: int = MAX_CARACTERES) -> list[str]:
    """Un párrafo en locuciones de tamaño razonable, cortando solo entre frases."""
    if len(parrafo) <= maximo:
        return [parrafo]
    trozos, actual = [], ""
    for frase in T.split_sentences(parrafo):
        if actual and len(actual) + len(frase) + 1 > maximo:
            trozos.append(actual)
            actual = frase
        else:
            actual = f"{actual} {frase}".strip()
    return trozos + ([actual] if actual else [])


def partes_de_leccion(orden: int, titulo: str, cuerpo: str, matiz: str = "", con_matiz: bool = True) -> list[list[str]]:
    """Lo que se dice, por partes (título · cuerpo · matiz) y, dentro de cada una, por locuciones.

    Solo texto del corpus pasado por `for_speech` (que no quita ni añade palabras con significado) más las dos
    fórmulas fijas: «Lección N:» y «El matiz.».
    """
    partes = [[_titulo_dicho(orden, titulo)]]
    cuerpo_dicho = [t for p in T.paragraphs(cuerpo) for t in _trozos(T.for_speech(p)) if t]
    if cuerpo_dicho:
        partes.append(cuerpo_dicho)
    m = [t for p in T.paragraphs(matiz) for t in _trozos(T.for_speech(p)) if t] if con_matiz else []
    if m:
        partes.append([ROTULO_MATIZ] + m)
    return partes


# ───────────────────────── audio ─────────────────────────


def _duracion(mp3: Path) -> float:
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(mp3)],
        capture_output=True, text=True, check=True,
    )
    return float(res.stdout.strip())


def montar_entero(partes: list[list[Path]], out_mp3: Path, etiquetas: dict[str, str], esperado: float) -> float:
    """Monta el MP3 aparte y solo lo pone en su sitio si dura lo que debe: lo que hubiera antes no se toca hasta entonces."""
    parcial = out_mp3.with_name(f".{out_mp3.stem}.parcial.mp3")
    try:
        dur = montar(partes, parcial, etiquetas)
        if abs(dur - esperado) > TOLERANCIA_S:
            raise RuntimeError(f"el montaje dura {dur:.1f} s y sus locuciones suman {esperado:.1f} s")
        os.replace(parcial, out_mp3)
        return dur
    finally:
        parcial.unlink(missing_ok=True)


def montar(partes: list[list[Path]], out_mp3: Path, etiquetas: dict[str, str] | None = None) -> float:
    """Une las locuciones con una pausa corta entre párrafos y una más larga entre partes. MP3 mono de 48 kbps."""
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    cmd, filtros, entradas = ["ffmpeg", "-v", "error", "-y"], [], []
    n = 0
    for i, parte in enumerate(partes):
        for j, p in enumerate(parte):
            cmd += ["-i", str(p)]
            ultima = i == len(partes) - 1 and j == len(parte) - 1
            pausa = 0.0 if ultima else (PAUSA_PARTE_S if j == len(parte) - 1 else PAUSA_PARRAFO_S)
            filtros.append(f"[{n}:a]aresample=24000,aformat=channel_layouts=mono,apad=pad_dur={pausa}[a{n}]")
            entradas.append(f"[a{n}]")
            n += 1
    filtros.append("".join(entradas) + f"concat=n={n}:v=0:a=1[out]")
    cmd += ["-filter_complex", ";".join(filtros), "-map", "[out]", "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k"]
    for k, v in (etiquetas or {}).items():
        cmd += ["-metadata", f"{k}={v}"]
    subprocess.run(cmd + [str(out_mp3)], check=True)
    return _duracion(out_mp3)


def duracion_esperada(partes: list[list[float]]) -> float:
    """Lo que debe durar el montaje: las locuciones más sus pausas. Si el MP3 final no dura eso, falta o sobra algo."""
    total, ultima = 0.0, (len(partes) - 1, len(partes[-1]) - 1) if partes else (0, 0)
    for i, parte in enumerate(partes):
        for j, d in enumerate(parte):
            total += d + (0.0 if (i, j) == ultima else (PAUSA_PARTE_S if j == len(parte) - 1 else PAUSA_PARRAFO_S))
    return total


def unir(mp3s: list[Path], out_mp3: Path) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
        f.writelines(f"file '{p.resolve()}'\n" for p in mp3s)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f.name, "-c", "copy", str(out_mp3)], check=True)
    Path(f.name).unlink(missing_ok=True)


# ───────────────────────── índice ─────────────────────────


def leer_indice(ruta: Path | None = None) -> dict[str, Any]:
    try:
        d = json.loads((INDICE if ruta is None else ruta).read_text(encoding="utf-8"))
        if isinstance(d, dict) and isinstance(d.get("lecciones"), dict):
            return d
    except (ValueError, OSError):
        pass
    return {"v": VERSION, "base": "audio/", "lecciones": {}}


def escribir_indice(indice: dict[str, Any], ruta: Path | None = None) -> None:
    ruta = INDICE if ruta is None else ruta
    indice["v"], indice["base"] = VERSION, indice.get("base") or "audio/"
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(indice, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")


def anotar(leccion_id: str | None, entrada: dict[str, Any] | None, ruta: Path | None = None, base: str | None = None, por_subir: bool = False) -> None:
    """Apunta (o borra, con None) una lección en el índice del disco sin tocar las demás; con `base`, cambia dónde
    viven los audios (y entonces `leccion_id` puede ser None). Con `por_subir`, la apunta como grabada aquí y aún no
    subida: su línea de `lecciones` se queda como estaba. Apuntarla en `lecciones` la quita de `por_subir`.

    Se relee el índice cada vez para que dos tandas a la vez, con libros distintos, no se pisen.
    """
    ruta = INDICE if ruta is None else ruta
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with open(ruta.with_suffix(".lock"), "w") as cerrojo:
        try:
            import fcntl  # no existe en Windows: allí, sin cerrojo (una sola tanda a la vez)

            fcntl.flock(cerrojo, fcntl.LOCK_EX)
        except ImportError:
            pass
        en_disco = leer_indice(ruta)
        if base:
            en_disco["base"] = base
        if leccion_id is None:
            pass
        elif por_subir:
            en_disco.setdefault("por_subir", {})[leccion_id] = entrada
        else:
            (en_disco.get("por_subir") or {}).pop(leccion_id, None)
            if entrada is None:
                en_disco["lecciones"].pop(leccion_id, None)
            else:
                en_disco["lecciones"][leccion_id] = entrada
        if not en_disco.get("por_subir"):
            en_disco.pop("por_subir", None)
        escribir_indice(en_disco, ruta)


def marcar_desactualizado(leccion_id: str) -> None:
    """Deja dicho en el índice que esa grabación ya no corresponde al texto o a la receta de hoy. No quita nada."""
    indice = leer_indice()
    entrada, espera = indice["lecciones"].get(leccion_id), (indice.get("por_subir") or {}).get(leccion_id)
    if isinstance(entrada, dict):
        anotar(leccion_id, {**entrada, "desactualizado": True})
        if espera:
            anotar(leccion_id, espera, por_subir=True)


def al_dia(entrada: Any, h: str, r: str, mp3: Path, fuera: bool = False) -> bool:
    """¿Sigue valiendo lo grabado? Mismo texto y misma receta, y el archivo está: aquí o, si el índice apunta a un
    almacenamiento externo (`fuera`), allí (ya se subió; la copia local no hace falta)."""
    if not (isinstance(entrada, dict) and entrada.get("h") == h and entrada.get("r") == r):
        return False
    return fuera or (mp3.is_file() and mp3.stat().st_size > 1000)


# ───────────────────────── orden ─────────────────────────


def generar_libro(book: C.Book, tts: Any, voz: str, indice: dict[str, Any], *, con_matiz: bool = True, merge: bool = False, salida: Path = SALIDA, solo: set[str] | None = None) -> dict[str, int]:
    out_dir = AUDIO_DIR / "output" / book.slug
    out_dir.mkdir(parents=True, exist_ok=True)
    r = huella_receta(voz, getattr(tts, "ajustes", lambda: "")(), con_matiz)
    cuenta = {"nuevos": 0, "sin_cambios": 0, "fallidos": 0}
    items, m3u = [], ["#EXTM3U"]
    fuera = str(indice.get("base") or "").startswith("https://")
    print(f"\n{book.titulo} ({book.autor}) — {len(book.lessons)} lecciones", flush=True)
    for n, lec in enumerate(book.lessons, start=1):
        mp3 = salida / f"{lec.id}.mp3"
        h = huella_texto(lec.titulo, lec.cuerpo, lec.autocorreccion)
        previa = indice["lecciones"].get(lec.id)
        if solo is not None and lec.id.lower() not in solo:
            # Regrabación de lecciones sueltas: las demás se dejan como están, con la voz con que se grabaron.
            if not isinstance(previa, dict):
                continue
            cuenta["sin_cambios"] += 1
            dur = float(previa.get("s") or 0)
        elif solo is None and (vale := next((e for e, f in ((previa, fuera), ((indice.get("por_subir") or {}).get(lec.id), False)) if al_dia(e, h, r, mp3, fuera=f)), None)):
            cuenta["sin_cambios"] += 1
            dur = float(vale.get("s") or 0)
            print(f"  ↷ {n:02d} {lec.titulo[:60]} — sin cambios", flush=True)
        else:
            try:
                with tempfile.TemporaryDirectory() as tmp:
                    partes = partes_de_leccion(n, lec.titulo, lec.cuerpo, lec.autocorreccion, con_matiz)
                    # El servicio entrega cada locución casi a tiempo real: las de una lección se piden a la vez.
                    with ThreadPoolExecutor(max_workers=EN_PARALELO) as pool:
                        pedidas = [
                            [pool.submit(tts.synthesize, texto, Path(tmp) / f"{i:02d}-{j:02d}.mp3", voz) for j, texto in enumerate(parte)]
                            for i, parte in enumerate(partes)
                        ]
                        hechas = [[f.result() for f in parte] for parte in pedidas]
                    rutas = [[res.audio_path for res in parte] for parte in hechas]
                    esperado = duracion_esperada([[res.duration_s for res in parte] for parte in hechas])
                    dur = montar_entero(rutas, mp3, {"title": f"{n:02d}. {lec.titulo}", "artist": book.autor, "album": f"{book.titulo} · Mente Fría", "track": str(n)}, esperado)
            except Exception as exc:  # noqa: BLE001 (una lección que falla no detiene el libro)
                cuenta["fallidos"] += 1
                queda = "no había una grabación anterior"
                if isinstance(previa, dict):
                    queda = "se conserva la grabación anterior"
                    if previa.get("h") != h or previa.get("r") != r:
                        cambio = "el texto ha cambiado: la app no la usa" if previa.get("h") != h else "es de otra voz o montaje"
                        queda += f", marcada como desactualizada ({cambio})"
                        if not previa.get("desactualizado"):
                            previa["desactualizado"] = True
                            marcar_desactualizado(lec.id)
                print(f"  ✗ {n:02d} {lec.titulo[:60]} — {exc}. {queda[0].upper()}{queda[1:]}.", flush=True)
                continue
            entrada = {"s": int(round(dur)), "h": h, "r": r, "b": mp3.stat().st_size}
            if fuera:
                indice.setdefault("por_subir", {})[lec.id] = entrada
            else:
                indice["lecciones"][lec.id] = entrada
            anotar(lec.id, entrada, por_subir=fuera)  # ya: si la tanda se corta, esta lección no se repite
            cuenta["nuevos"] += 1
            print(f"  ✓ {n:02d} {lec.titulo[:60]} — {dur:.0f} s ({mp3.stat().st_size // 1024} KB)", flush=True)
        items.append({"orden": n, "id": lec.id, "titulo": lec.titulo, "archivo": str(mp3.relative_to(REPO_ROOT)) if mp3.is_relative_to(REPO_ROOT) else str(mp3), "duracion_s": dur})
        m3u += [f"#EXTINF:{int(round(dur))},{n:02d}. {lec.titulo}", str(mp3)]
    (out_dir / "audiolibro.m3u").write_text("\n".join(m3u) + "\n", encoding="utf-8")
    (out_dir / "manifest.json").write_text(
        json.dumps({"libro_id": book.id, "titulo": book.titulo, "autor": book.autor, "voz": voz, "duracion_total_s": round(sum(i["duracion_s"] for i in items), 1), "items": items}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    if merge and items and not cuenta["fallidos"] and all((salida / f"{i['id']}.mp3").is_file() for i in items):
        unir([salida / f"{i['id']}.mp3" for i in items], out_dir / "audiolibro_completo.mp3")
        print(f"  ✓ libro completo: {out_dir / 'audiolibro_completo.mp3'}", flush=True)
    return cuenta


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m tools.audio.generar_audiolibro",
        description="Genera el audio de las lecciones de uno o varios libros y actualiza datos/audios.json.",
    )
    parser.add_argument("libros", nargs="+", help="Título (exacto o parcial) o id de cada libro.")
    parser.add_argument("--engine", choices=["edge", "azure", "auto", "gemini", "kokoro", "mudo"], default="edge")
    parser.add_argument("--voice", default=VOZ, help=f"Voz (por defecto la de los vídeos: {VOZ}).")
    parser.add_argument("--sin-matiz", action="store_true", help="No decir el matiz (la autocorrección) al final de cada lección.")
    parser.add_argument("--lecciones", help="Regraba solo estas lecciones (ids separados por comas), aunque ya tengan audio; las demás del libro no se tocan.")
    parser.add_argument("--merge", action="store_true", help="Además, el libro entero en un solo MP3 (en tools/audio/output/).")
    args = parser.parse_args(argv)

    tts = get_tts_engine(engine=args.engine, voice=args.voice)
    indice = leer_indice()
    solo = {x.strip().lower() for x in args.lecciones.split(",") if x.strip()} if args.lecciones else None
    total = {"nuevos": 0, "sin_cambios": 0, "fallidos": 0}
    for q in args.libros:
        try:
            book = C.load_book(q)
        except Exception as exc:  # noqa: BLE001 (un libro que no carga no detiene a los demás)
            print(f"\n✗ {q}: {exc}", flush=True)
            total["fallidos"] += 1
            continue
        cuenta = generar_libro(book, tts, args.voice, indice, con_matiz=not args.sin_matiz, merge=args.merge, solo=solo)
        for k, v in cuenta.items():
            total[k] += v
        indice = leer_indice()  # lo que hayan apuntado mientras tanto otras tandas
    seg = sum(int(e.get("s") or 0) for e in indice["lecciones"].values())
    mb = sum(int(e.get("b") or 0) for e in indice["lecciones"].values()) / 1_048_576
    print(f"\nListo: {total['nuevos']} nuevos, {total['sin_cambios']} sin cambios, {total['fallidos']} fallidos. "
          f"En el índice: {len(indice['lecciones'])} lecciones, {seg / 60:.0f} min, {mb:.1f} MB.", flush=True)
    viejas = sum(1 for e in indice["lecciones"].values() if e.get("desactualizado"))
    if viejas or indice.get("por_subir"):
        print(f"Desactualizadas: {viejas}. Grabadas y sin subir: {len(indice.get('por_subir') or {})} (tools/audio/subir_r2.py).", flush=True)
    return 1 if total["fallidos"] else 0


if __name__ == "__main__":
    sys.exit(main())
