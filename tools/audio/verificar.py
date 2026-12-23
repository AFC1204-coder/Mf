"""Comprueba los audios grabados contra el texto: los transcribe y mide cuántas palabras del texto se oyen, en orden.

Es la comprobación de extremo a extremo (opcional: necesita `pip install faster-whisper`, que descarga un modelo de
unos 500 MB la primera vez). Encontró lo que ninguna otra veía: locuciones que el servicio de voz devolvía cortadas.

    python -m tools.audio.verificar "Decisive" "Range"
    python -m tools.audio.verificar --piezas tools/video/output/decisive      # los vídeos de un libro

Sale con error si alguna lección no se reconoce en español o si falta un tramo de seis palabras o más, o si el parecido baja de 0,90. Un valor entre
0,93 y 1 es normal: el reconocedor escribe a su manera nombres propios, cifras y palabras en inglés.
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

from tools.audio import generar_audiolibro as G
from tools.video import corpus as C
from tools.video import vigencia as V

UMBRAL = 0.90
UMBRAL_BAJO, UMBRAL_LETRAS = 0.80, 0.93  # entre 0,80 y el umbral y sin tramos sin oír: se mira letra a letra
MUESTREO = 16000


def palabras(texto: str) -> list[str]:
    t = unicodedata.normalize("NFKD", texto.lower())
    return re.findall(r"[a-z0-9ñ]+", "".join(c for c in t if not unicodedata.combining(c)))


def parecido(esperado: list[str], oido: list[str]) -> float:
    return difflib.SequenceMatcher(None, esperado, oido, autojunk=False).ratio()


def parecido_letras(esperado: list[str], oido: list[str]) -> float:
    """Lo mismo letra a letra y sin espacios: el latín o los nombres propios el reconocedor los escribe a su manera
    («fecistinos adt» por «fecisti nos ad te») y palabra a palabra parecen fallos sin serlo."""
    return difflib.SequenceMatcher(None, "".join(esperado), "".join(oido), autojunk=False).ratio()


def donde_falta(esperado: list[str], oido: list[str], minimo: int = 6) -> list[tuple[int, int]]:
    """Dónde están (primera palabra, última + 1) los tramos del texto, de `minimo` palabras o más, que no aparecen en lo oído."""
    sm = difflib.SequenceMatcher(None, esperado, oido, autojunk=False)
    return [(a, b) for op, a, b, c, d in sm.get_opcodes() if op in ("delete", "replace") and (b - a) - (d - c) >= minimo]


def faltan(esperado: list[str], oido: list[str], minimo: int = 6) -> list[str]:
    """Esos mismos tramos, con sus palabras."""
    return [" ".join(esperado[a:b]) for a, b in donde_falta(esperado, oido, minimo)]


OIDO_MIN = 0.7  # qué parte de las palabras de una frase dudosa tiene que oírse para darla por dicha


def oidas(esperado: list[str], oido: list[str], a: int, b: int) -> float:
    """Qué parte de las palabras `a`…`b` del texto se oye, en su orden. Contar solo cuántas faltan no basta: donde no hay
    voz, el reconocedor inventa a veces unas palabras, y el hueco parece más corto de lo que es."""
    bloques = difflib.SequenceMatcher(None, esperado, oido, autojunk=False).get_matching_blocks()
    return sum(max(0, min(b, i + n) - max(a, i)) for i, _, n in bloques) / max(1, b - a)


TRAMO_S, SOLAPE_S = 30, 3  # la segunda escucha va por tramos de 30 s que se pisan 3 s
INGLES = re.compile(r"\b(the|of|and|is|to|that|in|with|for|not|you|it|are|was|this|have|how|by)\b")
VOZ_MIN = 0.5  # parte del tramo que debe tener sonido para decir que ahí se habla


def leer_srt(texto: str) -> list[tuple[float, float, list[str]]]:
    """Bloques de subtítulos: (inicio, fin, palabras)."""

    def seg(t: str) -> float:
        h, m, s = t.replace(",", ".").split(":")
        return int(h) * 3600 + int(m) * 60 + float(s)

    return [(seg(a), seg(b), palabras(c)) for a, b, c in re.findall(r"(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.*?)(?:\n\n|\Z)", texto, re.S)]


def tramo_de(hueco: str, srt: list[tuple[float, float, list[str]]]) -> tuple[float, float] | None:
    """Dónde cae en el vídeo un tramo de texto: los subtítulos cuyas palabras están, casi todas y seguidas, en él."""
    dentro = [(a, b) for a, b, p in srt if p and (" ".join(p) in hueco or sum(1 for i in range(len(p) - 2) if " ".join(p[i : i + 3]) in hueco) >= max(1, (len(p) - 2) * 0.6))]
    return (min(a for a, _ in dentro), max(b for _, b in dentro)) if dentro else None


def reloj_de(esperado: list[str], srt: list[tuple[float, float, list[str]]] | None) -> list[tuple[float, float]] | None:
    """Para cada palabra del texto, cuándo se dice (el inicio y el fin de su subtítulo). None si los subtítulos no son ese texto."""
    if not srt or [w for _, _, p in srt for w in p] != esperado:
        return None
    return [(a, b) for a, b, p in srt for _ in p]


def que_repetir(huecos: list[tuple[int, int]], esperado: list[str], reloj: list[tuple[float, float]] | None, dura_s: float) -> list[tuple[list[int], int, int]]:
    """Qué tramos de 30 s hay que volver a escuchar y qué parte del texto (de tal palabra a tal otra) toca en cada grupo seguido.

    Si se sabe cuándo se dice cada palabra bastan los tramos de los huecos, que son los mismos que se escucharían
    repasándolo todo. Si no, se repasa el audio entero contra el texto entero."""
    n = max(1, -(-int(dura_s * MUESTREO) // (TRAMO_S * MUESTREO)))
    if reloj is None:
        return [(list(range(n)), 0, len(esperado))]
    tramos = sorted({k for a, b in huecos for k in range(int(reloj[a][0] // TRAMO_S), min(n - 1, int(reloj[b - 1][1] // TRAMO_S)) + 1)})
    grupos: list[list[int]] = []
    for k in tramos:
        if grupos and grupos[-1][-1] == k - 1:
            grupos[-1].append(k)
        else:
            grupos.append([k])
    out = []
    for g in grupos:
        dentro = [i for i, (a, b) in enumerate(reloj) if b > g[0] * TRAMO_S and a < (g[-1] + 1) * TRAMO_S + SOLAPE_S]
        out.append((g, dentro[0], dentro[-1] + 1))
    return out


def con_voz(audio, tramo: tuple[float, float] | None) -> bool:
    """¿Suena algo durante al menos la mitad de ese tramo? (ventanas de 50 ms por encima de un umbral bajo)"""
    if tramo is None:
        return False
    import numpy as np

    trozo = audio[int(tramo[0] * MUESTREO) : int(tramo[1] * MUESTREO)]
    v = MUESTREO // 20
    if len(trozo) < v * 4:
        return False
    energia = np.sqrt((trozo[: len(trozo) // v * v].reshape(-1, v) ** 2).mean(axis=1))
    return float((energia > 0.01).mean()) >= VOZ_MIN


def voz_al_dia(video: Path) -> dict | None:
    """La escucha guardada de un vídeo, si es de ese mismo contenido (vídeo, guion y subtítulos, por su SHA-256); None si no."""
    return V.escucha_al_dia(video)


class Oyente:
    """El reconocedor de voz, cargado una sola vez, y la comprobación de un audio contra su texto."""

    def __init__(self, modelo: str = "small") -> None:
        from faster_whisper import WhisperModel

        self.nombre = modelo
        self.modelo = WhisperModel(modelo, device="cpu", compute_type="int8")

    def escuchar(self, medio: Path, esperado: list[str], srt: list[tuple[float, float, list[str]]] | None = None) -> dict:
        """Transcribe `medio` y dice si se oye todo lo esperado, en orden y en español."""
        import numpy as np

        modelo = self.modelo
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(medio), "-vn", "-f", "f32le", "-ac", "1", "-ar", str(MUESTREO), "-"], capture_output=True, check=True).stdout
        audio = np.frombuffer(pcm, dtype=np.float32)
        segmentos, info = modelo.transcribe(audio, language=None, beam_size=1)
        oido = palabras(" ".join(s.text for s in segmentos))
        if info.language != "es":
            # La voz tiene acento y a veces el reconocedor adivina otro idioma por el arranque: se escucha otra vez en español.
            # Si de verdad no fuera español, saldría un texto que no se parece al esperado y fallaría igual.
            segmentos, forzado = modelo.transcribe(audio, language="es", beam_size=5)
            otra = palabras(" ".join(s.text for s in segmentos))
            if parecido(esperado, otra) >= UMBRAL:
                oido, info = otra, forzado
        r, sitios = parecido(esperado, oido), donde_falta(esperado, oido)
        huecos = [" ".join(esperado[a:b]) for a, b in sitios]
        avisos: list[str] = []
        if huecos and info.language == "es":
            # Segunda escucha, por tramos: de un tirón el reconocedor se salta a veces una frase entera (sobre todo
            # tras un silencio o con inglés mezclado) que sí está dicha.
            reloj = reloj_de(esperado, srt)
            aun: list[tuple[int, int]] = []  # los que tampoco se oyen ahora
            for tramos, desde, hasta in que_repetir(sitios, esperado, reloj, len(audio) / MUESTREO):
                oido2: list[str] = []
                for k in tramos:
                    ini = k * MUESTREO * TRAMO_S
                    tramo, _ = modelo.transcribe(audio[ini : ini + MUESTREO * (TRAMO_S + SOLAPE_S)], language="es", beam_size=5)
                    oido2 += palabras(" ".join(s.text for s in tramo))
                aun += [(a, b) for a, b in sitios if desde <= a < hasta and oidas(esperado[desde:hasta], oido2, a - desde, b - desde) < OIDO_MIN]
            sitios = aun
            huecos = [" ".join(esperado[a:b]) for a, b in sitios]
            cuando = {h: (reloj[a][0], reloj[b - 1][1]) if reloj else tramo_de(h, srt or []) for h, (a, b) in zip(huecos, sitios)}
            # Tercera: lo que sigue sin reconocerse y lleva inglés (un título, un nombre) no es un corte si en su
            # tramo del vídeo hay voz. Queda como aviso, para oírlo; con texto solo en español sigue siendo fallo.
            if srt is not None and huecos:
                # …y cada tramo que sigue sin oírse, escuchado él solo (un título en inglés justo antes despista al reconocedor).
                def se_oye(h: str) -> bool:
                    t = cuando[h]
                    if t is None:
                        return False
                    solo, _ = modelo.transcribe(audio[int(max(0.0, t[0] - 0.3) * MUESTREO) : int((t[1] + 0.3) * MUESTREO)], language="es", beam_size=5)
                    dicho, oido3 = palabras(h), palabras(" ".join(x.text for x in solo))
                    return oidas(dicho, oido3, 0, len(dicho)) >= OIDO_MIN or parecido_letras(dicho, oido3) >= UMBRAL_LETRAS

                huecos = [h for h in huecos if not se_oye(h)]
            if srt is not None:
                dudosos = [h for h in huecos if INGLES.search(h) and con_voz(audio, cuando[h])]
                avisos, huecos = dudosos, [h for h in huecos if h not in dudosos]
            if not huecos:
                r = max(r, UMBRAL)
        if info.language == "es" and not huecos and UMBRAL_BAJO <= r < UMBRAL:
            letras = parecido_letras(esperado, oido)
            if letras >= UMBRAL_LETRAS:
                avisos.append(f"palabras que el reconocedor escribe de otra manera (latín, nombres): por letras coincide {letras:.3f}")
                r = UMBRAL
        mal = info.language != "es" or r < UMBRAL or bool(huecos)
        return {"ok": not mal, "idioma": info.language, "parecido": round(r, 3), "no_se_oye": huecos, "avisos": avisos, "modelo": self.nombre, "umbral": UMBRAL, "palabras": [len(esperado), len(oido)]}

    def pieza(self, carpeta: Path) -> dict:
        """Escucha el vídeo de una pieza y deja su `voz.json`, atado al contenido exacto. {"ok": False, "motivo"} si el
        vídeo no sale de ese guion: entonces no se escucha, porque la marca diría que vale lo que no es."""
        motivo = V.montaje_coherente(carpeta)
        if motivo:
            return {"ok": False, "motivo": motivo}
        sello = V.sello_de_escucha(carpeta)  # antes de escuchar: si algo cambia mientras tanto, la marca nace caducada
        marca = {**self.escuchar(carpeta / "video.mp4", *esperado_de(carpeta)), **sello}
        V.escribir_json(carpeta / V.MARCA, marca)
        return marca


def esperado_de(carpeta: Path) -> tuple[list[str], list | None]:
    """Lo que debe oírse en una pieza (las palabras de su guion) y sus subtítulos."""
    escenas = json.loads((carpeta / "script.json").read_text(encoding="utf-8")).get("scenes") or []
    subt = carpeta / "video.srt"
    return palabras(" ".join(str(e.get("narration") or "") for e in escenas)), leer_srt(subt.read_text(encoding="utf-8")) if subt.is_file() else None


def informar(nombre: str, res: dict) -> None:
    if res.get("motivo"):
        print(f"✗ {nombre}  no se comprueba: {res['motivo']}. Vuelve a generar la pieza.", flush=True)
        return
    print(f"{'✓' if res['ok'] else '✗'} {nombre}  {res['idioma']}  {res['parecido']:.3f}  {res['palabras'][0]}→{res['palabras'][1]} palabras", flush=True)
    for h in res["no_se_oye"]:
        print(f"      no se oye: «{h[:160]}»", flush=True)
    for h in res["avisos"]:
        print(f"      aviso, {h}" if h.startswith("palabras que") else f"      aviso, hay voz pero no se reconoce (lleva inglés): «{h[:120]}»", flush=True)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m tools.audio.verificar", description=__doc__.split("\n")[0])
    ap.add_argument("libros", nargs="*")
    ap.add_argument("--piezas", help="En lugar de audiolibros: una carpeta con vídeos de tools/video (busca cada script.json con su video.mp4) y comprueba que la voz dice todo el guion.")
    ap.add_argument("--marcar", action="store_true", help="Con --piezas: deja junto a cada vídeo un voz.json con el resultado (lo lee subir_youtube).")
    ap.add_argument("--pendientes", action="store_true", help="Con --piezas: solo los vídeos sin un voz.json al día.")
    ap.add_argument("--lecciones", help="De esos libros, solo estas lecciones (ids separados por comas).")
    ap.add_argument("--modelo", default="small", help="Modelo de Whisper o ruta a uno ya descargado (por defecto: small).")
    args = ap.parse_args(argv)
    try:
        oyente = Oyente(args.modelo)
    except ImportError:
        print("Falta el reconocedor: pip install faster-whisper", file=sys.stderr)
        return 2
    malas = 0
    if args.piezas:
        for guion in sorted(Path(args.piezas).rglob("script.json")):
            carpeta = guion.parent
            video = carpeta / "video.mp4"
            if video.is_file() and not (args.pendientes and voz_al_dia(video) is not None):
                res = oyente.pieza(carpeta) if args.marcar else oyente.escuchar(video, *esperado_de(carpeta))
                malas += not res["ok"]
                informar(f"{carpeta.name[:48]:48}", res)
    solo = {x.strip().lower() for x in args.lecciones.split(",") if x.strip()} if args.lecciones else None
    for q in args.libros:
        book = C.load_book(q)
        for n, lec in enumerate(book.lessons, start=1):
            mp3 = G.SALIDA / f"{lec.id}.mp3"
            if not mp3.is_file() or (solo is not None and lec.id.lower() not in solo):
                continue
            esperado = palabras(" ".join(t for p in G.partes_de_leccion(n, lec.titulo, lec.cuerpo, lec.autocorreccion) for t in p))
            res = oyente.escuchar(mp3, esperado)
            malas += not res["ok"]
            informar(f"{book.titulo[:28]:28} {n:02d}", res)
    print(f"\n{'Todo se oye entero.' if not malas else f'{malas} lecciones por revisar.'}", flush=True)
    return 1 if malas else 0


if __name__ == "__main__":
    sys.exit(main())
