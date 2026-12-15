import tempfile
import unittest
from pathlib import Path

from tools.video import cola_youtube as C


class ColaTest(unittest.TestCase):
    def test_lee_libros_sin_comentarios(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "cola.txt"
            ruta.write_text("# una nota\nDecisive\n\n  Range  \n", encoding="utf-8")
            self.assertEqual(C.libros_en_cola(ruta), ["Decisive", "Range"])
            self.assertEqual(C.libros_en_cola(Path(d) / "no-existe.txt"), [])

    def test_lo_ya_subido_no_esta_pendiente(self):
        todo = C.pendientes(50, cola=["Decisive"], filas=[])
        self.assertTrue(todo and todo[0][1])
        filas = [{"libro": "decisive", "pieza": k, "tipo": "", "titulo": "", "youtube": "abcdefghijk", "guion": ""} for k in todo[0][1]]
        self.assertEqual(C.pendientes(50, cola=["Decisive"], filas=filas), [])
        self.assertEqual(sum(len(c) for _, c in C.pendientes(1, cola=["Decisive"], filas=[])), 1)

    def test_lo_retenido_no_bloquea_la_cola(self):
        todo = C.pendientes(50, cola=["Decisive"], filas=[], retenidas={})[0][1]
        resto = C.pendientes(50, cola=["Decisive"], filas=[], retenidas={("decisive", todo[0]): "la escucha falló"})[0][1]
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
            (Path(d) / "lote").mkdir()
            (Path(d) / "lote" / "how-to-live-or-a-life-of-montaigne-in-one.md.informe.json").write_text("{}", encoding="utf-8")
            cola = ["How to Live, or A Life of Montaigne in One Question", "Un libro sin revisar", "Howard"]
            self.assertEqual(C.sin_revision(cola, Path(d)), ["Un libro sin revisar", "Howard"])


if __name__ == "__main__":
    unittest.main()
