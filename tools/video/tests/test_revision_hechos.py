import json
import tempfile
import unittest
from pathlib import Path

from tools.video import revision_hechos as H
from tools.video import subir_youtube as S


def pieza(*frases, leccion="l1"):
    return {"lesson_id": leccion, "book_id": "b", "scenes": [{"parts": [{"text": "Del libro X.", "origin": "plantilla+titulos"}, *({"text": f, "origin": "leccion.cuerpo"} for f in frases)]}]}


class RevisionHechosTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.lote = Path(self.tmp.name) / "lote"
        self.lote.mkdir()

    def informe(self, *hallazgos, md="# Un libro\n\nEl sol sale por el este. Dos y dos son cuatro.\nLa luna no tiene luz propia.\n"):
        (self.lote / "un-libro.informe.json").write_text(json.dumps({"hallazgos": list(hallazgos)}), encoding="utf-8")
        if md is not None:
            (self.lote / "un-libro.md").write_text(md, encoding="utf-8")

    def corrige(self, *cambios):
        (self.lote / "correcciones-aplicadas.json").write_text(json.dumps(list(cambios)), encoding="utf-8")

    def estado(self, p, **k):
        return H.estado(p, H.revisado("Un libro", ["l1", "l2"], Path(self.tmp.name), **k))

    def test_el_mismo_texto_sigue_vigente(self):
        self.informe()
        self.assertEqual(self.estado(pieza("El sol sale por el este.", "La luna no tiene luz propia."))[0], H.VIGENTE)

    def test_la_leccion_cambiada_tras_el_informe_se_retiene(self):
        self.informe()
        self.assertEqual(self.estado(pieza("El sol sale por el oeste. Dos y dos son cuatro.")), (H.CAMBIADA, ["El sol sale por el oeste."]))

    def test_una_tilde_o_un_signo_cambian_el_texto(self):
        self.informe(md="El médico practicó. La temperatura es de -3,5 grados.\n")
        self.assertEqual(self.estado(pieza("El médico práctico."))[0], H.CAMBIADA)
        self.assertEqual(self.estado(pieza("La temperatura es de 3,5 grados."))[0], H.CAMBIADA)
        self.assertEqual(self.estado(pieza("La temperatura es de −3,5 grados."))[0], H.VIGENTE)

    def test_una_frase_no_se_compone_de_dos_parrafos(self):
        self.informe()
        self.assertEqual(self.estado(pieza("Son cuatro la luna."))[0], H.CAMBIADA)

    def test_las_correcciones_aprobadas_cuentan_solo_en_su_leccion(self):
        self.informe()
        self.corrige({"tabla": "lecciones", "id": "l1", "campo": "cuerpo", "antes": "a", "despues": "Marte es rojo."})
        self.assertEqual(self.estado(pieza("Marte es rojo."))[0], H.VIGENTE)
        self.assertEqual(self.estado(pieza("Marte es rojo.", leccion="l2"))[0], H.CAMBIADA)

    def test_correccion_de_un_trozo_y_de_una_pregunta(self):
        self.informe()
        self.corrige({"tabla": "lecciones", "id": "l1", "campo": "cuerpo", "cambios": [["por el este", "por oriente"]]}, {"tabla": "preguntas", "id": "q1", "campo": "texto", "antes": "a", "ahora": "¿Qué planeta es rojo?"})
        self.assertEqual(self.estado(pieza("El sol sale por oriente."))[0], H.VIGENTE)
        self.assertEqual(self.estado(pieza("El sol sale por el este."))[0], H.CAMBIADA)  # la frase que se retiró
        self.assertEqual(self.estado(pieza("¿Qué planeta es rojo?"), preguntas={"q1": "l1"})[0], H.VIGENTE)

    def test_un_error_que_aun_se_dice_retiene_la_pieza(self):
        self.informe({"severidad": "ERROR", "frase": "La luna no tiene luz propia."}, {"severidad": "DUDA", "frase": "El sol sale por el este."})
        self.assertEqual(self.estado(pieza("La luna no tiene luz propia."))[0], H.CON_ERROR)
        self.assertEqual(self.estado(pieza("El sol sale por el este."))[0], H.VIGENTE)

    def test_sin_informe_o_sin_el_texto_revisado_no_pasa(self):
        self.assertEqual(self.estado(pieza("Algo."))[0], H.SIN_INFORME)
        self.informe(md=None)
        self.assertEqual(self.estado(pieza("Algo."))[0], H.SIN_TEXTO)

    def test_la_subida_compara_el_guion_renderizado(self):
        self.informe()
        for n, p in (("bien", pieza("El sol sale por el este.")), ("mal", pieza("El sol sale por el norte."))):
            (self.lote / f"{n}.json").write_text(json.dumps(p), encoding="utf-8")
        cola = [{"libro": "x", "pieza": n} for n in ("bien", "mal", "falta")]
        pasan, fuera = S.con_hechos_vigentes(cola, lambda f: self.lote / f"{f['pieza']}.json", lambda g: H.revisado("Un libro", ["l1"], Path(self.tmp.name)))
        self.assertEqual([f["pieza"] for f in pasan], ["bien"])
        self.assertEqual([f["pieza"] for f, _ in fuera], ["mal", "falta"])


if __name__ == "__main__":
    unittest.main()
