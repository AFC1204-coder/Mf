import json
import tempfile
import unittest
from pathlib import Path

from tools.video import cola_youtube as C
from tools.video import guion_para_revision as G
from tools.video import revision as R
from tools.video.tests import fixtures as F
from tools.video.tests.test_revision import libro_con


AL_DIA = lambda p, b: R.Veredicto(R.AL_DIA)  # noqa: E731 (aquí se prueba la cola, no la revisión)


class ColaTest(unittest.TestCase):
    def test_lee_libros_sin_comentarios(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "cola.txt"
            ruta.write_text("# una nota\nDecisive\n\n  Range  \n", encoding="utf-8")
            self.assertEqual(C.libros_en_cola(ruta), ["Decisive", "Range"])
            self.assertEqual(C.libros_en_cola(Path(d) / "no-existe.txt"), [])

    def test_lo_ya_subido_no_esta_pendiente(self):
        todo = C.pendientes(50, cola=["Decisive"], revisa=AL_DIA, filas=[])
        self.assertTrue(todo and todo[0][1])
        filas = [{"libro": "decisive", "pieza": k, "tipo": "", "titulo": "", "youtube": "abcdefghijk", "guion": ""} for k in todo[0][1]]
        self.assertEqual(C.pendientes(50, cola=["Decisive"], revisa=AL_DIA, filas=filas), [])
        self.assertEqual(sum(len(c) for _, c in C.pendientes(1, cola=["Decisive"], revisa=AL_DIA, filas=[])), 1)

    def test_lo_retenido_no_bloquea_la_cola(self):
        todo = C.pendientes(50, cola=["Decisive"], revisa=AL_DIA, filas=[], retenidas={})[0][1]
        resto = C.pendientes(50, cola=["Decisive"], revisa=AL_DIA, filas=[], retenidas={("decisive", todo[0]): "la escucha falló"})[0][1]
        self.assertEqual(resto, todo[1:])
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "retenidas.csv"
            self.assertEqual(C.leer_retenidas(ruta), {})
            C.escribir_retenidas({("decisive", "fondo-01"): "la escucha falló, con comas"}, ruta)
            self.assertEqual(C.leer_retenidas(ruta), {("decisive", "fondo-01"): "la escucha falló, con comas"})

    def test_ningun_libro_entra_en_la_cola_sin_revision_de_hechos(self):
        self.assertEqual(C.sin_revision(), [], "libros en cola_youtube.txt sin informe en docs/auditoria (REVISION-HECHOS.md)")

    def test_detecta_el_libro_sin_informe(self):
        with tempfile.TemporaryDirectory() as d:
            lote = Path(d) / "lote"
            book = F.libro()
            self.assertEqual(C.sin_revision([book.titulo], Path(d)), [book.titulo])
            G.escribir(book, lote)
            guion = json.loads((lote / "el-libro-de-prueba.guion.json").read_text(encoding="utf-8"))
            informe = lote / "el-libro-de-prueba.informe.json"
            for malo in ("", "{}", json.dumps({"libro": book.titulo, "comprobado": "todo", "hallazgos": []})):  # vacío, sin contenido o sin huella
                informe.write_text(malo, encoding="utf-8")
                self.assertEqual(C.sin_revision([book.titulo], Path(d)), [book.titulo], malo)
            informe.write_text(json.dumps({"libro": book.titulo, "huella_guion": guion["huella_guion"], "comprobado": "todo", "hallazgos": []}), encoding="utf-8")
            self.assertEqual(C.sin_revision([book.titulo, "Un libro sin revisar", "El libro", "El lib"], Path(d)), ["Un libro sin revisar", "El lib"])

    def test_lo_que_no_esta_revisado_se_aparta_y_no_bloquea(self):
        book = libro_con()
        claves = [p.key for p in C.piezas_elegidas(book)]
        self.assertGreater(len(claves), 1)
        apartadas = []
        revisa = lambda p, b: R.Veredicto(R.AL_DIA) if p.key != claves[0] else R.Veredicto(R.TEXTO_CAMBIADO, "1 frase sin revisar")  # noqa: E731
        todo = C.pendientes(50, consulta=lambda t: book, cola=[book.titulo], filas=[], retenidas={}, revisa=revisa, apartadas=apartadas)
        self.assertEqual(todo, [(book.titulo, claves[1:])])
        self.assertEqual([(a[1], a[2].split(":")[0]) for a in apartadas], [(claves[0], "texto cambiado")])


if __name__ == "__main__":
    unittest.main()
