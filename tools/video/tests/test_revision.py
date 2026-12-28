"""El informe de hechos vale para un texto exacto: si la lección cambia después, la pieza deja de estar revisada. Sin red."""

from __future__ import annotations

import copy
import json
import tempfile
import unittest
from pathlib import Path

from tools.video import cola_youtube as Q
from tools.video import guion_para_revision as G
from tools.video import revision as R
from tools.video.corpus import book_from_rows
from tools.video.tests import fixtures as F


CUERPO = "\n\n".join(
    [
        next(le for le in F.LECCIONES if le["id"] == "l-2")["cuerpo"].replace("La segunda lección empieza aquí. ", ""),  # solo se entendería dentro de la serie
        "Quien vende una casa pone un precio alto para que las ofertas se acerquen a él. Quien la compra empieza por uno bajo por la misma razón. Los dos saben que la primera cifra pesa más que las siguientes.",
        "En una prueba con jueces, una cifra sacada al azar movió la condena que propusieron. Ninguno creyó que le hubiera influido. Al preguntarles después, todos hablaron de los hechos del caso.",
        "Saberlo no basta para librarse. La cifra sigue en la cabeza aunque se sepa que no significa nada. Lo que ayuda es buscar razones por las que esa cifra puede ser un error.",
    ]
)


def libro_con(**cambios):
    """El libro de prueba con la lección «l-2» más larga (para que tenga pieza «a fondo») y con esos cambios."""
    lecciones = copy.deepcopy(F.LECCIONES)
    next(le for le in lecciones if le["id"] == "l-2").update({"cuerpo": CUERPO, "idea_clave": "La primera cifra que se oye pesa más que las siguientes.", **cambios})
    return book_from_rows(F.LIBRO, lecciones, F.PREGUNTAS, F.DIAGRAMAS, F.MAPAS)


class InformeAtadoTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.aud = Path(tmp.name)
        self.book = libro_con()

    def informar(self, book, lote="2027-01-01", hallazgos=(), **otros):
        G.escribir(book, self.aud / lote)
        guion = json.loads(next((self.aud / lote).glob("*.guion.json")).read_text(encoding="utf-8"))
        informe = {"libro": book.titulo, "huella_guion": guion["huella_guion"], "comprobado": "con búsqueda web", "hallazgos": list(hallazgos), **otros}
        (self.aud / lote / "el-libro-de-prueba.informe.json").write_text(json.dumps(informe, ensure_ascii=False), encoding="utf-8")

    def veredictos(self, book, decisiones=None):
        revs = R.leer_revisiones(self.aud)
        return {p.key: R.veredicto(p, book, revs, decisiones or {}) for p in Q.piezas_elegidas(book)}

    def test_revisado_y_sin_cambios(self):
        self.informar(self.book)
        self.assertEqual({v.estado for v in self.veredictos(self.book).values()}, {R.AL_DIA})

    def test_sin_informe_no_hay_visto_bueno(self):
        self.assertEqual({v.estado for v in self.veredictos(self.book).values()}, {R.SIN_REVISION})

    def test_leccion_corregida_despues_del_informe(self):
        self.informar(self.book)
        otro = self.veredictos(libro_con(cuerpo=CUERPO.replace("3.5 puntos", "9.5 puntos")))
        cambiadas = {k for k, v in otro.items() if v.estado == R.TEXTO_CAMBIADO}
        self.assertTrue(any(k.startswith("fondo-02") for k in cambiadas), otro)
        self.assertTrue(all(any("9.5" in f for f in otro[k].nuevas) for k in cambiadas))
        self.assertTrue(any(v.ok for v in otro.values()), "las piezas de otras lecciones siguen valiendo")

    def test_quitar_una_frase_tambien_es_cambiar(self):
        self.informar(self.book)
        otro = self.veredictos(libro_con(autocorreccion="El efecto no es igual de fuerte en expertos."))
        v = next(v for k, v in otro.items() if k.startswith("fondo-02"))
        self.assertEqual((v.estado, v.nuevas), (R.TEXTO_CAMBIADO, []))
        self.assertEqual(v.perdidas, ["Hay réplicas que lo matizan."])

    def test_un_no_de_menos_se_nota(self):
        self.informar(self.book)
        otro = self.veredictos(libro_con(autocorreccion="El efecto es igual de fuerte en expertos. Hay réplicas que lo matizan."))
        self.assertIn("El efecto es igual de fuerte en expertos.", next(v for k, v in otro.items() if k.startswith("fondo-02")).nuevas)

    def test_el_pie_de_un_esquema_tambien_cuenta(self):
        """Lo que solo se ve (no se oye) también afirma cosas: si no se le dio al revisor, no está revisado."""
        self.informar(self.book)
        p = next(p for p in Q.piezas_elegidas(self.book) if p.tipo == "fondo")
        p.scenes[-1].view["pie"] = "Una afirmación que solo sale en pantalla."
        v = R.veredicto(p, self.book, R.leer_revisiones(self.aud), {})
        self.assertEqual(v.nuevas, ["Una afirmación que solo sale en pantalla."])

    def test_informe_de_otro_guion_no_vale(self):
        self.informar(self.book, huella_guion="0" * 24)
        self.assertEqual({v.estado for v in self.veredictos(self.book).values()}, {R.SIN_REVISION})

    def test_guion_archivado_retocado_no_vale(self):
        self.informar(self.book)
        g = next(self.aud.glob("*/*.guion.json"))
        g.write_text(g.read_text(encoding="utf-8").replace("3.5 puntos", "9.5 puntos"), encoding="utf-8")
        self.assertEqual(R.leer_revisiones(self.aud), {})

    def test_informe_antiguo_sin_huella_solo_si_esta_en_la_lista(self):
        self.informar(self.book)
        inf = next(self.aud.glob("*/*.informe.json"))
        d = json.loads(inf.read_text(encoding="utf-8"))
        del d["huella_guion"]
        inf.write_text(json.dumps(d), encoding="utf-8")
        self.assertEqual(R.leer_revisiones(self.aud), {})
        g = next(self.aud.glob("*/*.guion.json"))
        rel = lambda p: p.relative_to(self.aud).as_posix()  # noqa: E731
        lista = {rel(inf): {"libro": self.book.titulo, "guion": rel(g), "archivos": {rel(p): R.sha256_archivo(p) for p in (inf, g)}}}
        (self.aud / R.ANTIGUAS).write_text(json.dumps(lista), encoding="utf-8")
        self.assertTrue(all(v.ok for v in self.veredictos(self.book).values()))
        inf.write_text(json.dumps({**d, "comprobado": "retocado"}), encoding="utf-8")  # otro contenido: fuera de la lista
        self.assertEqual(R.leer_revisiones(self.aud), {})

    def test_hallazgo_abierto_retiene_hasta_que_se_decide(self):
        frase = "Hay réplicas que lo matizan."
        self.informar(self.book, hallazgos=[{"pieza": "fondo-02", "severidad": "DUDA", "frase": frase, "problema": "no se encuentra"}])
        v = next(v for k, v in self.veredictos(self.book).items() if k.startswith("fondo-02"))
        self.assertEqual((v.estado, v.nuevas), (R.HALLAZGO, [frase]))
        clave = (R.clave_libro(self.book.titulo), R._suelto(frase))
        self.assertTrue(all(v.ok for v in self.veredictos(self.book, {clave: R.SE_QUEDA}).values()))
        self.assertFalse(all(v.ok for v in self.veredictos(self.book, {clave: "se retira"}).values()))

    def test_el_reparto_para_el_revisor_marca_solo_lo_nuevo(self):
        self.informar(self.book)
        cambiado = libro_con(autocorreccion="El efecto cambia en expertos. Hay réplicas que lo matizan.")
        destino = self.aud / "delta"
        revs = R.leer_revisiones(self.aud)
        n = G.escribir(cambiado, destino, solo_pendientes=True, revisa=lambda p, b: R.veredicto(p, b, revs, {}))
        md = next(destino.glob("*.md")).read_text(encoding="utf-8")
        self.assertGreaterEqual(n, 1)
        self.assertIn("▶ El efecto cambia en expertos.", md)
        self.assertIn("− El efecto no es igual de fuerte en expertos.", md)
        self.assertNotIn("▶ Hay réplicas", md)
        # …y cuando ese reparto vuelve con su informe, el libro cambiado queda al día.
        g = json.loads(next(destino.glob("*.guion.json")).read_text(encoding="utf-8"))
        (destino / "el-libro-de-prueba.informe.json").write_text(json.dumps({"libro": cambiado.titulo, "huella_guion": g["huella_guion"], "comprobado": "x", "hallazgos": []}), encoding="utf-8")
        self.assertEqual({k: v.motivo for k, v in self.veredictos(cambiado).items() if not v.ok}, {})


class CorreccionesTest(unittest.TestCase):
    def test_cambios_por_trozos_que_abarcan_dos_frases(self):
        piezas = {"fondo-01": ["Lo dijo Fulano en 1990.", "Su libro fue un éxito de ventas.", "Esta frase no cambia nunca."]}
        antes, despues = "en 1990. Su libro fue un éxito", "hacia 1990. Su libro fue un fracaso"
        for c in ({"cambios": [[antes, despues]]}, {"sustituciones": [{"antes": antes, "despues": despues}]}):
            ap, ret = R.aplicar_correcciones(piezas, [c])
            self.assertEqual((ap, ret), ({"Lo dijo Fulano hacia 1990.", "Su libro fue un fracaso de ventas."}, {"Lo dijo Fulano en 1990.", "Su libro fue un éxito de ventas."}))

    def test_solo_se_aprueba_lo_que_el_cambio_toca(self):
        ap, ret = R.aplicar_correcciones({}, [{"antes": "Esta frase no cambia. Esta otra sí cambia.", "despues": "Esta frase no cambia. Esta es la nueva."}])
        self.assertEqual((ap, ret), ({"Esta es la nueva."}, {"Esta otra sí cambia."}))

    def test_campo_vaciado_y_listas(self):
        ap, ret = R.aplicar_correcciones({}, [{"antes": "Sobra.", "despues": None}, {"antes": [{"titulo": "A", "cuerpo": "Mal."}], "despues": [{"titulo": "A", "cuerpo": "Bien."}]}])
        self.assertEqual((ap, ret), ({"Bien."}, {"Sobra.", "Mal."}))


class RepositorioTest(unittest.TestCase):
    def test_la_lista_de_informes_antiguos_cuadra_con_sus_archivos(self):
        lista = json.loads((R.AUDITORIA / R.ANTIGUAS).read_text(encoding="utf-8"))
        self.assertTrue(lista)
        for informe, d in lista.items():
            for ruta, h in d["archivos"].items():
                self.assertEqual(R.sha256_archivo(R.AUDITORIA / ruta), h, f"{informe}: {ruta} ha cambiado")


if __name__ == "__main__":
    unittest.main()
