"""Sube a YouTube las piezas ya renderizadas que aún no tienen enlace y lo apunta en `publicados.csv`.

    python -m tools.video.subir_youtube --simular                    # qué subiría, sin tocar nada
    python -m tools.video.subir_youtube --libro decisive --max 4     # sube hasta 4 piezas de ese libro

Credenciales (del dueño del canal; nunca en el repositorio): `YT_CLIENT_ID`, `YT_CLIENT_SECRET` y `YT_REFRESH_TOKEN`,
con permiso `youtube.upload` (y `youtube.force-ssl` para subtítulos y listas). En GitHub Actions van como secretos del repositorio.

Por defecto los vídeos quedan **privados**: se revisan en YouTube Studio y se publican allí, o se pide otra cosa con
`--privacidad`. El título y la descripción son los de `publicacion.json` de cada pieza (texto literal del corpus).
Con cada vídeo van sus capítulos (en la descripción, si es largo), su miniatura, sus subtítulos y la lista de su libro.
Cada subida se apunta al momento, así que un corte a mitad no repite las ya hechas. Después:
`python -m tools.video.cli publicados` lleva los enlaces al índice que lee la web.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

import requests

from . import publicados as P

RAIZ = Path(__file__).resolve().parent
OUTPUT = RAIZ / "output"
CSV = RAIZ / "publicados.csv"
TOKEN_URL = "https://oauth2.googleapis.com/token"
SUBIDA_URL = "https://www.googleapis.com/upload/youtube/v3/videos"
CATEGORIA_EDUCACION = "27"
CORTO_MAX_S = 180  # hasta aquí YouTube lo trata como Short (vertical); más largo, es un vídeo normal
TITULO_MAX = 100  # límite de YouTube
PRIVACIDADES = ("private", "unlisted", "public")
API = "https://www.googleapis.com/youtube/v3"
SUBIDA = "https://www.googleapis.com/upload/youtube/v3"
LISTAS = RAIZ / "listas_youtube.json"  # libro → id de su lista de reproducción (se crea la primera vez)
CAPITULO_MIN_S = 10  # YouTube exige capítulos de al menos 10 s, tres como mínimo y el primero en 0:00
CAPITULOS_MIN = 3


def _reloj(s: float) -> str:
    s = int(s)
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"


def capitulos(marcas: list[Any], duracion_s: float) -> str:
    """Las líneas «0:00 Sección» para la descripción, o "" si no dan para capítulos de YouTube.

    `marcas` son las secciones del guion con su segundo de inicio (`pieza.json`). Las seguidas con el mismo nombre
    se juntan; la que duraría menos de 10 s se queda con el tramo siguiente (la pregunta con su respuesta). No añade texto: solo los nombres de sección."""
    juntas: list[tuple[str, float]] = []
    for m in marcas or []:
        try:
            nombre, t = str(m[0]).strip(), float(m[1])
        except (TypeError, ValueError, IndexError):
            continue
        if not nombre or (juntas and juntas[-1][0] == nombre):
            continue
        juntas.append((nombre, t))
    if not juntas:
        return ""
    juntas = [j for i, j in enumerate(juntas) if i == 0 or j[0] != "Libro"]  # el crédito del libro queda dentro del capítulo anterior
    juntas[0] = (juntas[0][0], 0.0)
    salida: list[tuple[str, float]] = []
    absorbe = False  # el capítulo anterior era corto: se queda con el tramo de este (la pregunta con su respuesta)
    for i, (nombre, t) in enumerate(juntas):
        fin = juntas[i + 1][1] if i + 1 < len(juntas) else duracion_s
        if absorbe:
            absorbe = fin - salida[-1][1] < CAPITULO_MIN_S
            continue
        if fin - t < CAPITULO_MIN_S and i + 1 == len(juntas) and salida:
            continue  # el último, si es corto, queda dentro del anterior
        salida.append((nombre, t))
        absorbe = fin - t < CAPITULO_MIN_S
    if len(salida) < CAPITULOS_MIN:
        return ""
    return "\n".join(f"{_reloj(t)} {nombre}" for nombre, t in salida)


def metadatos(publicacion: dict[str, Any], duracion_s: float, privacidad: str, marcas: list[Any] | None = None) -> dict[str, Any]:
    """El cuerpo de la subida a partir de `publicacion.json`. Solo recoloca lo que ya está escrito."""
    yt = publicacion.get("youtube_shorts") or publicacion.get("youtube") or {}
    titulo = str(yt.get("titulo") or "").strip()
    descripcion = str(yt.get("descripcion") or "").strip()
    if duracion_s > CORTO_MAX_S:  # no es un Short: la marca sobra
        titulo = titulo.replace("#Shorts", "").strip()
    if not titulo:
        raise ValueError("la pieza no tiene título de publicación")
    etiquetas = [t.lstrip("#") for t in descripcion.split() if t.startswith("#") and len(t) > 1]
    caps = capitulos(marcas or [], duracion_s) if duracion_s > CORTO_MAX_S else ""  # los Shorts no tienen capítulos
    if caps:
        descripcion = f"{descripcion}\n\n{caps}"
    return {
        "snippet": {"title": titulo[:TITULO_MAX], "description": descripcion, "tags": etiquetas, "categoryId": CATEGORIA_EDUCACION, "defaultLanguage": "es", "defaultAudioLanguage": "es"},
        "status": {"privacyStatus": privacidad, "selfDeclaredMadeForKids": False},
    }


def pendientes(filas: list[dict[str, str]], hechas: dict[tuple[str, str], dict[str, Any]], libro: str | None = None, tipos: set[str] | None = None) -> list[dict[str, str]]:
    """Filas del registro con vídeo renderizado y sin enlace, en el orden del registro."""
    return [f for f in filas if not f.get("youtube") and (f["libro"], f["pieza"]) in hechas and (not libro or libro in f["libro"]) and (not tipos or f["tipo"] in tipos)]


def con_voz_comprobada(cola: list[dict[str, str]], video_de: Any) -> tuple[list[dict[str, str]], list[tuple[dict[str, str], str]]]:
    """Separa lo que pasó la escucha de lo que no (sin escuchar, vídeo cambiado después, o con algo sin oír)."""
    from tools.audio.verificar import voz_al_dia

    pasan, fuera = [], []
    for f in cola:
        marca = voz_al_dia(video_de(f))
        if marca is None:
            fuera.append((f, "su voz no se ha comprobado"))
        elif not marca.get("ok"):
            falta = "; ".join(str(h)[:80] for h in marca.get("no_se_oye") or [])
            fuera.append((f, f"la escucha falló (idioma {marca.get('idioma')}, parecido {marca.get('parecido')}{', no se oye: ' + falta if falta else ''})"))
        else:
            pasan.append(f)
    return pasan, fuera


def con_hechos_vigentes(cola: list[dict[str, str]], guion_de: Any, revisado: Any = None) -> tuple[list[dict[str, str]], list[tuple[dict[str, str], str]]]:
    """Separa las piezas cuyo guion renderizado es, frase a frase, el que pasó la revisión de hechos."""
    from . import revision_hechos as H
    from .corpus import load_book

    def del_libro(guion: dict[str, Any]) -> Any:
        b = load_book(guion["book_id"])
        return H.revisado(b.titulo, [l.id for l in b.lessons], preguntas={q.id: l.id for l in b.lessons for q in l.preguntas})

    vistos: dict[str, Any] = {}
    pasan, fuera = [], []
    for f in cola:
        try:
            guion = json.loads(guion_de(f).read_text(encoding="utf-8"))
            if f["libro"] not in vistos:
                vistos[f["libro"]] = (revisado or del_libro)(guion)
            estado, _ = H.estado(guion, vistos[f["libro"]])
        except (OSError, ValueError, KeyError):
            fuera.append((f, "no se puede leer su guion"))
            continue
        if estado == H.VIGENTE:
            pasan.append(f)
        else:
            fuera.append((f, H.MOTIVOS[estado]))
    return pasan, fuera


def token_de_acceso() -> str:
    faltan = [v for v in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN") if not os.getenv(v)]
    if faltan:
        raise SystemExit(f"Faltan credenciales: {', '.join(faltan)} (ver tools/video/LOTE.md, «Subir a YouTube»).")
    r = requests.post(TOKEN_URL, data={"client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"], "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"}, timeout=60)
    if not r.ok:
        raise SystemExit(f"YouTube no aceptó las credenciales ({r.status_code}): {r.text[:200]}")
    return str(r.json()["access_token"])


def subir(video: Path, cuerpo: dict[str, Any], token: str) -> str:
    """Subida reanudable en dos pasos. Devuelve el id del vídeo."""
    cab = {"Authorization": f"Bearer {token}"}
    r = requests.post(SUBIDA_URL, params={"uploadType": "resumable", "part": "snippet,status"}, headers={**cab, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(video.stat().st_size)}, data=json.dumps(cuerpo).encode("utf-8"), timeout=60)
    if not r.ok or "Location" not in r.headers:
        raise RuntimeError(f"{r.status_code}: {r.text[:300]}")
    with video.open("rb") as fh:
        r = requests.put(r.headers["Location"], headers={**cab, "Content-Type": "video/mp4"}, data=fh, timeout=1800)
    if not r.ok:
        raise RuntimeError(f"{r.status_code}: {r.text[:300]}")
    vid = str(r.json().get("id") or "")
    if not P.ID_YT.fullmatch(vid):
        raise RuntimeError(f"respuesta sin id de vídeo: {r.text[:200]}")
    return vid


def _aviso(que: str, r: requests.Response) -> str:
    return f"{que}: {r.status_code} {r.text[:160].strip()}"


def poner_miniatura(vid: str, imagen: Path, token: str) -> str | None:
    """La miniatura propia de la pieza. Devuelve un aviso si YouTube no la acepta (canal sin verificar, por ejemplo)."""
    if not imagen.is_file():
        return None
    r = requests.post(f"{SUBIDA}/thumbnails/set", params={"videoId": vid, "uploadType": "media"}, headers={"Authorization": f"Bearer {token}", "Content-Type": "image/png"}, data=imagen.read_bytes(), timeout=120)
    return None if r.ok else _aviso("miniatura", r)


def poner_subtitulos(vid: str, srt: Path, token: str) -> str | None:
    """Los subtítulos de la pieza (su texto exacto), en español. Necesita el permiso `youtube.force-ssl`."""
    if not srt.is_file():
        return None
    marca = "mentefria-subtitulos"
    meta = json.dumps({"snippet": {"videoId": vid, "language": "es", "name": ""}})
    cuerpo = (f"--{marca}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n--{marca}\r\nContent-Type: application/octet-stream\r\n\r\n").encode("utf-8") + srt.read_bytes() + f"\r\n--{marca}--\r\n".encode("utf-8")
    r = requests.post(f"{SUBIDA}/captions", params={"uploadType": "multipart", "part": "snippet"}, headers={"Authorization": f"Bearer {token}", "Content-Type": f"multipart/related; boundary={marca}"}, data=cuerpo, timeout=120)
    return None if r.ok else _aviso("subtítulos", r)


def a_la_lista(vid: str, libro: str, titulo_lista: str, privacidad: str, token: str, ruta: Path = LISTAS) -> str | None:
    """Mete el vídeo en la lista de reproducción de su libro (la crea la primera vez). Necesita `youtube.force-ssl`."""
    cab = {"Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=UTF-8"}
    listas = json.loads(ruta.read_text(encoding="utf-8")) if ruta.is_file() else {}
    if libro not in listas:
        r = requests.post(f"{API}/playlists", params={"part": "snippet,status"}, headers=cab, data=json.dumps({"snippet": {"title": titulo_lista[:150], "defaultLanguage": "es"}, "status": {"privacyStatus": privacidad}}).encode("utf-8"), timeout=60)
        if not r.ok:
            return _aviso("lista", r)
        listas[libro] = r.json()["id"]
        ruta.write_text(json.dumps(listas, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    r = requests.post(f"{API}/playlistItems", params={"part": "snippet"}, headers=cab, data=json.dumps({"snippet": {"playlistId": listas[libro], "resourceId": {"kind": "youtube#video", "videoId": vid}}}).encode("utf-8"), timeout=60)
    return None if r.ok else _aviso("lista", r)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.video.subir_youtube", description=__doc__.split("\n")[0])
    ap.add_argument("--libro", help="Solo las piezas de este libro (parte de su carpeta, p. ej. «decisive»).")
    ap.add_argument("--tipos", help="Solo estos tipos de pieza, separados por comas (p. ej. presentacion,fondo).")
    ap.add_argument("--max", type=int, default=6, help="Cuántas subir como mucho en esta ejecución (por defecto 6).")
    ap.add_argument("--privacidad", choices=PRIVACIDADES, default="private", help="Cómo quedan en YouTube (por defecto, privados).")
    ap.add_argument("--aspecto", default="9:16")
    ap.add_argument("--token-del-proxy", action="store_true", help="En una sesión en la nube: el permiso lo pone el proxy de red (credencial guardada para www.googleapis.com), no hay claves aquí.")
    ap.add_argument("--exigir-voz", action="store_true", help="Solo sube los vídeos que han pasado la escucha (python -m tools.audio.verificar --piezas … --marcar): entera y en español.")
    ap.add_argument("--simular", action="store_true", help="Lista lo que subiría, con su título, y no sube nada.")
    args = ap.parse_args(argv)
    carpeta = args.aspecto.replace(":", "x")
    hechas = P.piezas_para_publicar(OUTPUT, carpeta)  # las piezas largas, en horizontal si existen así
    filas, _ = P.sincronizar(P.leer_csv(CSV), hechas)
    cola = pendientes(filas, hechas, args.libro, set(args.tipos.split(",")) if args.tipos else None)
    def base_de(f: dict[str, str]) -> Path:
        return OUTPUT / f["libro"] / "compartir" / hechas[(f["libro"], f["pieza"])].get("carpeta", carpeta) / f["pieza"]

    # Siempre, también al simular: lo que se sube tiene que ser el texto que pasó la revisión de hechos.
    cola, sin_hechos = con_hechos_vigentes(cola, lambda f: base_de(f) / "script.json")
    for f, motivo in sin_hechos:
        print(f"  ✗ {f['libro']}/{f['pieza']}: no se sube, {motivo}", flush=True)
    if args.exigir_voz:
        cola, sin_voz = con_voz_comprobada(cola, lambda f: base_de(f) / "video.mp4")
        for f, motivo in sin_voz:
            print(f"  ✗ {f['libro']}/{f['pieza']}: no se sube, {motivo}", flush=True)
        # Lo que se escuchó y falló se aparta de la cola (retenidas.csv): si no, cada ejecución lo volvería a generar,
        # volvería a fallar y ocuparía el sitio de las piezas que vienen detrás. Vuelve a la cola al quitar su línea.
        from . import cola_youtube as Q

        retenidas = Q.leer_retenidas()
        antes = dict(retenidas)
        for f, motivo in sin_voz:
            if motivo.startswith("la escucha falló"):
                retenidas.setdefault((f["libro"], f["pieza"]), motivo)
        for f in cola:
            retenidas.pop((f["libro"], f["pieza"]), None)  # ahora pasa: deja de estar retenida
        if retenidas != antes and not args.simular:
            Q.escribir_retenidas(retenidas)
        sin_voz = [(f, m) for f, m in sin_voz if (f["libro"], f["pieza"]) not in antes]  # las ya retenidas no vuelven a poner la ejecución en rojo
    cola = cola[: max(0, args.max)]
    sin_pasar = 1 if args.exigir_voz and sin_voz else 0  # se sube lo que pasó, pero la ejecución queda en rojo para que se mire
    if not cola:
        print("Nada que subir: no hay piezas renderizadas sin enlace con ese filtro.")
        return sin_pasar
    token = "" if args.simular else "proxy-injected" if args.token_del_proxy else token_de_acceso()
    fallos = 0
    for f in cola:
        base = base_de(f)
        try:
            try:
                estado = json.loads((base / "pieza.json").read_text(encoding="utf-8"))
            except (ValueError, OSError):
                estado = {}
            cuerpo = metadatos(json.loads((base / "publicacion.json").read_text(encoding="utf-8")), hechas[(f["libro"], f["pieza"])]["duracion_s"], args.privacidad, estado.get("capitulos"))
            if args.simular:
                print(f"  · {f['libro']}/{f['pieza']} → «{cuerpo['snippet']['title']}» ({args.privacidad})")
                continue
            f["youtube"] = subir(base / "video.mp4", cuerpo, token)
            P.escribir_csv(CSV, filas)  # cada subida se apunta al momento
            print(f"  ✓ {f['libro']}/{f['pieza']} → https://youtu.be/{f['youtube']}", flush=True)
            # Lo que acompaña al vídeo. Si YouTube rechaza algo (permiso, canal sin verificar), el vídeo ya está subido: se avisa y se sigue.
            try:
                guion = json.loads((base / "script.json").read_text(encoding="utf-8"))
            except (ValueError, OSError):
                guion = {}
            lista = " — ".join(x for x in (str(guion.get("book_title") or "").strip(), str(guion.get("book_author") or "").strip()) if x)
            extras = [poner_miniatura(f["youtube"], base / "miniatura.png", token), poner_subtitulos(f["youtube"], base / "video.srt", token)]
            if lista:
                extras.append(a_la_lista(f["youtube"], f["libro"], lista, args.privacidad, token))
            for aviso in filter(None, extras):
                print(f"      ! {aviso}", flush=True)
        except Exception as exc:  # noqa: BLE001 (una pieza que falla no detiene la tanda)
            fallos += 1
            print(f"  ✗ {f['libro']}/{f['pieza']}: {str(exc)[:300]}", flush=True)
            if "Quota exceeded" in str(exc) or "quotaExceeded" in str(exc) or "uploadLimitExceeded" in str(exc):
                print("  Se acabó el cupo de subidas de hoy: el resto queda para mañana.", flush=True)
                break  # seguir solo gasta intentos
    if not args.simular:
        print("Ahora: python -m tools.video.cli publicados")
    return 1 if fallos or sin_pasar else 0


if __name__ == "__main__":
    sys.exit(main())
