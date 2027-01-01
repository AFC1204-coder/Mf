"""El guion de dibujos: la relación que enseña cada frase, siempre con sus palabras."""

import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from tools.video import compartir as K
from tools.video import compartir_frames as CF
from tools.video import escribir_guion as E
from tools.video import guion_visual as G
from tools.video.compartir import Part

TEXTO = "El amor se rompe cuando deja de convenir, mientras que el temor se sostiene por el castigo. De doce casos, acierta dos y nadie sabe por qué."


def _pieza():
    s = K.escena_frase("Explicación", "explica", "", [Part(TEXTO, "leccion.cuerpo")])
    return SimpleNamespace(key="fondo-01-x", scenes=[s])


class GuionVisualTest(unittest.TestCase):
    def _aplica(self, *tramos):
        pieza = _pieza()
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(G, "CARPETA", Path(tmp)):
            (Path(tmp) / "libro.json").write_text(json.dumps({"fondo-01": list(tramos)}), encoding="utf-8")
            self.assertTrue(G.aplicar(pieza, "libro"))
            self.assertFalse(G.aplicar(SimpleNamespace(key="fondo-010-y", scenes=[]), "libro"))  # «fondo-01» no es «fondo-010»
        return pieza.scenes[0]

    CURVAS = {"desde": "El amor", "dibujo": "curvas", "piezas": [{"t": "El amor se rompe", "tono": "mal", "curva": "rompe"}, {"t": "el temor se sostiene", "curva": "constante"}]}

    def test_cada_pieza_sale_cuando_la_voz_la_dice_y_la_frase_sola_no_lleva_dibujo(self):
        s = self._aplica(self.CURVAS, {"desde": "De doce casos", "dibujo": "frase"})
        vistas = CF.estados(s)
        self.assertEqual(vistas[0]["fig_on"], [0])
        encendidas = [(len(v["fig_on"]), bool(v["fig"])) for v in vistas]
        self.assertIn((2, True), encendidas)
        self.assertEqual(encendidas, sorted(encendidas, key=lambda x: (not x[1], x[0])))  # primero una, luego las dos, luego nada
        self.assertTrue(vistas[-1]["limpia"])
        self.assertIsNone(CF.datos_escena("c-frase", vistas[-1]))
        self.assertEqual(CF.datos_escena("c-frase", vistas[0])["pieces"][0]["curva"], "rompe")

    def test_lo_que_no_esta_en_el_texto_es_un_error(self):
        pieza = {"t": "acierta dos", "n": 2, "dicho": "dos", "de": 12, "de_dicho": "doce"}
        otra = {"t": "nadie sabe por qué", "n": 1, "dicho": "nadie"}
        self._aplica({"desde": "De doce", "dibujo": "medida", "piezas": [pieza, otra]})
        malos = [
            {"desde": "No está", "dibujo": "frase"},
            {"desde": "El amor", "dibujo": "nube"},
            {"desde": "El amor", "dibujo": "causa", "piezas": [{"t": "El amor"}]},
            {"desde": "El amor", "dibujo": "causa", "piezas": [{"t": "El amor"}, {"t": "el cariño"}]},
            {"desde": "De doce", "dibujo": "medida", "piezas": [{**pieza, "n": 3, "dicho": "tres"}, otra]},
            {"desde": "De doce", "dibujo": "curvas", "piezas": [{"t": "acierta dos"}]},
            {**self.CURVAS, "luego": [["jamás dicho", 0]]},
        ]
        for malo in malos:
            with self.assertRaises(G.GuionInvalido, msg=str(malo)):
                self._aplica(malo)

    def test_los_guiones_guardados_son_validos(self):
        for ruta in sorted(G.CARPETA.glob("*.json")):
            for clave, tramos in json.loads(ruta.read_text(encoding="utf-8")).items():
                for t in tramos:
                    voz = G._limpias(" ".join(str(p.get(k) or "") for p in t.get("piezas") or [] for k in ("dicho", "de_dicho")))
                    with self.subTest(ruta.name, clave=clave, desde=t["desde"]):
                        G._comprueba(t, voz)


class EscribirGuionTest(unittest.TestCase):
    def _tramos(self, *lineas):
        return E.tramos(_pieza().scenes, list(lineas))

    def test_cada_dibujo_empieza_con_su_pagina_o_su_clausula_y_lo_demas_va_en_texto(self):
        tramos = self._tramos("v: El amor se rompe /mal,rompe | el temor se sostiene /constante", "m: acierta dos /mal,n=2:dos,de=12:doce")
        self.assertEqual([t["dibujo"] for t in tramos if t["dibujo"] != "frase"], ["curvas", "medida"])
        self.assertEqual(tramos[0]["piezas"][0], {"t": "El amor se rompe", "tono": "mal", "curva": "rompe"})
        medida = next(t for t in tramos if t["dibujo"] == "medida")
        self.assertEqual(medida["desde"].split()[:2], ["De", "doce"])
        self.assertEqual(medida["piezas"][0], {"t": "acierta dos", "tono": "mal", "n": 2, "dicho": "dos", "de": 12, "de_dicho": "doce"})

    def test_el_dibujo_no_espera_vacio_mas_de_unas_palabras(self):
        palabras = ("Esto es una frase muy larga que da bastantes vueltas antes de llegar, a la causa y luego al efecto.").split()
        escena = SimpleNamespace(section="Lección", view={"words": palabras, "pages": [(0, len(palabras))]})
        primero, segundo = E.tramos([escena], ["c: la causa | al efecto"])
        self.assertEqual((primero["dibujo"], segundo["dibujo"], segundo["desde"].split()[0]), ("frase", "causa", "a"))

    def test_lo_que_no_se_dice_o_no_en_ese_orden_es_un_error(self):
        for lineas in (["c: El amor | el cariño"], ["k: acierta dos | nadie sabe", "k: El amor | el temor"]):
            with self.assertRaises(G.GuionInvalido):
                self._tramos(*lineas)

    def test_opciones_de_una_pieza(self):
        self.assertEqual(E._pieza("un reloj /ok,i=heart-pulse <<con un reloj"), {"t": "un reloj", "tono": "ok", "icon": "lu-heart-pulse", "en": "con un reloj"})
        self.assertEqual(E._pieza("disponibilidad 24/7"), {"t": "disponibilidad 24/7", "tono": "x"})


class SenalarTest(unittest.TestCase):
    def test_en_un_contraste_lo_descartado_no_le_quita_el_sitio_a_lo_defendido(self):
        piezas = [{"t": "proceso", "tono": "ok"}, {"t": "resultado", "tono": "mute"}]
        self.assertEqual(G._manda({"dibujo": "contraste", "piezas": piezas}, [0, 1]), 0)
        self.assertEqual(G._manda({"dibujo": "contraste", "piezas": piezas}, [1]), 1)
        self.assertEqual(G._manda({"dibujo": "causa", "piezas": piezas}, [0, 1]), 1)
        self.assertEqual(G._manda({"dibujo": "causa", "piezas": piezas}, []), -1)

    def test_es_literal_perdona_lo_que_abre_pero_no_palabras_a_medias(self):
        palabras = "¿Se rompe (frágil) o se adapta a los castigos?".split()
        self.assertTrue(G.es_literal("Se rompe (frágil)", palabras))
        self.assertFalse(G.es_literal("Se rompe frágil", palabras))
        self.assertFalse(G.es_literal("los castigo", palabras))


class SinRellenoTest(unittest.TestCase):
    def test_no_se_dibuja_un_objeto_que_no_es_parte_de_la_idea(self):
        texto = "Un médico escribe un libro sobre la memoria y la atención de sus pacientes."
        def escena():
            return K.escena_frase("Explicación", "explica", "", [Part(texto, "leccion.cuerpo")])
        s = escena()
        K.dibujar_lo_nombrado([s], {"memoria", "atencion"})
        dibujadas = {p["t"] for v in CF.estados(s) for p in (v.get("fig") or {}).get("pieces") or []}
        self.assertLessEqual(dibujadas, {"memoria", "atención"})
        s = escena()
        K.dibujar_lo_nombrado([s], {"libro", "memoria"})  # «libro» habla de quien lo cuenta; y una cosa suelta no se dibuja
        self.assertFalse(any(v.get("fig") or v.get("cosa") for v in CF.estados(s)))


if __name__ == "__main__":
    unittest.main()
