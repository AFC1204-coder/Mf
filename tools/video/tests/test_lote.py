"""El lote se puede cortar en cualquier punto, retomar, y relanzar sin rehacer nada. Sin red, sin Chrome y sin Whisper:
la voz, el montaje y la escucha son de mentira, pero las comprobaciones de contenido son las de verdad."""

from __future__ import annotations

import argparse
import contextlib
import copy
import io
import json
import re
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock
from urllib.parse import unquote

from tools.audio import verificar as VF
from tools.video import cli as C
from tools.video import lote as L
from tools.video import pagina as L_pagina
from tools.video import publicados as P
from tools.video import renderer as RD
from tools.video import subir_youtube as Y
from tools.video import vigencia as V
from tools.video.corpus import book_from_rows
from tools.video.tests import fixtures as F
from tools.video.tests.test_revision import CUERPO, libro_con


def otro_libro():
    """Un segundo libro, con otros ids."""
    lecciones = copy.deepcopy(F.LECCIONES)
    for le in lecciones:
        le["id"] = "m" + le["id"]
        if le["id"] == "ml-2":
            le.update(cuerpo=CUERPO, idea_clave="La primera cifra que se oye pesa más que las siguientes.")
    return book_from_rows({**F.LIBRO, "id": "b-2", "titulo": "Otro libro distinto"}, lecciones, [], {}, {})


class Voz:
    name = "mudo"

    def __init__(self):
        self.misses = 0


class Escucha(VF.Oyente):
    def __init__(self, falla=()):
        self.falla, self.veces = falla, 0

    def escuchar(self, medio, esperado, srt=None):
        self.veces += 1
        mal = any(f in str(medio) for f in self.falla)
        return {"ok": not mal, "idioma": "es", "parecido": 1.0, "no_se_oye": ["una frase"] if mal else [], "avisos": [], "palabras": [1, 1]}


class LoteTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.libros = {"Uno": libro_con(), "Dos": otro_libro()}
        self.montados: list[str] = []
        self.al_montar = lambda clave: None
        for p in (mock.patch.object(C, "OUTPUT", self.dir / "output"), mock.patch.object(C, "render_episode", self.montar), mock.patch.object(L_pagina.REF, "hoja", self.dibujar_hoja)):
            p.start()
            self.addCleanup(p.stop)
        self.args = argparse.Namespace(**vars(C.build_parser().parse_args(["lote", "x.txt", "--engine", "mudo"])))

    def montar(self, p, tts, work, video, **kw):
        """Hace de Chrome y ffmpeg: mismo guion, mismo «vídeo»."""
        self.al_montar(p.key)
        video.write_bytes(f"{p.book_title}|{p.fingerprint()}".encode())
        video.with_suffix(".srt").write_text("1\n00:00:00,000 --> 00:00:01,000\nHola\n", encoding="utf-8")
        video.with_name("miniatura.png").write_bytes(b"png")
        self.montados.append(p.key)
        return RD.RenderInfo(video, 60.0, [("Idea", 0.0)], ["mudo"], 3)

    def dibujar_hoja(self, video, momentos, destino):
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_bytes(b"jpg")
        self.hojas = getattr(self, "hojas", 0) + 1
        return destino

    def lote(self, titulos=("Uno", "Dos"), oyente=None, revisar=True):
        if revisar:
            self.informar_todo(titulos)
        self.oyente = oyente or Escucha()

        def carga(t):
            b = self.libros[t]
            if isinstance(b, Exception):
                raise b
            return b

        lote = L.Lote("prueba", list(titulos), self.args, carga=carga, tts=Voz(), oyente=self.oyente, auditoria=self.dir / "auditoria", registro=self.dir / "publicados.csv")
        self.salida = io.StringIO()
        with contextlib.redirect_stdout(self.salida):
            codigo = lote.correr()
        return lote, codigo

    def informar_todo(self, titulos):
        """Lo que haría el revisor: un informe por cada guion que el lote ha dejado escrito."""
        self.rondas = getattr(self, "rondas", 0) + 1  # cada ronda en su carpeta: un guion ya revisado no se pisa
        for t in titulos:
            if not isinstance(self.libros[t], Exception):
                L.G.escribir(self.libros[t], self.dir / "auditoria" / f"ronda-{self.rondas}", solo_pendientes=True, revisa=L.Q.revisor(self.dir / "auditoria"))
        self.informar()

    def informar(self):
        for g in (self.dir / "auditoria").glob("*/*.guion.json"):
            d = json.loads(g.read_text(encoding="utf-8"))
            informe = g.with_name(g.name.replace(".guion.json", ".informe.json"))
            if not informe.exists():
                informe.write_text(json.dumps({"libro": d["libro"], "huella_guion": d["huella_guion"], "comprobado": "x", "hallazgos": []}), encoding="utf-8")

    def estados(self, lote):
        return {(x.book.titulo, x.pieza.key): x.estado for x in lote.piezas}

    def foto(self):
        """Todo lo que un lote deja como resultado, para comparar una ejecución con otra."""
        out = self.dir / "output"
        fotos = {str(f.relative_to(out)): f.read_bytes() for f in sorted(out.glob("*/compartir/**/*")) if f.is_file() and f.name != "pieza.json"}
        for f in out.glob("*/compartir/**/pieza.json"):
            fotos[str(f.relative_to(out))] = json.loads(f.read_text())["archivos"]
        return fotos, (self.dir / "publicados.csv").read_text(encoding="utf-8")

    def test_de_principio_a_fin_y_relanzar_no_rehace_nada(self):
        lote, codigo = self.lote()
        self.assertEqual(codigo, 0, self.salida.getvalue())
        self.assertEqual(set(self.estados(lote).values()), {L.LISTA})
        self.assertEqual(lote.hecho["renders"], len(lote.piezas))
        self.assertEqual({f["libro"] for f in P.leer_csv(self.dir / "publicados.csv")}, {b.slug for b in self.libros.values()})
        cola = (lote.carpeta / "cola-propuesta.txt").read_text(encoding="utf-8")
        self.assertIn("\nEl libro de prueba\n", cola)
        antes = self.foto()
        lote, codigo = self.lote()
        self.assertEqual((codigo, lote.hecho), (0, {"voces": 0, "renders": 0, "escuchas": 0}))
        self.assertEqual(self.foto(), antes)

    def test_el_libro_sin_revision_espera_y_los_demas_siguen(self):
        self.informar_todo(["Uno"])
        lote, codigo = self.lote(revisar=False)
        estados = self.estados(lote)
        self.assertEqual({e for (libro, _), e in estados.items() if libro == "Otro libro distinto"}, {L.ESPERA})
        self.assertEqual({e for (libro, _), e in estados.items() if libro != "Otro libro distinto"}, {L.LISTA})
        self.assertEqual(codigo, 0)  # esperar no es un fallo
        self.assertEqual(len(lote.por_revisar), 1)
        self.assertIn("▶", lote.por_revisar[0].read_text(encoding="utf-8"))
        self.assertNotIn("\nOtro libro distinto\n", (lote.carpeta / "cola-propuesta.txt").read_text(encoding="utf-8"))
        # Relanzar mientras espera no cambia nada; con el informe al lado, sigue por ahí.
        self.lote(revisar=False)
        self.assertEqual(len(list((self.dir / "auditoria" / "lote-prueba").glob("*.guion.json"))), 1)
        self.informar()
        hechos = len(self.montados)
        lote, _ = self.lote(revisar=False)
        self.assertEqual(set(self.estados(lote).values()), {L.LISTA})
        self.assertEqual(lote.hecho["renders"], len(self.montados) - hechos)
        self.assertTrue(all(x.book.titulo == "Otro libro distinto" for x in lote.piezas if x.tiempos))

    def test_un_guion_revisado_no_se_pisa_aunque_el_libro_cambie_despues(self):
        self.lote(["Uno"], revisar=False)
        self.informar()
        viejo = next((self.dir / "auditoria" / "lote-prueba").glob("*.guion.json"))
        contenido = viejo.read_bytes()
        self.libros["Uno"] = libro_con(autocorreccion="El efecto cambia en expertos.")
        lote, _ = self.lote(["Uno"], revisar=False)
        self.assertIn(L.ESPERA, self.estados(lote).values())
        self.assertEqual(viejo.read_bytes(), contenido)
        self.assertEqual(len(list(viejo.parent.glob("*.guion.json"))), 2)

    def test_cortar_en_cualquier_punto_y_retomar_da_lo_mismo(self):
        self.lote()
        bueno = self.foto()
        total = len(self.montados)
        puntos = ("antes del render", "a mitad del render", "antes de la escucha")
        for n, punto in enumerate(puntos):
            for victima in range(total):
                with self.subTest(punto=punto, pieza=victima):
                    for sobra in ("output", "publicados.csv"):
                        ruta = self.dir / sobra
                        __import__("shutil").rmtree(ruta) if ruta.is_dir() else ruta.unlink(missing_ok=True)
                    self.montados.clear()
                    cuenta = [0]

                    def corta(clave):
                        cuenta[0] += 1
                        if cuenta[0] == victima + 1:
                            if punto == "a mitad del render":  # como un corte de luz: guion nuevo y medio vídeo
                                ruta = next((self.dir / "output").glob(f"*/compartir/*/{clave}"))
                                (ruta / "video.mp4").write_bytes(b"medio vide")
                            raise KeyboardInterrupt

                    if n < 2:
                        self.al_montar = corta
                        _, codigo = self.lote()
                    else:
                        with mock.patch.object(Escucha, "escuchar", side_effect=KeyboardInterrupt):
                            _, codigo = self.lote()
                    self.assertEqual(codigo, 130)
                    self.assertIn("vuelve a lanzar", self.salida.getvalue())
                    self.al_montar = lambda clave: None
                    lote, codigo = self.lote()
                    self.assertEqual(codigo, 0)
                    self.assertEqual(self.foto(), bueno)
                    self.assertEqual(len(self.montados), total, "ninguna pieza terminada se repite")

    def test_un_fallo_no_detiene_el_lote_y_se_reintenta(self):
        veces = {}

        def falla_una_vez(clave):
            veces[clave] = veces.get(clave, 0) + 1
            if veces[clave] == 1 and clave == "presentacion":
                raise RuntimeError("Chrome se cerró")

        self.al_montar = falla_una_vez
        lote, codigo = self.lote()
        self.assertEqual((codigo, set(self.estados(lote).values())), (0, {L.LISTA}))
        self.libros["Tres"] = LookupError("No se encontró ningún libro")
        lote, codigo = self.lote(["Tres", "Uno"])
        self.assertEqual(codigo, 1)
        self.assertEqual(set(self.estados(lote).values()), {L.LISTA})
        self.assertIn("No se encontró", (lote.carpeta / "cola-propuesta.txt").read_text(encoding="utf-8"))

    def test_lo_que_no_pasa_la_escucha_queda_fuera_del_registro_y_de_la_cola(self):
        lote, codigo = self.lote(["Uno"], oyente=Escucha(falla=("fondo-02",)))
        self.assertEqual(codigo, 1)
        self.assertEqual(self.estados(lote)[("El libro de prueba", "fondo-02-la-segunda-idea")], L.RETENIDA)
        self.assertEqual({f["pieza"] for f in P.leer_csv(self.dir / "publicados.csv")}, {"presentacion"})
        manifiestos = [json.loads(f.read_text()) for f in (self.dir / "output").glob("*/compartir/*/manifiesto.json")]
        self.assertEqual([x["clave"] for m in manifiestos for x in m["piezas"]], ["presentacion"])
        self.assertIn("1 de 2 piezas listas; 1 retenidas", (lote.carpeta / "cola-propuesta.txt").read_text(encoding="utf-8"))

    def test_leccion_corregida_se_vuelve_a_hacer_solo_ella(self):
        self.lote()
        self.montados.clear()
        self.libros["Uno"] = libro_con(aplicacion_practica="Antes de negociar, escribe tu cifra en un papel.")
        lote, _ = self.lote()
        self.assertEqual(self.montados, ["fondo-02-la-segunda-idea"])
        self.assertEqual(set(self.estados(lote).values()), {L.LISTA})

    def test_dos_veces_el_mismo_lote_a_la_vez_no(self):
        with L.candado(self.dir / "output" / "lotes" / "prueba"), self.assertRaises(SystemExit):
            self.lote()

    def test_la_pagina_ensena_todas_las_piezas_y_sus_enlaces_existen(self):
        self.informar_todo(["Uno"])
        self.libros["Tres"] = LookupError("<b>no está</b>")
        lote, _ = self.lote(["Uno", "Dos", "Tres"], oyente=Escucha(falla=("fondo-02",)), revisar=False)
        html = (lote.carpeta / "index.html").read_text(encoding="utf-8")
        self.assertEqual(html.count("<article"), len(lote.piezas))
        for texto in ("no se oye: «una frase»", "Sin vídeo", "Espera revisión", "Retenida", "&lt;b&gt;no está&lt;/b&gt;", "Leer el guion"):
            self.assertIn(texto, html)
        enlaces = re.findall(r'(?:src|poster)="([^"]+)"', html)
        self.assertEqual(len(enlaces), 3 * len(self.montados))
        self.assertTrue(all((lote.carpeta / unquote(e)).resolve().is_file() for e in enlaces))
        # Relanzar no vuelve a sacar fotogramas; un vídeo que ya no es el que se montó no se enseña como si lo fuera.
        hechas = self.hojas
        self.lote(["Uno", "Dos", "Tres"], oyente=Escucha(falla=("fondo-02",)), revisar=False)
        self.assertEqual(self.hojas, hechas)
        estado = json.loads((lote.carpeta / "estado.json").read_text(encoding="utf-8"))
        for v in (self.dir / "output").glob("*/compartir/*/presentacion/video.mp4"):
            v.write_bytes(b"otro")
        self.assertEqual(L_pagina.escribir(estado, lote.carpeta).read_text(encoding="utf-8").count("<video"), len(self.montados) - 1)

    def simular(self, *opciones):
        """`subir_youtube` sobre lo que ha dejado el lote, con YouTube desconectado: cualquier petición es un fallo."""
        por_id = {str(b.id): b for b in self.libros.values() if not isinstance(b, Exception)}
        nunca = mock.Mock(side_effect=AssertionError("ha llamado a la red"))
        salida = io.StringIO()
        with (
            mock.patch.object(Y, "OUTPUT", self.dir / "output"), mock.patch.object(Y, "CSV", self.dir / "publicados.csv"),
            mock.patch.object(Y, "load_book", lambda i: por_id[i]), mock.patch.object(L.Q.revisor, "__defaults__", (self.dir / "auditoria",)),
            mock.patch.object(L.Q, "leer_retenidas", lambda *a: {}), mock.patch.object(L.Q, "escribir_retenidas", nunca),
            mock.patch.object(Y.requests, "post", nunca), mock.patch.object(Y.requests, "put", nunca), mock.patch.object(Y.requests, "get", nunca),
            contextlib.redirect_stdout(salida),
        ):
            codigo = Y.main(["--max", "50", *opciones])
        self.assertEqual(nunca.call_count, 0)
        return codigo, salida.getvalue()

    def test_sin_pedir_la_subida_solo_se_simula(self):
        """De lo que hay en disco, la simulación enseña solo lo listo: ni lo publicado, ni lo retenido, ni lo que ha cambiado."""
        lote, _ = self.lote(oyente=Escucha(falla=("el-libro-de-prueba/compartir/16x9/fondo-02",)))
        listas = [x for x in lote.piezas if x.estado == L.LISTA]
        antes = (self.dir / "publicados.csv").read_bytes()
        codigo, texto = self.simular()
        self.assertEqual(texto.count("SHA-256"), len(listas))
        for x in listas:
            self.assertIn(V.sha256_archivo(x.carpeta / "video.mp4")[:16], texto)
        self.assertIn("No se ha subido nada", texto)
        self.assertEqual((self.dir / "publicados.csv").read_bytes(), antes)
        # Una ya tiene enlace, a otra le han cambiado el vídeo y de otra se ha corregido la lección: ninguna de las tres.
        filas = P.leer_csv(self.dir / "publicados.csv")
        filas[0]["youtube"] = "dQw4w9WgXcQ"
        P.escribir_csv(self.dir / "publicados.csv", filas)
        otra = next(x for x in listas if (x.book.slug, x.pieza.key) != (filas[0]["libro"], filas[0]["pieza"]))
        (otra.carpeta / "video.mp4").write_bytes(b"otro video")
        _, texto = self.simular()
        self.assertEqual(texto.count("SHA-256"), len(listas) - 2)
        self.assertIn(f"✗ {otra.book.slug}/{otra.pieza.key}: no se sube", texto)
        self.assertNotIn(f"· {filas[0]['libro']}/{filas[0]['pieza']} ", texto)

    def test_leer_lista(self):
        f = self.dir / "l.txt"
        f.write_text("# nota\nDrive\n\n  Fluir \nDrive\n", encoding="utf-8")
        self.assertEqual(L.leer_lista(f), ["Drive", "Fluir"])


class VozEnParaleloTest(unittest.TestCase):
    def test_la_misma_locucion_pedida_a_la_vez_se_sintetiza_una_vez(self):
        import time
        from concurrent.futures import ThreadPoolExecutor

        from tools.video.tts.base import TTSResult
        from tools.video.tts.cache import CachedTTS

        class Motor:
            veces = 0

            def default_voice(self):
                return "v"

            def synthesize(self, text, out, voice=None):
                Motor.veces += 1
                time.sleep(0.05)
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_bytes(text.encode())
                return TTSResult(audio_path=out, duration_s=1.0, engine_name="m", voice="v", word_timings=[])

        with tempfile.TemporaryDirectory() as d, ThreadPoolExecutor(4) as g:
            tts = CachedTTS(Motor(), Path(d) / "c")
            rs = [g.submit(tts.synthesize, "hola", Path(d) / f"{i}.mp3") for i in range(4)]
            self.assertEqual({r.result().audio_path.read_bytes() for r in rs}, {b"hola"})
            self.assertEqual((Motor.veces, tts.misses, tts.hits), (1, 1, 3))


if __name__ == "__main__":
    unittest.main()
