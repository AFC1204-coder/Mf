"""Una grabación que falla no se lleva por delante la anterior. Sin red: la voz es un tono corto."""

import json
import subprocess
from types import SimpleNamespace

import pytest

from tools.audio import generar_audiolibro as G
from tools.audio import subir_r2 as R2
from tools.video.tests import fixtures as F

VOZ = "voz-de-prueba"


class Voz:
    """Entrega un tono de medio segundo por locución; con `falla`, se cae en la que lo contenga; con `corta`, miente en la duración."""

    def __init__(self, falla="", corta=False):
        self.falla, self.corta = falla, corta

    def synthesize(self, texto, ruta, voz):
        if self.falla and self.falla in texto:
            raise RuntimeError("el servicio de voz no responde")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=d=0.5", str(ruta)], check=True)
        return SimpleNamespace(audio_path=ruta, duration_s=9.0 if self.corta else 0.55)


@pytest.fixture
def sitio(tmp_path, monkeypatch):
    monkeypatch.setattr(G, "INDICE", tmp_path / "audios.json")
    monkeypatch.setattr(G, "SALIDA", tmp_path / "audio")
    monkeypatch.setattr(G, "AUDIO_DIR", tmp_path)
    return tmp_path


def graba(sitio, voz, book=None, voz_nombre=VOZ, **kw):
    return G.generar_libro(book or F.libro(), voz, voz_nombre, G.leer_indice(G.INDICE), salida=G.SALIDA, **kw)


def corregido():
    book = F.libro()
    lec = next(x for x in book.lessons if x.id == "l-1")
    lec.cuerpo = lec.cuerpo.replace("sencilla", "difícil")
    return book


def test_si_falla_se_conserva_lo_anterior_marcado(sitio):
    assert graba(sitio, Voz())["nuevos"] == 3
    antes = G.leer_indice(G.INDICE)["lecciones"]["l-1"]
    mp3 = (G.SALIDA / "l-1.mp3").read_bytes()
    assert graba(sitio, Voz(falla="difícil"), corregido()) == {"nuevos": 0, "sin_cambios": 2, "fallidos": 1}
    ahora = G.leer_indice(G.INDICE)["lecciones"]
    assert ahora["l-1"] == {**antes, "desactualizado": True}  # misma huella de antes: la app ve que el texto no coincide y no la usa
    assert (G.SALIDA / "l-1.mp3").read_bytes() == mp3
    assert "desactualizado" not in ahora["l-2"]
    # Al salir bien, la marca desaparece y el audio es el nuevo.
    assert graba(sitio, Voz(), corregido())["nuevos"] == 1
    assert "desactualizado" not in G.leer_indice(G.INDICE)["lecciones"]["l-1"]


def test_regrabar_lo_mismo_y_fallar_no_lo_marca(sitio):
    graba(sitio, Voz())
    antes = G.leer_indice(G.INDICE)
    assert graba(sitio, Voz(falla="pregunta"), solo={"l-1"})["fallidos"] == 1
    assert G.leer_indice(G.INDICE) == antes  # el texto y la voz son los mismos: sigue valiendo


def test_un_montaje_cortado_no_ocupa_el_sitio_del_bueno(sitio):
    graba(sitio, Voz())
    mp3 = (G.SALIDA / "l-1.mp3").read_bytes()
    assert graba(sitio, Voz(corta=True), solo={"l-1"})["fallidos"] == 1
    assert (G.SALIDA / "l-1.mp3").read_bytes() == mp3
    assert [p.name for p in G.SALIDA.iterdir() if "parcial" in p.name] == []


def test_sin_grabacion_anterior_no_se_inventa_una(sitio):
    assert graba(sitio, Voz(falla="pregunta"))["fallidos"] == 1
    assert "l-1" not in G.leer_indice(G.INDICE)["lecciones"]
    assert not (G.SALIDA / "l-1.mp3").exists()


def test_con_los_audios_fuera_lo_nuevo_espera_a_subirse(sitio, monkeypatch):
    base = "https://pub-" + "0" * 32 + ".r2.dev/"
    graba(sitio, Voz())
    G.anotar(None, None, base=base)
    viejo = G.leer_indice(G.INDICE)["lecciones"]["l-1"]
    assert graba(sitio, Voz(), corregido())["nuevos"] == 1
    indice = G.leer_indice(G.INDICE)
    assert indice["lecciones"]["l-1"] == viejo  # allí sigue la grabación vieja
    nuevo = indice["por_subir"]["l-1"]
    assert nuevo["h"] != viejo["h"]
    assert graba(sitio, Voz(falla="a"), corregido()) == {"nuevos": 0, "sin_cambios": 3, "fallidos": 0}  # no se repite
    # Un fallo posterior marca la vieja y no pierde la que espera.
    G.marcar_desactualizado("l-1")
    assert G.leer_indice(G.INDICE)["por_subir"]["l-1"] == nuevo
    # Al subirla pasa a ser la buena.
    arriba = {}
    monkeypatch.setattr(R2, "en_cubo", lambda *a: {})
    monkeypatch.setattr(R2, "subir", lambda c, b, nombre, datos: arriba.update({nombre: datos}))
    assert R2.main(["--cuenta", "c", "--cubo", "b", "--base", base]) == 0
    indice = json.loads(G.INDICE.read_text(encoding="utf-8"))
    assert indice["lecciones"]["l-1"] == nuevo and "por_subir" not in indice
    assert arriba["l-1.mp3"] == (G.SALIDA / "l-1.mp3").read_bytes()
