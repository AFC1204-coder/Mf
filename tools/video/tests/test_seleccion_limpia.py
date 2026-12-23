"""Nada excluido, desactivado, retirado o sobrante llega al registro ni a la cola; lo dudoso se aparta y no se borra. Sin red."""

from __future__ import annotations

import csv
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from tools.video import cli
from tools.video import cola_youtube as Q
from tools.video import compartir as K
from tools.video import publicados as P
from tools.video import revision as R
from tools.video import seleccion as SEL
from tools.video.tests.test_revision import libro_con

ID1 = "dQw4w9WgXcQ"


def seleccion(ruta: Path, book, **decision) -> Path:
    """Un seleccion.csv en el que cada lección lleva la decisión dada por su id (con «_» por «-»)."""
    with ruta.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=SEL.COLUMNAS)
        w.writeheader()
        for n, le in enumerate(book.lessons, 1):
            w.writerow({"libro_id": book.id, "libro": book.titulo, "n": n, "leccion_id": le.id, "leccion": le.titulo, "propuesta": "sí", "decision": decision.get(le.id.replace("-", "_"), "")})
    return ruta


class RetiradaTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.book = libro_con()

    def elegidas(self, **decision):
        ruta = seleccion(self.dir / "s.csv", self.book, **decision)
        with mock.patch.object(SEL.elegidas, "__defaults__", (ruta,)), mock.patch.object(SEL.retiradas, "__defaults__", (ruta,)):
            return [p.key for p in Q.piezas_elegidas(self.book)], cli.apartadas_por_retirada(self.book, K.plan_libro(self.book, ("presentacion", "recorrido", "libro")).piezas)

    def test_no_y_retirada_no_son_lo_mismo(self):
        """«no»: sin pieza propia. «retirada»: tampoco puede nombrarla la pieza del libro (pasaba con Fooled by Randomness)."""
        con, _ = self.elegidas()
        self.assertEqual(con, ["presentacion", "fondo-02-la-segunda-idea"])
        self.assertEqual(self.elegidas(l_2="no")[0], ["presentacion"])
        quedan, motivos = self.elegidas(l_2="retirada")
        self.assertNotIn("presentacion", quedan)
        self.assertNotIn("fondo-02-la-segunda-idea", quedan)
        self.assertIn("texto de la lección 2", motivos["presentacion"])

    def test_la_idea_del_mapa_de_una_leccion_retirada_tambien_cuenta(self):
        s = K.plan_libro(self.book, ("libro",)).piezas[0].scenes
        with mock.patch.object(SEL, "del_mapa", lambda b: {0: [self.book.mapa["nodos"][0]["etiqueta"]]}):
            self.assertEqual(SEL.con_material_retirado(self.book, s, {1}), ["la idea del mapa de la lección 1"])
            self.assertEqual(SEL.con_material_retirado(self.book, s, {2}), [])


class RegistroLimpioTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.book = libro_con()
        self.slug = self.book.slug
        self.csv, self.indice = self.dir / "publicados.csv", self.dir / "videos.json"
        self.filas = [{"titulo": self.book.titulo, "id": self.book.id}]

    def manifiesto(self, *claves, carpeta="9x16"):
        base = self.dir / "output" / self.slug / "compartir" / carpeta
        base.mkdir(parents=True, exist_ok=True)
        piezas = [{"clave": c, "tipo": c.split("-")[0], "titulo": c, "video": f"{c}/video.mp4", "duracion_s": 60, "estado": "ok"} for c in claves]
        (base / "manifiesto.json").write_text(json.dumps({"libro_id": self.book.id, "piezas": piezas}), encoding="utf-8")

    def actualizar(self, carga=None):
        motivo = cli.motivo_de_no_elegida(self.filas, carga or (lambda fila: self.book))
        return P.actualizar(self.csv, self.indice, self.dir / "output", motivo_de=motivo)

    def registradas(self):
        return {f["pieza"] for f in P.leer_csv(self.csv)}

    def apartadas(self):
        return {k[1]: x["motivo"] for k, x in P.leer_apartadas(self.dir / "publicados-apartadas.csv").items()}

    def test_solo_entran_las_elegidas(self):
        self.manifiesto("presentacion", "fondo-02-la-segunda-idea", "idea-01-la-primera-idea", "fondo-09-una-leccion-que-ya-no-esta")
        self.actualizar()
        self.assertEqual(self.registradas(), {"presentacion", "fondo-02-la-segunda-idea"})
        self.assertIn("«idea» no se publican", self.apartadas()["idea-01-la-primera-idea"])
        self.assertIn("ya no sale de la biblioteca", self.apartadas()["fondo-09-una-leccion-que-ya-no-esta"])

    def test_los_restos_del_registro_se_apartan_y_pueden_volver(self):
        P.escribir_csv(self.csv, [{"libro": self.slug, "pieza": p, "tipo": "fondo", "titulo": "t", "youtube": ""} for p in ("fondo-01-la-primera-idea", "presentacion")] + [{"libro": "un-libro-que-ya-no-esta", "pieza": "presentacion"}])
        self.actualizar()
        self.assertEqual({(f["libro"], f["pieza"]) for f in P.leer_csv(self.csv)}, {(self.slug, "presentacion")})
        self.assertEqual(len(P.leer_apartadas(self.dir / "publicados-apartadas.csv")), 2)
        # Si vuelve a elegirse y se genera, vuelve al registro.
        P.escribir_apartadas(self.dir / "publicados-apartadas.csv", {(self.slug, "fondo-02-la-segunda-idea"): {"libro": self.slug, "pieza": "fondo-02-la-segunda-idea", "motivo": "x"}})
        self.manifiesto("fondo-02-la-segunda-idea")
        self.actualizar()
        self.assertIn("fondo-02-la-segunda-idea", self.registradas())
        self.assertNotIn("fondo-02-la-segunda-idea", self.apartadas())

    def test_un_enlace_no_se_aparta_nunca(self):
        P.escribir_csv(self.csv, [{"libro": self.slug, "pieza": "idea-01-la-primera-idea", "tipo": "idea", "titulo": "t", "youtube": ID1}])
        _, avisos = self.actualizar()
        self.assertEqual(self.registradas(), {"idea-01-la-primera-idea"})
        self.assertTrue(any("decide si se retira" in a for a in avisos))

    def test_sin_red_no_se_aparta_ni_entra_nada(self):
        P.escribir_csv(self.csv, [{"libro": self.slug, "pieza": "idea-01-la-primera-idea", "tipo": "idea", "titulo": "t"}])
        self.manifiesto("presentacion")

        def sin_red(fila):
            raise OSError("sin red")

        _, avisos = self.actualizar(sin_red)
        self.assertEqual(self.registradas(), {"idea-01-la-primera-idea"})
        self.assertTrue(any("se deja como estaba" in a for a in avisos))

    def test_el_duplicado_por_aspecto_es_una_sola_fila(self):
        self.manifiesto("fondo-02-la-segunda-idea")
        self.manifiesto("fondo-02-la-segunda-idea", carpeta="16x9")
        self.actualizar()
        self.assertEqual([f["pieza"] for f in P.leer_csv(self.csv)], ["fondo-02-la-segunda-idea"])

    def test_la_cola_sale_del_plan_de_hoy_y_no_del_disco(self):
        self.manifiesto("idea-01-la-primera-idea", "fondo-09-una-leccion-que-ya-no-esta")
        cola = Q.pendientes(50, consulta=lambda t: self.book, cola=[self.book.titulo], filas=[], retenidas={}, revisa=lambda p, b: R.Veredicto(R.AL_DIA))
        self.assertEqual(cola, [(self.book.titulo, ["presentacion", "fondo-02-la-segunda-idea"])])


if __name__ == "__main__":
    unittest.main()
