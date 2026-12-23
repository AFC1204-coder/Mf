"""Un lote de libros con una sola orden, que se puede cortar en cualquier momento y volver a lanzar.

    python -m tools.video.cli lote libros.txt

`libros.txt`: un título (completo) o id por línea; las líneas que empiezan por «#» no cuentan. Por cada libro:

    guion → revisión de hechos → voz → render → escucha → registro → propuesta de cola

  - Una pieza sin su revisión de hechos al día **espera**: el lote deja escrito qué hay que revisar y sigue con las demás.
    Cuando el informe está en su carpeta, se vuelve a lanzar la misma orden y continúa por ahí.
  - Nada se apunta «a mano» como hecho. En cada paso se mira el contenido (huellas de guion, vídeo, escucha e informe), así
    que relanzar sin cambios no rehace nada y un corte a mitad solo cuesta la pieza que estaba en marcha.
  - Un fallo no detiene el lote: la pieza se reintenta al final y, si sigue fallando, queda dicho por qué.

Nunca sube nada ni toca `cola_youtube.txt`: propone qué añadir. Todo queda en `tools/video/output/lotes/<nombre>/`:
`estado.json` (cada pieza y su motivo), `cola-propuesta.txt` y la página de revisión.
"""

from __future__ import annotations

import argparse
import contextlib
import datetime
import signal
import time
from concurrent.futures import Future, ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from . import cola_youtube as Q
from . import compartir as K
from . import guion_para_revision as G
from . import publicados as P
from . import revision as R
from . import vigencia as V
from .corpus import Book, load_book

ASPECTO = {"fondo": "16:9"}  # las piezas largas van en horizontal (en YouTube no son Shorts); el resto, en vertical

# En qué punto está una pieza. Solo «lista» entra en el registro y en la propuesta de cola.
LISTA, ESPERA, DECISION, RETENIDA, FALLO, PENDIENTE = "lista", "espera revisión", "espera una decisión", "retenida", "fallo", "pendiente"


def leer_lista(ruta: Path) -> list[str]:
    """Los títulos o ids del lote, en orden y sin repetir."""
    lineas = [l.strip() for l in ruta.read_text(encoding="utf-8").splitlines()]
    return list(dict.fromkeys(l for l in lineas if l and not l.startswith("#")))


@dataclass
class PiezaLote:
    """Una pieza del lote: qué es, dónde queda y en qué punto está."""

    pieza: K.Pieza
    book: Book
    carpeta: Path
    args: argparse.Namespace
    estado: str = PENDIENTE
    motivo: str = ""
    avisos: list[str] = field(default_factory=list)
    duracion_s: float = 0.0
    tiempos: dict[str, float] = field(default_factory=dict)  # segundos de esta ejecución por paso

    @property
    def aspecto(self) -> str:
        return self.args.aspecto

    def resumen(self) -> dict[str, Any]:
        return {"clave": self.pieza.key, "tipo": self.pieza.tipo, "titulo": self.pieza.title, "aspecto": self.aspecto, "estado": self.estado, "motivo": self.motivo, "avisos": self.avisos, "duracion_s": self.duracion_s, "carpeta": str(self.carpeta), "tiempos": self.tiempos}


@contextlib.contextmanager
def candado(carpeta: Path):
    """Un mismo lote no puede correr dos veces a la vez: se pisarían los archivos. Se suelta solo si el proceso muere."""
    carpeta.mkdir(parents=True, exist_ok=True)
    with (carpeta / ".candado").open("w") as fh:
        try:
            import fcntl

            fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except ImportError:
            pass  # Windows: sin candado
        except OSError:
            raise SystemExit(f"Este lote ya está en marcha en otra ventana ({carpeta}).") from None
        yield


class Lote:
    def __init__(self, nombre: str, titulos: list[str], args: argparse.Namespace, carga=None, tts: Any = None, oyente: Any = None, revisa: Any = None, auditoria: Path | None = None, registro: Path | None = None, indice: Path | None = None) -> None:
        from . import cli as C

        self.C = C
        self.nombre, self.titulos, self.args = nombre, titulos, args
        self.carpeta = C.OUTPUT / "lotes" / nombre
        self.auditoria = auditoria or R.AUDITORIA
        self.registro = registro or C.VIDEO_DIR / "publicados.csv"
        self.indice = indice or C.REPO_ROOT / "datos" / "videos.json"
        self.carga = carga or (lambda t: load_book(t, unico=True))
        self.revisa = revisa or Q.revisor(self.auditoria)
        self._tts, self._oyente = tts, oyente
        self.libros: dict[str, Book | str] = {}  # título pedido → libro, o por qué no se pudo leer
        self.apartadas: dict[str, dict[str, str]] = {}  # libro → pieza que no sale → motivo
        self.piezas: list[PiezaLote] = []
        self.por_revisar: list[Path] = []
        self.hecho = {"voces": 0, "renders": 0, "escuchas": 0}  # trabajo de esta ejecución (cero si nada cambió)
        self.inicio = time.time()

    # ───────── herramientas que solo se cargan si hacen falta ─────────

    @property
    def tts(self) -> Any:
        if self._tts is None:
            motor = self.C.get_tts_engine(engine=self.args.engine, voice=self.args.voice)
            self._tts = motor if self.args.engine == "mudo" else self.C.CachedTTS(motor, self.C.OUTPUT / "_cache" / "voz" / self.args.engine)
        return self._tts

    @property
    def oyente(self) -> Any:
        if self._oyente is None:
            from tools.audio.verificar import Oyente

            self._oyente = Oyente()
        return self._oyente

    # ───────── pasos ─────────

    def leer(self) -> None:
        """Los libros como están hoy en la biblioteca y el plan de cada uno. Un libro que no se puede leer no detiene a los demás."""

        def uno(titulo: str) -> Book | str:
            try:
                return self.carga(titulo)
            except Exception as exc:  # noqa: BLE001
                return f"{type(exc).__name__}: {exc}"

        with ThreadPoolExecutor(max_workers=4) as grupo:
            self.libros = dict(zip(self.titulos, grupo.map(uno, self.titulos)))
        vistos: set[str] = set()
        for titulo, book in self.libros.items():
            if isinstance(book, str):
                print(f"✗ {titulo}: {book}", flush=True)
                continue
            if book.id in vistos:
                continue
            vistos.add(book.id)
            self.apartadas[book.titulo] = self.C.apartadas_por_retirada(book, K.plan_libro(book, self.C.PIEZA_DE_LIBRO).piezas)
            for p in Q.piezas_elegidas(book):
                args = argparse.Namespace(**{**vars(self.args), "aspecto": ASPECTO.get(p.tipo, "9:16")})
                self.piezas.append(PiezaLote(p, book, self.C._dir_compartir(book.slug, args) / p.key, args))

    def revisar(self) -> None:
        """Control de calidad y revisión de hechos de cada guion. Deja escrito lo que falta por revisar."""
        from .lint import lint_pieza

        for x in self.piezas:
            avisos = lint_pieza(x.pieza, x.book)
            errores = [str(i) for i in avisos if i.level == "error"]
            x.avisos = [str(i) for i in avisos if i.level != "error"]
            if errores:
                x.estado, x.motivo = FALLO, "no pasa el control de calidad: " + "; ".join(errores)
                continue
            v = self.revisa(x.pieza, x.book)
            if v.estado == R.HALLAZGO:
                x.estado, x.motivo = DECISION, f"{v.motivo}: {' / '.join(f'«{f}»' for f in v.nuevas)}"
            elif not v.ok:
                x.estado, x.motivo = ESPERA, f"{v.estado}: {v.motivo}"
        for book in {x.book.id: x.book for x in self.piezas if x.estado == ESPERA}.values():
            self.por_revisar.append(self.repartir(book))

    def repartir(self, book: Book) -> Path:
        """El guion que tiene que leer el revisor de un libro. Uno ya revisado no se pisa nunca: su nombre lleva la huella."""
        carpeta = self.auditoria / f"lote-{self.nombre}"
        provisional = carpeta / ".provisional"
        G.escribir(book, provisional, solo_pendientes=True, revisa=self.revisa)
        datos = next(provisional.glob("*.guion.json"))
        base = datos.name.removesuffix(".guion.json")
        nombre = f"{base}-{V._json(datos)['huella_guion'][:8]}"
        for viejo in carpeta.glob(f"{base}-????????.guion.json"):  # un reparto anterior que nadie llegó a revisar
            if viejo.name != f"{nombre}.guion.json" and not viejo.with_name(viejo.name.replace(".guion.json", ".informe.json")).exists():
                viejo.unlink()
                viejo.with_name(viejo.name.replace(".guion.json", ".md")).unlink(missing_ok=True)
        datos.replace(carpeta / f"{nombre}.guion.json")
        (provisional / f"{base}.md").replace(carpeta / f"{nombre}.md")
        provisional.rmdir()
        return carpeta / f"{nombre}.md"

    def adelantar_voz(self, grupo: ThreadPoolExecutor, x: PiezaLote) -> list[Future]:
        """Pide las locuciones de una pieza mientras se renderiza otra: es esperar a la red, no gastar procesador."""
        if self.args.engine == "mudo":
            return []
        tts = self.tts
        edge = getattr(getattr(tts, "engine", tts), "name", "") == "edge"
        tmp = self.carpeta / "_voz"
        # Si una falla no pasa nada: el render la vuelve a pedir y es él quien da el error.
        return [grupo.submit(tts.synthesize, s.speech, tmp / f"{x.book.slug}-{x.pieza.key[:40]}-{i:02d}.mp3", voice=(s.view.get("voz") if edge and isinstance(s.view, dict) else None) or x.args.voice) for i, s in enumerate(x.pieza.scenes) if s.narration]

    def hacer(self, x: PiezaLote) -> None:
        """Render y escucha de una pieza, solo si hacen falta. Deja su estado."""
        C = self.C
        t0 = time.time()
        r = C.process_pieza(x.pieza, x.book, x.carpeta.parent, x.args, self.tts)
        if r.status == "error":
            x.estado, x.motivo = FALLO, r.detail
            return
        x.duracion_s = r.duration_s
        if r.status == "ok":
            self.hecho["renders"] += 1
            x.tiempos["render"] = round(time.time() - t0, 1)
        marca = V.escucha_al_dia(x.carpeta / "video.mp4")
        if marca is None:
            t0 = time.time()
            marca = self.oyente.pieza(x.carpeta)
            self.hecho["escuchas"] += 1
            x.tiempos["escucha"] = round(time.time() - t0, 1)
        x.avisos += [f"escucha: {a}" for a in marca.get("avisos") or []]
        # La última palabra la tiene la misma comprobación que hace la subida.
        motivo = V.estado_de_pieza(x.carpeta, x.pieza, x.book, self.revisa)
        x.estado, x.motivo = (RETENIDA, motivo) if motivo else (LISTA, "")

    def producir(self) -> None:
        cola = [x for x in self.piezas if x.estado == PENDIENTE]
        antes = getattr(self.tts, "misses", 0) if cola else 0
        faltan = [x for x in cola if not self.C.pieza_hecha(x.carpeta, self.C.huella_de_pieza(x.pieza, x.book, x.args))]
        grupo = ThreadPoolExecutor(max_workers=4)
        try:
            for x in faltan:
                self.adelantar_voz(grupo, x)
            for vuelta in (1, 2):
                for n, x in enumerate(cola, 1):
                    print(f"\n[{n}/{len(cola)}] {x.book.titulo[:40]} · {x.pieza.key[:50]} ({x.aspecto})", flush=True)
                    try:
                        self.hacer(x)
                    except Exception as exc:  # noqa: BLE001 (una pieza que falla no detiene el lote)
                        x.estado, x.motivo = FALLO, f"{type(exc).__name__}: {exc}"
                    hecho = " · ".join(f"{k} {v:.0f} s" for k, v in x.tiempos.items()) or "ya estaba"
                    print(f"      {'✓' if x.estado == LISTA else '✗'} {x.estado}{': ' + x.motivo if x.motivo else ''} · {hecho}", flush=True)
                    self.guardar()
                cola = [x for x in cola if x.estado == FALLO]  # un fallo de red o del navegador se intenta otra vez al final
                if not cola:
                    break
                if vuelta == 1:
                    print(f"\nSe reintentan {len(cola)} piezas que han fallado.", flush=True)
        finally:
            grupo.shutdown(wait=False, cancel_futures=True)
            if self._tts is not None:
                self.hecho["voces"] = getattr(self._tts, "misses", 0) - antes

    # ───────── lo que queda escrito ─────────

    def registrar(self) -> None:
        """Manifiesto de cada libro y registro de vídeos, solo con lo que está listo."""
        listas = [x for x in self.piezas if x.estado == LISTA]
        for clave in dict.fromkeys((x.book.slug, x.aspecto) for x in listas):
            suyas = [x for x in listas if (x.book.slug, x.aspecto) == clave]
            piezas = [x.pieza for x in suyas]
            resultados = [self.C.Result(x.pieza.key, x.pieza.title, "sin-cambios", x.duracion_s, voices=V._json(x.carpeta / "pieza.json").get("voces") or []) for x in suyas]
            args = argparse.Namespace(**{**vars(suyas[0].args), "piezas": ",".join(dict.fromkeys(p.tipo for p in piezas))})
            self.C._write_manifiesto(suyas[0].book, K.Plan(piezas, [], K.orden_sugerido(piezas)), resultados, suyas[0].carpeta.parent, args)
        if not listas:
            return
        valen = {(x.book.slug, x.pieza.key) for x in listas}
        hechas = {k: v for k, v in P.piezas_para_publicar(self.C.OUTPUT).items() if k in valen}
        filas = P.leer_csv(self.registro)
        previas = [dict(f) for f in filas]
        filas, avisos = P.sincronizar(filas, hechas)
        if filas != previas:
            P.escribir_csv(self.registro, filas)
        for a in avisos:
            print(f"  [aviso] {a}")

    def propuesta(self) -> str:
        """Lo que se puede añadir a `cola_youtube.txt` y, comentado, lo que aún no y por qué."""
        ya = {R.clave_libro(t) for t in Q.libros_en_cola()}
        lineas = [f"# Propuesta del lote «{self.nombre}». Cópiala a mano en tools/video/cola_youtube.txt: nada la usa hasta entonces."]
        for titulo, book in self.libros.items():
            if isinstance(book, str):
                lineas.append(f"# {titulo}: no se pudo leer ({book})")
                continue
            suyas = [x for x in self.piezas if x.book.id == book.id]
            listas = sum(x.estado == LISTA for x in suyas)
            faltan = "; ".join(f"{sum(x.estado == e for x in suyas)} {t}" for e, t in ((ESPERA, "esperan revisión de hechos"), (DECISION, "esperan una decisión"), (RETENIDA, "retenidas"), (FALLO, "con fallo"), (PENDIENTE, "sin hacer")) if any(x.estado == e for x in suyas))
            nota = f"# {book.titulo}: {listas} de {len(suyas)} piezas listas{'; ' + faltan if faltan else ''}"
            en_cola = any(R.clave_libro(book.titulo) == t or R.clave_libro(book.titulo).startswith(f"{t} ") for t in ya)
            lineas.append(nota + (" (ya está en la cola)" if en_cola else ""))
            if listas and not en_cola:
                lineas.append(book.titulo)
        return "\n".join(lineas) + "\n"

    def guardar(self) -> None:
        """El estado del lote, entero y de una vez: se puede mirar mientras corre."""
        self.carpeta.mkdir(parents=True, exist_ok=True)
        libros = []
        for titulo, book in self.libros.items():
            if isinstance(book, str):
                libros.append({"titulo": titulo, "error": book, "piezas": []})
            else:
                libros.append({"titulo": book.titulo, "autor": book.autor, "slug": book.slug, "apartadas": self.apartadas.get(book.titulo) or {}, "piezas": [x.resumen() for x in self.piezas if x.book.id == book.id]})
        V.escribir_json(self.carpeta / "estado.json", {"lote": self.nombre, "actualizado": datetime.datetime.now().isoformat(timespec="seconds"), "segundos": round(time.time() - self.inicio, 1), "trabajo": self.hecho, "por_revisar": [str(p) for p in self.por_revisar], "libros": libros})

    def informe(self) -> int:
        cuenta = {e: sum(x.estado == e for x in self.piezas) for e in (LISTA, ESPERA, DECISION, RETENIDA, FALLO, PENDIENTE)}
        malos = [t for t, b in self.libros.items() if isinstance(b, str)]
        print(f"\nLote «{self.nombre}»: {len(self.libros)} libros, {len(self.piezas)} piezas · " + " · ".join(f"{n} {e}" for e, n in cuenta.items() if n), flush=True)
        print(f"Trabajo de esta vez: {self.hecho['voces']} locuciones, {self.hecho['renders']} vídeos, {self.hecho['escuchas']} escuchas · {time.time() - self.inicio:.0f} s")
        for estado in (DECISION, RETENIDA, FALLO):
            for x in self.piezas:
                if x.estado == estado:
                    print(f"  ✗ {x.book.titulo[:36]} · {x.pieza.key[:40]}: {x.estado}, {x.motivo[:300]}")
        for t in malos:
            print(f"  ✗ {t}: {self.libros[t]}")
        if self.por_revisar:
            print("\nFalta la revisión de hechos de estos guiones. Dáselos a un revisor independiente (tools/video/REVISION-HECHOS.md),\nguarda su informe al lado con el mismo nombre y «.informe.json», y vuelve a lanzar la misma orden:")
            for p in self.por_revisar:
                print(f"  · {p}")
        print(f"\nCola propuesta: {self.carpeta / 'cola-propuesta.txt'}")
        return 1 if malos or cuenta[FALLO] or cuenta[RETENIDA] or cuenta[PENDIENTE] else 0

    def correr(self) -> int:
        with candado(self.carpeta):
            cortado = False
            self.leer()
            self.revisar()
            self.guardar()
            try:
                self.producir()
            except KeyboardInterrupt:
                cortado = True
                print("\nLote interrumpido. Lo hecho queda hecho: vuelve a lanzar la misma orden y sigue por donde iba.", flush=True)
            self.registrar()
            (self.carpeta / "cola-propuesta.txt").write_text(self.propuesta(), encoding="utf-8")
            self.guardar()
            codigo = self.informe()
            return 130 if cortado else codigo


def main(args: argparse.Namespace) -> int:
    """La orden `cli lote`. `args` trae ya el motor y la voz resueltos."""
    ruta = Path(args.lista)
    if not ruta.is_file():
        print(f"No existe {ruta}. Es un archivo de texto con un título o id por línea.")
        return 2
    titulos = leer_lista(ruta)
    if not titulos:
        print(f"{ruta} no tiene ningún título.")
        return 2

    def parar(*_: Any) -> None:
        raise KeyboardInterrupt

    with contextlib.suppress(ValueError):  # fuera del hilo principal no se puede: no hace falta
        signal.signal(signal.SIGTERM, parar)
    return Lote(args.nombre or ruta.stem, titulos, args).correr()
