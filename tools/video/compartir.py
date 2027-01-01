"""Piezas compartibles: el mismo corpus, contado para verse fuera de la web.

El formato «clase» es una serie: numeración, índice, «venimos de…». Una pieza compartible es lo
contrario: **una sola idea que se entiende sin haber visto nada más**. Cuatro tipos, todos
montados automáticamente con campos del corpus:

    idea       gancho (la idea, en frío) → crédito → el esquema pieza a pieza → el matiz → marca
    pregunta   una pregunta → 3 s para pensar → la respuesta y su porqué → crédito → el matiz → marca
    practica   qué probar → la idea que hay detrás → crédito → el matiz → marca
    libro      el libro en una frase → sus ideas centrales (el mapa) → la frase que las une → marca

Tres reglas propias de este formato (las del generador siguen valiendo: la voz solo dice corpus):

1. **Todo lo que se oye se ve**, en grande y a la vez que se dice (texto cinético por ráfagas de
   2-4 palabras). No hay barra de subtítulos aparte: la pantalla *es* el subtítulo, así que la
   pieza se entiende sin sonido.
2. **Toda pieza de una lección lleva su matiz y su crédito.** La idea sin su límite exagera; el
   libro y el autor acompañan en el pie desde el primer fotograma y se dicen una vez.
3. **Nada ancla a la web.** Ni «lección 3 de 8», ni «la anterior», ni «en la app». Las fórmulas
   que el guion añade están todas en `FORMULAS` y el control de calidad rechaza cualquier otra.
"""

from __future__ import annotations

import hashlib
import os
import json
import itertools
import re
from pathlib import Path
from dataclasses import dataclass, field
from typing import Any

from . import guia as G
from . import imagenes_libres as IM
from . import text as T
from .corpus import Book, Lesson, Question
from .scriptwriter import Beat, Episode, Part, Scene

COMPARTIR_VERSION = 9

TIPOS = ("idea", "pregunta", "practica", "caso", "libro", "fondo", "recorrido", "presentacion")
ASPECTOS = {"9:16": (1080, 1920), "1:1": (1080, 1080), "16:9": (1920, 1080)}

# La voz de las piezas (motor Edge, gratuito): la que el dueño del proyecto eligió de oído entre once, sin tocarle
# ritmo ni tono. Es multilingüe: pronuncia bien los títulos en inglés; su acento en español no es peninsular.
VOZ_EDGE = "en-AU-WilliamMultilingualNeural"  # elegida de oído en diciembre de 2026, cuando Edge TTS retiró fr-FR-RemyMultilingualNeural (la del audiolibro)
RITMO_EDGE, TONO_EDGE = "+0%", "+0Hz"
FACTOR_VOZ = 0.87  # lo que tarda esa voz respecto a la que sirvió para ajustar `segundos_locucion` (la misma locución: 34,5 s frente a 39,8 s)

# Fórmulas fijas: lo ÚNICO que la voz dice sin venir del corpus. `lint_pieza` rechaza cualquier otra.
FORMULAS = {
    "credito": "Del libro {libro}, de {autor}.",
    "credito_sin_autor": "Del libro {libro}.",
    "figura": "En una imagen: {titulo}.",
    "matiz": "El matiz.",
    "respuesta": "La respuesta:",
    "idea_detras": "La idea detrás.",
    "libro": "{libro}, de {autor}, en {n} ideas.",
    "libro_sin_autor": "{libro}, en {n} ideas.",
    "une": "Y la idea que las une.",
    "cta": "Más ideas como esta, en Mente Fría.",
    "cta_libro": "Cada idea, con su matiz, en Mente Fría.",
}

# Rótulos fijos de pantalla (no se leen). Son etiquetas de formato, nunca contenido.
ROTULOS = {
    "idea": "UNA IDEA",
    "pregunta": "¿LO SABRÍAS?",
    "practica": "PRUÉBALO",
    "caso": "UN CASO",
    "libro": "UN LIBRO EN {n} IDEAS",
    "matiz": "EL MATIZ",
    "pensar": "PIÉNSALO",
    "respuesta": "LA RESPUESTA",
    "idea_detras": "LA IDEA DETRÁS",
    "figura": "EN UNA IMAGEN",
    "explica": "LA EXPLICACIÓN",
    "fondo": "A FONDO",
    "credito": "DEL LIBRO",
    "libro_frase": "EL LIBRO EN UNA FRASE",
    "une": "LA IDEA QUE LAS UNE",
    "marca": "MENTE FRÍA",
    "lema": "Biblioteca de ideas",
    "seguir": "Sigue para más ideas con su matiz",
    "recuerda": "QUÉDATE CON ESTO",
    "conexion": "CONECTA CON",
    "comprueba": "COMPRUÉBALO",
    "recorrido": "EL LIBRO, IDEA A IDEA",
    "presentacion": "EL LIBRO, IDEA A IDEA",
    "de_que_va": "DE QUÉ VA",
    "detalle": "MÁS A FONDO",
    "comprueba2": "OTRA COMPROBACIÓN",
    "ambitos": "DÓNDE SE APLICA",
    "predice": "ANTES DE EMPEZAR",
    "resuelve": "LO QUE PREGUNTÁBAMOS",
    "repaso": "REPASO",
    "indice": "EN ESTE VÍDEO",
    "tramo_caso": "Un caso",
    "tramo_idea": "La idea",
    "tramo_pregunta": "Una pregunta",
    "tramo_explica": "La explicación",
    "tramo_esquema": "El esquema",
    "tramo_detalle": "Más a fondo",
    "tramo_conexion": "Otros autores",
    "tramo_matiz": "El matiz",
    "tramo_practica": "Qué probar",
}

# La pieza «a fondo» pregunta antes de explicar, enseña el índice del vídeo junto al crédito y repasa el esquema antes
# del cierre (aprobado por el dueño en diciembre de 2026). MF_FONDO_V2=0 la deja como era, para comparar.
FONDO_V2 = os.environ.get("MF_FONDO_V2") != "0"
# Abrir con el caso o la anécdota que la lección cuenta, cuando lo hay (MF_FONDO_GANCHO=0 lo apaga), y leer las
# preguntas y el matiz con una segunda voz (MF_FONDO_VOZ2=0 lo apaga).
FONDO_GANCHO = os.environ.get("MF_FONDO_GANCHO") != "0"
FONDO_VOZ2 = os.environ.get("MF_FONDO_VOZ2") != "0"
VOZ_EDGE_2 = os.environ.get("MF_VOZ2") or "en-US-AvaMultilingualNeural"
GANCHO_PALABRAS = 90  # un caso más largo retrasa demasiado la idea
# Cómo se llama cada tramo en el índice (rótulos de formato, no contenido; no se leen).
TRAMOS = {seccion: ROTULOS[clave] for seccion, clave in (("Caso", "tramo_caso"), ("Idea", "tramo_idea"), ("Pregunta", "tramo_pregunta"), ("Explicación", "tramo_explica"),
          ("Esquema", "tramo_esquema"), ("Ampliación", "tramo_detalle"), ("Conexiones", "tramo_conexion"), ("Matiz", "tramo_matiz"), ("Práctica", "tramo_practica"))}

# Iconos (los 18 de la biblioteca, `lib/mapa.js`). Señalan **qué tipo de momento o de figura** es, igual que los
# rótulos: nunca qué significa el contenido. Asignar un icono a un concepto sería interpretarlo; aquí no se hace.
ICONOS = {
    "idea": "bombilla", "pregunta": "pregunta", "explica": "lupa", "matiz": "escudo", "practica": "diana",
    "caso": "ojo", "respuesta": "llave", "credito": "libro", "pensar": "reloj", "conexion": "red", "nombres": "grupo",
    "enumera": "camino", "ambitos": "brujula",
    # por la forma de la figura
    "contraste": "balanza", "cadena": "camino", "ciclo": "ciclo", "radial": "red", "matriz": "brujula",
    "espectro": "grafico", "cifra": "grafico", "iceberg": "lupa", "silueta": "red",
}

# Iconos por concepto: SOLO los que una persona ha aprobado en `tools/video/iconos/<libro>.json`. Qué icono va con
# qué pieza de un esquema es una interpretación, así que no la decide el generador: se propone en ese archivo
# (`"aprobado": false`) y no sale en ningún vídeo hasta que alguien lo revisa y lo pone a true.
ICONOS_DIR = Path(__file__).resolve().parent / "iconos"
ICONOS_BIBLIOTECA = frozenset(
    "bombilla diana ojo balanza dado ciclo red reloj escudo brujula libro grupo grafico pregunta bandera lupa llave camino".split()
)


def _iconos_lucide() -> frozenset[str]:
    """Los iconos de Lucide incorporados (`assets/iconos-lucide.js`, licencia ISC), con su prefijo: «lu-brain»."""
    try:
        texto = (Path(__file__).resolve().parent / "assets" / "iconos-lucide.js").read_text(encoding="utf-8")
        return frozenset(f"lu-{n}" for n in json.loads(texto[texto.index("{") : texto.rindex("}") + 1]))
    except (OSError, ValueError):
        return frozenset()


ICONOS_LUCIDE = _iconos_lucide()
ICONOS_VALIDOS = ICONOS_BIBLIOTECA | ICONOS_LUCIDE  # lo que puede proponerse para una pieza de esquema
_iconos_cache: dict[tuple[str, str], str] | None = None


def iconos_de_piezas(recargar: bool = False) -> dict[tuple[str, str], str]:
    """(id de lección, rótulo de la pieza) → icono aprobado. Con ICONOS_PROPUESTOS=1 entran también los propuestos
    (para previsualizarlos antes de aprobarlos). Un icono que no sea de la biblioteca se ignora."""
    global _iconos_cache
    if _iconos_cache is None or recargar:
        ver_propuestos = os.getenv("ICONOS_PROPUESTOS", "") not in ("", "0")
        tabla: dict[tuple[str, str], str] = {}
        for archivo in sorted(ICONOS_DIR.glob("*.json")) if ICONOS_DIR.is_dir() else []:
            try:
                datos = json.loads(archivo.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            for e in datos.get("piezas") or []:
                if not isinstance(e, dict) or e.get("icono") not in ICONOS_VALIDOS:
                    continue
                if e.get("aprobado") is True or ver_propuestos:
                    tabla[(str(e.get("leccion_id")), T.clean(e.get("pieza")))] = e["icono"]
        _iconos_cache = tabla
    return _iconos_cache


ICONOS_PALABRAS = Path(__file__).with_name("iconos_palabras.json")
_palabras_cache: dict[str, Any] | None = None


def iconos_de_palabras(recargar: bool = False) -> dict[str, Any]:
    """El diccionario de lo que la voz nombra: `palabras` y `rotulos` → icono, y `salvo`, las expresiones hechas que no cuentan.
    Vacío mientras una persona no lo apruebe entero; con ICONOS_PROPUESTOS=1 se previsualiza."""
    global _palabras_cache
    if _palabras_cache is None or recargar:
        try:
            datos = json.loads(ICONOS_PALABRAS.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            datos = {}
        vale = datos.get("aprobado") is True or os.getenv("ICONOS_PROPUESTOS", "") not in ("", "0")
        tabla = {k: {w: i for w, i in (datos.get(k) or {}).items() if vale and i in ICONOS_VALIDOS} for k in ("palabras", "rotulos")}
        _palabras_cache = {**tabla, "salvo": [str(x).split() for x in datos.get("salvo") or []]}
    return _palabras_cache


# Prefijos fijos de los textos de publicación (título y descripción). Como las fórmulas: declarados y comprobados.
PREFIJOS_PUB = ("El matiz: ", "La respuesta: ", "La idea detrás: ", "Pruébalo: ", "Un caso: ", "A fondo: ", "Idea a idea: ")

# Presupuestos (palabras). El texto en pantalla va por páginas, y una página es una frase: entera si no pasa de PAGINA.
PAGINA = 22
EN_PANTALLA = 42  # texto más rótulos del esquema que lo acompaña; el texto entra poco a poco, así que nunca se lee todo de golpe
PAGINA_MIN = 18
GRUPO_FRASES = 16  # frases cortas y seguidas que caben juntas en una página, cada una en su línea
RAFAGA = 7
LIMPIA_S = 0.2  # cuánto antes de la frase nueva se retira la anterior: nunca se ven dos mezcladas
RECUERDA_PALABRAS = 40  # el mensaje de cierre: la idea entera en el 99 % de los casos
PORTADA_PALABRAS = 30  # la miniatura: la frase entera casi siempre
GIRO_PAGINA = 24
MATIZ_PALABRAS = 38
MATIZ_CORTO = 26
MATIZ_ENTERO = 70  # sin prisa por acabar en 60 s, el matiz va entero casi siempre
EXPLICA_PALABRAS = 150  # la explicación de la pieza «idea»: los primeros párrafos del cuerpo, enteros, hasta aquí
CASO_PARRAFO = 120  # el párrafo del caso que la pieza «idea» añade a su explicación, entero, hasta aquí
EXPLICACION_LARGA = 60  # el porqué de la respuesta, en la pieza «pregunta» sin prisa
FIGURA_FONDO = 140  # en la pieza «a fondo» la voz lee el esquema entero casi siempre
FIGURA_PALABRAS = 60  # la voz lee la tarjeta entera hasta aquí: con voz real, una tarjeta muda es aire muerto
PAUSA_TARJETA_MAX = 1.4  # lo que se deja, como mucho, para terminar de leer una tarjeta que la voz no lee entera
PRACTICA_PALABRAS = 60
ARRANQUE_PALABRAS = 36
PRACTICA_MAX_FRASE = 75
EXPLICACION_PALABRAS = 35
PAUSA_PENSAR_S = 3.0
LECTURA_PPS = 3.6  # palabras por segundo leyendo en silencio una tarjeta

# Duración que se intenta no pasar SOLO en la versión breve (`breve=True`, `--breve`). Nunca cortando frases: se lee
# menos del esquema en voz alta (sigue entero en pantalla), se deja el matiz en su primera frase o se acorta la
# práctica por frases enteras. Por defecto la pieza dura lo que su explicación pida: explicar bien va antes que los 60 s.
OBJETIVO_S = 60.0
PRACTICA_BREVE = 40

# Duración razonable de cada tipo (segundos estimados): fuera de ahí, aviso.
LIMITES = {"idea": (22, 210), "pregunta": (20, 90), "practica": (22, 90), "caso": (20, 150), "libro": (22, 90), "fondo": (75, 480), "recorrido": (40, 420), "presentacion": (45, 480)}

# Texto que solo tiene sentido dentro de la web (o delante de las opciones de un test).
ANCLA_WEB = re.compile(
    r"\blecci[oó]n(es)?\b|cap[ií]tulo anterior|como vimos|hemos visto|\bapp\b|en la web|esta ficha|este resumen|\bm[oó]dulo\b"
    r"|seg[uú]n el texto|seg[uú]n lo visto|el pasaje|el fragmento|(en|del) (el |este )?cap[ií]tulo|cap[ií]tulo \d",
    re.IGNORECASE,
)
# Lo que solo se entiende dentro de la serie de la web. «La lección es que…» o «en el capítulo 3» se entienden fuera;
# «como vimos» o «la lección anterior», no: la explicación del cuerpo se detiene antes del párrafo que lo diga.
ANCLA_SERIE = re.compile(
    r"como vimos|hemos visto|ya vimos|veremos|cap[ií]tulo anterior|\bapp\b|en la web|esta ficha|este resumen|\bm[oó]dulo\b"
    r"|lecci[oó]n(es)? (anterior|siguiente|previa|pasada)|(anterior|siguiente|pr[oó]xima|[uú]ltima|primera|segunda|tercera) lecci[oó]n|(otras|dem[aá]s|pr[oó]ximas|siguientes) lecciones",
    re.IGNORECASE,
)
ALUDE_OPCIONES = re.compile(
    r"\bopci[oó]n\b|\bopciones\b|distractor|las dem[aá]s|las otras|los otros|el resto|\balternativas?\b|\blecci[oó]n\b|el texto|anteriores",
    re.IGNORECASE,
)
# Preguntas cuya respuesta correcta es una afirmación FALSA («¿cuál es falsa?», «todas EXCEPTO…») o que dependen de
# la lista («¿cuál de las siguientes…?»): sin las opciones delante, la «respuesta» sería un error bien rotulado.
PREGUNTA_INVERSA = re.compile(
    r"\b(?:fals[ao]s?|incorrect[ao]s?|err[oó]ne[ao]s?|excepto|equivocad[ao]s?|siguientes|mito)\b|\bcu[aá]l(?:es)?\s+(?:de\s+[^?]{0,50})?no\b",
    re.IGNORECASE,
)
_NO_MAYUSCULAS = re.compile(r"\bNO\b")
# Una salvedad de seguridad no se recorta nunca: si la lección la trae, la pieza también.
SALVEDAD = re.compile(
    r"no sustituye|no reemplaza|profesional(es)? (sanitari|de la salud|m[eé]dic|cualificad)|consulta (con|a) (un|tu|su)|"
    r"consejo (m[eé]dico|financiero|legal|personalizado)|asesor(a|amiento)? (financier|m[eé]dic|legal|profesional)|"
    r"atenci[oó]n m[eé]dica|tu m[eé]dico|un m[eé]dico|no es (un )?(consejo|diagn[oó]stico|tratamiento)",
    re.IGNORECASE,
)
# Arranques que hablan del libro en vez de decir algo («Newport dedica una sección…»): no sirven de gancho.
ARRANQUE_META = re.compile(
    r"^(?:(?:el|la|este|esta) (?:libro|autor|autora|cap[ií]tulo|secci[oó]n|obra|ensayo)|[A-ZÁÉÍÓÚÑ][\wáéíóúüñ'’-]+(?: [A-ZÁÉÍÓÚÑ][\wáéíóúüñ'’-]+)?)"
    r" (?:dedica|articula|presenta|desarrolla|aborda|introduce|cierra|abre|comienza|empieza|documenta|termina|concluye|ofrece|propone una|analiza|examina|explora|describe)\b"
    r"|^una de las (?:contribuciones|ideas|secciones|aportaciones|partes|claves)\b|^para entender\b|^en est[ea] (?:cap[ií]tulo|secci[oó]n|parte)\b"
    # «El capítulo más provocador del libro es el que X dedica a…», «Uno de los conceptos más potentes de X es…»,
    # «Esta lección plantea…»: habla del libro o de la lección, no dice todavía la idea.
    r"|^un[oa] de l[oa]s (?:cap[ií]tulos|argumentos|conceptos|lecciones|pasajes|temas)\b|^(?:el|los|un) cap[ií]tulos?\b|^seg[uú]n (?:esta|la) lecci[oó]n\b"
    r"|^(?:la|esta) lecci[oó]n\b|^el (?:primer|segundo|tercer|[uú]ltimo) (?:paso|cap[ií]tulo|bloque)\b",
    re.IGNORECASE,
)
# Cómo introduce el corpus un caso concreto. Solo estos arranques explícitos: no se adivina qué es un ejemplo.
ARRANQUE_CASO = re.compile(
    r"^(?:por ejemplo|un ejemplo|imagina|imagine|piensa en|pensemos en|supongamos|supón|considera el caso|el caso de|"
    r"el ejemplo (?:clásico|más)|en un experimento|en un estudio|en el experimento|un experimento)\b",
    re.IGNORECASE,
)
CASO_PALABRAS = 45
_INGLES = re.compile(r"\b(the|of|and|is|to|that|in|with|for|not|you|it|are|was|this|have)\b", re.IGNORECASE)

# Etiquetas de publicación por eje (fijas y declaradas; el resto sale del libro y del autor).
ETIQUETAS_EJE = {
    "Psicología y Conducta": ["psicología", "comportamiento"],
    "Pensamiento y Civilización": ["filosofía", "historia"],
    "Economía y Mercados": ["economía", "finanzas"],
    "Neurociencia y Biología": ["neurociencia", "ciencia"],
    "Desarrollo Humano": ["desarrollopersonal", "aprendizaje"],
}


@dataclass
class Pieza(Episode):
    """Una pieza compartible. Es un `Episode` (se renderiza igual) con lo que hace falta para publicarla."""

    tipo: str = "idea"
    leccion_n: int = 0  # posición de la lección en el libro (solo para ordenar y nombrar; no sale en el vídeo)
    gancho: str = ""  # lo primero que se ve y se oye
    gancho_origen: str = ""
    arco: str = ""  # completo | sin_esquema | esquema_primero (idea) · vacío en los demás tipos
    titulo_pub: str = ""
    descripcion_pub: str = ""
    etiquetas_pub: list[str] = field(default_factory=list)
    portada: dict[str, Any] = field(default_factory=dict)  # vista de la miniatura

    def to_dict(self) -> dict[str, Any]:
        d = super().to_dict()
        d["compartir_version"] = COMPARTIR_VERSION
        return d

    @property
    def estimated_seconds(self) -> float:
        """Duración estimada con el modelo ajustado a la voz real (ver `segundos_locucion`)."""
        total = 0.0
        for s in self.scenes:
            total += (segundos_locucion(s.narration) if s.narration else s.hold_s) + s.pause_after_s
        return round(total + 0.15, 1)


@dataclass
class Omitida:
    """Una pieza que no sale, y por qué (para el manifiesto: nada desaparece en silencio)."""

    tipo: str
    leccion_n: int
    titulo: str
    motivo: str


def segundos_locucion(texto: str) -> float:
    """Lo que tarda la voz en decir un texto, con el silencio final ya recortado.

    Ajustado sobre 43 locuciones reales de Edge (es-ES-AlvaroNeural, -8 %): letras, finales de frase y
    comas explican la duración con un 6,5 % de error medio. Contar solo palabras se quedaba hasta un 40 %
    corto en las piezas con muchas frases breves (el mapa de un libro, las piezas de un esquema).
    """
    tokens = T.for_speech(texto).split()
    letras = sum(len(t.strip(".,;:«»\"()¿?¡!—–")) for t in tokens)
    finales = sum(1 for t in tokens if re.search(r"[.!?…:][\"»”)]*$", t))
    comas = sum(1 for t in tokens if re.search(r"[,;][\"»”)]*$", t))
    return max(0.6, FACTOR_VOZ * (0.0638 * letras + 0.7358 * finales + 0.3309 * comas - 0.0678))


# ───────────────────────── selección de texto (siempre literal) ─────────────────────────

def titulo_corto(titulo: str) -> str:
    """El título como se cita de palabra: sin subtítulo ni paréntesis. Siempre un prefijo literal."""
    t = T.clean(titulo)
    for sep in (": ", " — ", " – ", " ("):
        pos = t.find(sep)
        if pos > 0:
            base = t[:pos].strip()
            if T.n_words(base) >= 2 or len(base) >= 8:
                return base
    return t


def parece_ingles(texto: str) -> bool:
    palabras = texto.split()
    return len(_INGLES.findall(texto)) >= max(3, len(palabras) * 0.18)


def hilo(lesson: Lesson) -> tuple[str, str]:
    """La idea de la lección en una frase y de qué campo sale.

    idea clave → idea redactada por la app (`cita_memorable`, que NO es una cita y nunca se entrecomilla)
    → arranque del cuerpo. Se salta lo que esté en otro idioma: una voz en español no debe leerlo.
    """
    candidatas: list[tuple[str, str]] = []
    for campo in ("idea_clave", "cita_memorable"):
        texto = T.clean(getattr(lesson, campo))
        if texto and not parece_ingles(texto):
            candidatas.append((texto, campo))
    frases = T.split_sentences(lesson.cuerpo.split("\n\n")[0] if lesson.cuerpo else "")
    if frases:
        # Sin idea redactada, el arranque del cuerpo: las primeras frases enteras (una sola suele ser solo el planteamiento).
        candidatas.append((T.take_sentences(" ".join(frases), ARRANQUE_PALABRAS), "cuerpo"))
    if not candidatas:
        return T.clean(lesson.titulo), "titulo"
    # Mejor una que no hable de «la lección»: la pieza se ve sin la lección delante.
    return next((c for c in candidatas if not ANCLA_WEB.search(c[0])), candidatas[0])


def arranque_literal(texto: str, max_words: int) -> str:
    """El texto entero si cabe; si no, su arranque hasta un límite de cláusula, con «…». Siempre un prefijo literal."""
    t = T.clean(texto)
    if T.n_words(t) <= max_words:
        return t
    corto = T.shorten_clause(t, max_words)
    if not t.startswith(corto.rstrip("…")):  # shorten_clause cerró una comilla o quitó un paréntesis
        corto = " ".join(t.split()[:max_words]).rstrip(" ,;:—–(") + "…"
    return corto


def tema(lesson: Lesson) -> str:
    """El tema de la pieza: el título de la lección hasta los dos puntos (rótulo, no se lee)."""
    return arranque_literal(titulo_corto(lesson.titulo), 9)


def matiz_partes(lesson: Lesson, max_words: int = MATIZ_PALABRAS) -> list[Part]:
    """El matiz por frases enteras desde el principio, más cualquier salvedad de seguridad que quedara fuera."""
    frases = T.split_sentences(lesson.autocorreccion)
    if not frases:
        return []
    cabeza = T.take_sentences(lesson.autocorreccion, max_words)
    n_cabeza = len(T.split_sentences(cabeza))
    partes = [Part(cabeza, "leccion.autocorreccion")]
    for f in frases[n_cabeza:]:
        if SALVEDAD.search(f):
            partes.append(Part(f, "leccion.autocorreccion"))
    return partes


def practica_partes(lesson: Lesson, max_words: int = PRACTICA_PALABRAS) -> list[Part]:
    """La aplicación práctica: entera si cabe; si no, sus primeras frases y sus salvedades. [] si no hay pieza."""
    frases = T.split_sentences(lesson.aplicacion_practica)
    if not frases or T.n_words(frases[0]) > PRACTICA_MAX_FRASE or parece_ingles(frases[0]):
        return []
    cabeza = T.take_sentences(lesson.aplicacion_practica, max_words)
    n_cabeza = len(T.split_sentences(cabeza))
    partes = [Part(cabeza, "leccion.aplicacion_practica")]
    for f in frases[n_cabeza:]:
        if SALVEDAD.search(f):
            partes.append(Part(f, "leccion.aplicacion_practica"))
    return partes


def caso_partes(lesson: Lesson, max_words: int = CASO_PALABRAS) -> list[Part]:
    """El caso concreto que la propia lección cuenta: la frase que lo introduce («Un ejemplo:», «Imagina que…»)
    y las que la siguen en su párrafo, enteras, mientras quepan. [] si la lección no trae uno."""
    for parrafo in T.paragraphs(lesson.cuerpo):
        frases = T.split_sentences(parrafo)
        for i, f in enumerate(frases):
            if not ARRANQUE_CASO.search(f) or not (8 <= T.n_words(f) <= max_words) or ANCLA_WEB.search(f) or parece_ingles(f):
                continue
            # «Un ejemplo cotidiano ayuda a verlo.» solo lo anuncia: el caso está en lo que sigue, y sin eso no hay pieza.
            anuncia = bool(re.match(r"(?:un|por|el) ejemplo", f, re.IGNORECASE)) and not re.search(r":\s+\S+(?:\s+\S+){5,}", f)
            tope = max_words + 15 if anuncia else max_words
            elegidas, total = [f], T.n_words(f)
            for g in frases[i + 1 :]:
                if total + T.n_words(g) > tope or ANCLA_WEB.search(g):
                    break
                elegidas.append(g)
                total += T.n_words(g)
            if anuncia and len(elegidas) < 2:
                continue
            return [Part(" ".join(elegidas), "leccion.cuerpo")]
    return []


def explicacion_partes(lesson: Lesson, max_words: int | None = EXPLICA_PALABRAS, ya_dicho: tuple[str, ...] = ()) -> list[Part]:
    """La explicación de la lección, tal cual está escrita: su cuerpo **desde el principio y por párrafos enteros**.

    No se eligen frases sueltas ni se salta nada: una frase sacada de en medio puede quedarse sin la salvedad que
    la sigue («Un estudio mostró… Pero no se ha replicado»). El párrafo es la unidad: el primero va siempre y los
    siguientes mientras quepan en `max_words` (None = el cuerpo entero). Cada párrafo es un tramo, con sus propias
    marcas («Fuera del libro:», «Lectura nuestra:»), que dicen de quién es lo que se afirma.

    `ya_dicho` son las frases con que la pieza ya abrió: si son el arranque del cuerpo, no se repiten.
    Se detiene antes de un párrafo que solo se entiende dentro de la serie de la web o que está en otro idioma.
    Las salvedades de seguridad de los párrafos que no entran se añaden siempre.
    """
    parrafos = T.paragraphs(lesson.cuerpo)
    dichas = {T.norm(f).rstrip(".") for d in ya_dicho for f in T.split_sentences(d)}
    partes: list[Part] = []
    total = 0
    fuera: list[str] = []
    for i, parrafo in enumerate(parrafos):
        if fuera:
            fuera.append(parrafo)
            continue
        if ANCLA_SERIE.search(parrafo) or parece_ingles(parrafo):
            fuera.append(parrafo)
            continue
        texto = parrafo
        if i == 0 and dichas:
            frases = T.split_sentences(parrafo)
            n = 0
            while n < len(frases) and T.norm(frases[n]).rstrip(".") in dichas:
                n += 1
            texto = " ".join(frases[n:])
            if not texto:
                continue
        w = T.n_words(texto)
        if max_words is not None and partes and total + w > max_words:
            fuera.append(parrafo)
            continue
        partes.append(Part(texto, "leccion.cuerpo"))
        total += w
    if not partes:
        return []
    for parrafo in fuera:
        for f in T.split_sentences(parrafo):
            if SALVEDAD.search(f) and not ANCLA_SERIE.search(f):
                partes.append(Part(f, "leccion.cuerpo"))
    return partes


def caso_parrafo(lesson: Lesson, ya: list[Part], max_words: int = CASO_PARRAFO) -> Part | None:
    """El párrafo del cuerpo que cuenta un caso y que la explicación no ha llegado a decir.

    Solo vale un párrafo que **empieza** presentándose como caso («Por ejemplo», «Un ejemplo:», «Imagina», «En un
    experimento»…): así se entiende aunque se hayan saltado los párrafos de en medio, y va entero, con las salvedades
    que traiga. No se busca «el mejor ejemplo»: el primero que la lección marca así y cabe. None si no hay.
    """
    dichos = {T.clean(p.text) for p in ya}
    for parrafo in T.paragraphs(lesson.cuerpo)[1:]:
        if parrafo in dichos or any(parrafo.endswith(d) or d in parrafo for d in dichos if len(d) > 40):
            continue
        frases = T.split_sentences(parrafo)
        if not frases or not ARRANQUE_CASO.search(frases[0]):
            continue
        if T.n_words(parrafo) > max_words or len(frases) < 2 or ANCLA_SERIE.search(parrafo) or parece_ingles(parrafo):
            continue
        return Part(parrafo, "leccion.cuerpo")
    return None


def escenas_explicacion(lesson: Lesson, max_words: int | None = EXPLICA_PALABRAS, ya_dicho: tuple[str, ...] = ()) -> list[Scene]:
    """Una escena de texto cinético por párrafo de la explicación: la pausa entre párrafos es la del texto."""
    return [
        escena_frase("Explicación", "explica", ROTULOS["explica"], [parte], tema_txt=tema(lesson), pause_after_s=0.55)
        for parte in explicacion_partes(lesson, max_words, ya_dicho)
    ]


_VACIAS = frozenset("el la los las un una unos unas de del al a en y o que se su sus lo por para con es".split())


def _raiz(palabra: str) -> str:
    for sufijo in ("es", "s"):
        if len(palabra) > 4 and palabra.endswith(sufijo):
            return palabra[: -len(sufijo)]
    return palabra


def _limpias(tokens: list[str]) -> list[str]:
    return [_raiz(T.norm(t).strip(".,;:«»\"'()¿?¡!—–[]")) for t in tokens]


_CLITICO = re.compile(r"(?<=[aei]r)(?:se|lo|la|le|los|las|les|nos|me|te)$|(?<=ndo)(?:se|lo|la|le|los|las|les)$")
_CORTA_VENTANA = re.compile(r"[.;:?!…)\]—–]$|[.;:?!…][»\"”]$")
_ABRE_INCISO = re.compile(r"[(\[—–]")


def _afines(a: str, b: str) -> bool:
    """¿Son la misma palabra en otra forma? («sobrestimado» / «sobrestimaban», «reinvertir» / «reinvertirlo»,
    «creciente» / «crecientes»). Comparten casi todo el arranque; no basta con parecerse («organismo» / «organización»)."""
    if a == b:
        return True
    a, b = _CLITICO.sub("", a), _CLITICO.sub("", b)
    if a == b:
        return True
    corta = min(len(a), len(b))
    c = 0
    while c < corta and a[c] == b[c]:
        c += 1
    return (c >= 5 and c >= 0.72 * max(len(a), len(b))) or (c >= 4 and c >= corta - 1 and abs(len(a) - len(b)) <= 2)


def _nombra_estricto(buscadas: list[str], limpias: list[str]) -> int | None:
    for i, w in enumerate(limpias):
        if w != buscadas[0]:
            continue
        k = i
        for b in buscadas[1:]:
            k = next((j for j in range(k + 1, min(k + 4, len(limpias))) if limpias[j] == b), -1)
            if k < 0:
                break
        else:
            return i
    return None


def donde_nombra(titulo: str, tokens: list[str]) -> int | None:
    """En qué palabra de `tokens` se nombra el rótulo `titulo`. None si no se nombra. No interpreta.

    Dos reglas, de la más segura a la más amplia:
      1. Las palabras con contenido del rótulo, en su orden y casi seguidas («marco estrecho» en «el marco estrecho»).
      2. Solo si el rótulo tiene **dos o más** palabras con contenido: todas ellas, en cualquier orden y en otra forma
         de la misma palabra, dentro de un tramo corto que no cruza un punto, dos puntos, paréntesis ni raya
         («Control sobrestimado» en «sobrestimaban su control»; «Reinvertir en el negocio» en «reinvertirlo en el negocio»).
         Ninguna palabra del rótulo puede faltar, y con palabras de una o dos letras («X causa Y») el orden se respeta.

    Un rótulo de una sola palabra solo casa por la regla 1: con la 2, «El plan» encendía «plano» y «Lo que funciona»,
    «la función» (6 errores en 100 coincidencias revisadas a mano; con el límite, ninguno de esos seis).
    """
    crudas = [T.norm(t).strip(".,;:«»\"'()¿?¡!—–[]") for t in titulo.split()]
    con_contenido = [w for w in crudas if w and w not in _VACIAS]
    if not con_contenido:
        return None
    estricto = _nombra_estricto([_raiz(w) for w in con_contenido], _limpias(tokens))
    if estricto is not None or len(con_contenido) < 2:
        return estricto
    llanas = [T.norm(t).strip(".,;:«»\"'()¿?¡!—–[]") for t in tokens]
    libre = all(len(b) >= 3 for b in con_contenido)
    for i, w in enumerate(llanas):
        if not any(_afines(w, b) for b in con_contenido):
            continue
        fin = i
        while fin < len(llanas) - 1 and fin - i < len(con_contenido) + 1 and not _CORTA_VENTANA.search(tokens[fin]) and not _ABRE_INCISO.match(tokens[fin + 1]):
            fin += 1
        tramo = llanas[i : fin + 1]
        usadas: list[int] = []
        for b in con_contenido:
            k = next((n for n, x in enumerate(tramo) if n not in usadas and _afines(x, b) and (libre or not usadas or n > usadas[-1])), None)
            if k is None:
                break
            usadas.append(k)
        else:
            return i
    return None


# Palabras que no distinguen una pieza de otra aunque solo salgan en una: conectores, verbos comodín y fórmulas de la biblioteca.
_COMUNES = frozenset("""ningun ninguna menos sobre entre cada todo toda todos todas algo nada otro otra otros otras este esta esto ese esos
    esas como cuando donde quien ser son estan hay tiene tienen hace hacer puede pueden cual cuales desde hasta tras ante porque solo
    tambien mismo misma propio propia lleva produce persona gente cosa vida parte forma idea lectura nuestra libro autor autores""".split())
_CIERRA_FRASE = re.compile(r"[.!?…][»\"”)]*$")


def _distintivas(texto: str) -> list[str]:
    palabras = [T.norm(t).strip(".,;:«»\"'()¿?¡!—–[]%") for t in re.split(r"[\s/—–]+", texto)]
    return list(dict.fromkeys(w for w in palabras if len(w) >= 4 and w not in _VACIAS and w not in _COMUNES))


def frases_que_cuentan(piezas: list[dict[str, Any]], tokens: list[str]) -> list[tuple[int, int]]:
    """Frases del texto que dicen lo mismo que una pieza sin usar su rótulo tal cual: (palabra donde empieza, pieza).

    «Lo intercambias — por autonomía, horario flexible o mejores proyectos» en «puede intercambiarlas por mejores
    condiciones: más autonomía, un horario flexible…». No interpreta: cuenta cuántas palabras distintas de la frase están
    en el rótulo o la descripción de esa pieza **y en ninguna otra** del esquema. Hacen falta tres (dos, del rótulo),
    cuatro (una, del rótulo) o cinco (solo de la descripción), y que ninguna otra pieza le dispute la frase. Con menos
    aparecían falsos aciertos al revisarlo a mano: «un gen…», «Taleb…» o el tema de la lección bastaban.
    """
    rotulos = [_distintivas(str(p.get("t") or "")) for p in piezas]
    todo = [_distintivas(" ".join([str(p.get("t") or ""), str(p.get("d") or ""), *map(str, p.get("items") or [])])) for p in piezas]
    suyas = [[w for w in ws if not any(_afines(w, o) for k, otras in enumerate(todo) if k != j for o in otras)] for j, ws in enumerate(todo)]
    llanas = [T.norm(t).strip(".,;:«»\"'()¿?¡!—–[]%") for t in tokens]
    salida: list[tuple[int, int]] = []
    ini = 0
    for fin in range(len(tokens)):
        if fin < len(tokens) - 1 and not _CIERRA_FRASE.search(tokens[fin]):
            continue
        cuentas = []
        for j, palabras in enumerate(suyas):
            donde = {k: w for w in palabras for k in [next((k for k in range(ini, fin + 1) if _afines(llanas[k], w)), None)] if k is not None}
            cuentas.append((len(donde), sum(w in rotulos[j] for w in donde.values()), min(donde, default=ini), j))
        cuentas.sort(key=lambda c: -c[0])
        n, del_rotulo, desde, j = cuentas[0]
        rival = cuentas[1][0] if len(cuentas) > 1 else 0
        if (n >= 3 and del_rotulo >= 2 and rival == 0) or (n >= 4 and del_rotulo >= 1 and rival <= 1) or (n >= 5 and rival <= (2 if del_rotulo else 1)):
            salida.append((desde, j))
        ini = fin + 1
    return salida


_NO_ES_CABEZA = frozenset("dentro fuera antes despues ejemplo resultado problema error causa".split())


def _cabezas(rotulos: list[str]) -> list[str]:
    """El nombre corto de cada pieza, si **todas** lo tienen: «Cheng» en «Cheng: fuerza directa», «Woods» en «Tiger Woods»
    frente a «Roger Federer». Con que falte en una, ninguna (un «Ejemplo: …» suelto no es un nombre)."""
    cabezas = [r.split(":", 1)[0].strip() if ":" in r else "" for r in rotulos]
    if not all(cabezas):
        cabezas = [r.split()[-1] if re.fullmatch(r"[A-ZÁÉÍÓÚÑ][\w.]*(?: [A-ZÁÉÍÓÚÑ][\w.-]+){1,2}", r) else "" for r in rotulos]
    limpias = [T.norm(c) for c in cabezas]
    return cabezas if all(c and len(c.split()) <= 2 and c not in _NO_ES_CABEZA for c in limpias) and len(set(limpias)) == len(limpias) else []


def dicho_literal(piezas: list[dict[str, Any]], tokens: list[str]) -> list[tuple[int, int]]:
    """Piezas que el texto dice sin su rótulo entero, pero al pie de la letra: por su nombre corto (`_cabezas`) o porque
    dice una línea de su descripción, con tres palabras de contenido o más, en orden y casi seguidas."""
    limpias = _limpias(tokens)
    cabezas = _cabezas([str(p.get("t") or "") for p in piezas])
    salida: list[tuple[int, int]] = []
    for j, p in enumerate(piezas):
        sitios = []
        if cabezas:
            sitios.append(_nombra_estricto([_raiz(w) for w in T.norm(cabezas[j]).split()], limpias))
        for linea in [str(p.get("d") or ""), *map(str, p.get("items") or [])]:
            buscadas = [w for w in _limpias(linea.split()) if w and w not in _VACIAS]
            if len(buscadas) >= 3:
                sitios.append(_nombra_estricto(buscadas, limpias))
        sitios = [i for i in sitios if i is not None]
        if sitios:
            salida.append((min(sitios), j))
    return salida


# Rótulos partidos («Trampa: inversión de prioridad», «Dos planos (lectura nuestra)»). El dueño dio el visto bueno el
# 23 de diciembre de 2026 sobre fotogramas de antes y después. Con False, los esquemas se iluminan como antes.
ROTULOS_PARTIDOS = True


def donde_nombra_pieza(titulos: list[str], j: int, tokens: list[str], partidos: bool | None = None) -> int | None:
    """En qué palabra se nombra el rótulo `j` del esquema. Primero entero (`donde_nombra`); si no, y con `partidos`:

      · «Rótulo (aclaración)»: basta con que se nombre el rótulo, sin el paréntesis;
      · «Etiqueta: contenido»: solo cuenta el contenido, y con dos o más palabras propias. La etiqueta («El problema»,
        «Resultado», «Trampa») aparece en el texto con otros sentidos y no señala nada por sí sola. Si la misma frase ha
        dicho antes la etiqueta («es impersonal, porque no tiene nada contra ti»), se enciende ya ahí.

    Si ese trozo también está en otro rótulo del mismo esquema, no se sabe cuál es: ninguno."""
    entero = donde_nombra(titulos[j], tokens)
    if entero is not None or not (ROTULOS_PARTIDOS if partidos is None else partidos):
        return entero
    etiqueta = ""
    if m := re.match(r"^([^()]+?)\s*\([^()]+\)$", titulos[j].strip()):
        trozo = m.group(1)
    elif titulos[j].count(": ") == 1:
        etiqueta, trozo = titulos[j].split(": ")
        if len([w for w in _limpias(trozo.split()) if w and w not in _VACIAS]) < 2:
            return None
    else:
        return None
    if any(donde_nombra(trozo, otro.split()) is not None for k, otro in enumerate(titulos) if k != j):
        return None
    i = donde_nombra(trozo, tokens)
    if i is None or not etiqueta:
        return i
    frase = next((k + 1 for k in range(i - 1, -1, -1) if re.search(r"[.?!…][»\"”)]*$", tokens[k])), 0)
    antes = donde_nombra(etiqueta, tokens[frase:i])
    return i if antes is None else frase + antes


def acompanar(explicacion: list[Scene], figura: list[Scene]) -> bool:
    """Pone el esquema de la lección junto a la explicación: sus rótulos (literales) a la vista mientras se explica,
    y cada uno se enciende **en el momento en que la voz lo nombra**. Lo que se oye se ve dos veces: escrito y
    situado en la estructura. También se enciende la pieza que una frase cuenta con otras palabras, si no hay duda de cuál
    es (`frases_que_cuentan`). No añade ni cambia texto; solo decide cuándo se ilumina un rótulo que ya es del esquema.

    Devuelve True si la explicación ha nombrado (por su rótulo) todas las piezas: entonces recorrerlas después, una a una, sería repetir.
    """
    if not explicacion or not figura:
        return False
    base = figura[0].view
    piezas = [{k: p.get(k) for k in ("t", "tone", "icon") if p.get(k) is not None} for p in base.get("pieces") or []]
    if not (2 <= len(piezas) <= 7) or sum(T.n_words(str(p["t"])) for p in piezas) > 26:
        return False  # demasiados rótulos (o demasiado largos) para tenerlos a la vista junto al texto
    marco = base.get("marco") or {}
    fig = {"title": base.get("title"), "pieces": piezas, "patron": base.get("patron")}
    if base.get("patron") in ("radial", "ciclo") and marco.get("centro") and T.n_words(str(marco.get("centro"))) <= 6 and len(piezas) <= 4:
        fig["centro"] = marco.get("centro")  # de dónde cuelgan las piezas (o alrededor de qué giran)
        if marco.get("centro_sub"):
            fig["centro_sub"] = marco.get("centro_sub")  # su apostilla puede decir de quién es la lectura: va con él
    if base.get("patron") == "espectro" and len(marco.get("polos") or []) == 2:
        fig["polos"] = list(marco.get("polos"))
    # Con los rótulos del esquema delante, la página de texto se acorta lo que haga falta para que entre los dos no
    # pasen de EN_PANTALLA palabras.
    rotulos = sum(T.n_words(str(x)) for x in [fig.get("title"), fig.get("centro"), fig.get("centro_sub"), *(fig.get("polos") or []), *(p["t"] for p in piezas)] if x)
    pagina = max(PAGINA_MIN, min(PAGINA, EN_PANTALLA - rotulos))
    completas = list(base.get("pieces") or [])
    encendidas: list[int] = []
    nombradas: set[int] = set()
    for scene in explicacion:
        nombradas |= _seguir_figura(scene, fig, completas, encendidas, pagina)
    return len(nombradas) == len(piezas)  # contarla con otras palabras no basta para ahorrarse el recorrido


def _que_nombra(completas: list[dict[str, Any]], tokens: list[str]) -> tuple[list[tuple[int, int]], set[int]]:
    """Qué piezas del esquema cuenta el texto y en qué palabra, en orden; y cuáles de ellas, por su rótulo."""
    titulos = [str(p["t"]) for p in completas]
    hallazgos = sorted((i, j) for j, t in enumerate(titulos) for i in [donde_nombra(t, tokens)] if i is not None)
    por_rotulo = {j for _, j in hallazgos}  # solo el rótulo entero ahorra el recorrido: el partido enciende la pieza y nada más
    partidos = sorted((i, j) for j in range(len(titulos)) for i in [donde_nombra_pieza(titulos, j, tokens)] if i is not None)
    for otros in (partidos, dicho_literal(completas, tokens), frases_que_cuentan(completas, tokens)):
        ya = {j for _, j in hallazgos}
        hallazgos += [(i, j) for i, j in otros if j not in ya]
    return sorted(hallazgos), por_rotulo


def _repaginar(scene: Scene, pagina: int) -> int:
    """Vuelve a partir el texto de la escena en páginas de `pagina` palabras, sin perder nada de su vista. Devuelve cuántas
    palabras de la locución no salen en pantalla (la fórmula que ya dice el rótulo): las que van por delante del texto."""
    salto = len(scene.narration.split()) - len(scene.view.get("words") or [])
    saltadas = 0
    while saltadas < len(scene.parts) and sum(T.n_words(p.text) for p in scene.parts[:saltadas]) < salto:
        saltadas += 1
    corta = escena_frase(scene.section, scene.view["style"], scene.view["kicker"], scene.parts, skip_parts=saltadas, tema_txt=scene.view.get("tema") or "", pause_after_s=scene.pause_after_s, pagina=pagina)
    foto = scene.view.get("foto")
    scene.view, scene.beats = corta.view, corta.beats
    if foto:
        scene.view["foto"] = foto
    return salto


# Una frase que se abre cambiando de asunto: «Para la emoción, …», «Y en los experimentos de calibración, …».
_CAMBIA = re.compile(r"^(?:y |e |pero )?(?:para|en|contra|frente a|respecto a|sobre|con) (?:el|la|los|las|un|una|cada|otro|otra|otros|otras)\b", re.I)


def _abre_con(completas: list[dict[str, Any]], frase: list[str]) -> int | None:
    """La pieza que anuncia el arranque de una frase: «Para la emoción, …» es la única que habla de emoción. Solo si el
    arranque acaba en coma, es corto y todas sus palabras de contenido están en su rótulo **y en
    ningún otro**: con una bastaba para que «En los sistemas de consentimiento explícito, …» encendiera «Consentimiento presunto»."""
    if not _CAMBIA.match(" ".join(frase[:4])):
        return None
    fin = next((k for k, w in enumerate(frase[:7]) if w.endswith(",")), None)
    if fin is None:
        return None
    dichas = _distintivas(" ".join(frase[: fin + 1]))
    casan = [{j for j, p in enumerate(completas) if any(_afines(w, x) for x in _distintivas(str(p.get("t") or "")))} for w in dichas]
    return next(iter(casan[0])) if casan and len(casan[0]) == 1 and all(c == casan[0] for c in casan) else None


def _se_apaga(completas: list[dict[str, Any]], tokens: list[str], hallazgos: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Los hallazgos, más las palabras en que la pieza destacada deja de estarlo (pieza -1).

    Lo destacado vale para la frase que nombra la pieza y para la siguiente, que suele seguir con ella («Consiste en…»). Más
    allá, o si la siguiente cambia de asunto, seguir señalándola sería decir con el dibujo algo que la voz ya no dice."""
    inicios = [0] + [k + 1 for k, w in enumerate(tokens[:-1]) if _CIERRA_FRASE.search(w)]
    salida = list(hallazgos)
    desde = None  # frases que lleva encendida la última pieza
    for a, b in zip(inicios, [*inicios[1:], len(tokens)]):
        if any(a <= i < b for i, _ in hallazgos):
            desde = 0
            continue
        abre = _abre_con(completas, tokens[a:b])
        if abre is not None:
            salida.append((a, abre))
            desde = 0
        elif desde is not None:
            desde += 1
            if desde > 1 or _CAMBIA.match(" ".join(tokens[a : a + 4])):
                salida.append((a, -1))
                desde = None
    return sorted(salida)


def _seguir_figura(scene: Scene, fig: dict[str, Any], completas: list[dict[str, Any]], encendidas: list[int], pagina: int) -> set[int]:
    """Pone el esquema en una escena de texto y enciende cada pieza cuando la voz la nombra. `encendidas` (las ya dichas
    antes) se va completando. Devuelve las que se nombran por su rótulo.

    Una pieza ya encendida vuelve a destacarse cuando un párrafo posterior la nombra de nuevo: el esquema sigue a la voz
    durante toda la explicación, no solo la primera vez."""
    salto = _repaginar(scene, pagina) if pagina < PAGINA else len(scene.narration.split()) - len(scene.view.get("words") or [])
    hallazgos, por_rotulo = _que_nombra(completas, scene.view.get("words") or [])
    hallazgos = _se_apaga(completas, scene.view.get("words") or [], hallazgos)
    scene.view.update({"fig": fig, "fig_on": list(encendidas), "fig_act": -1})
    for i, j in hallazgos:
        if j >= 0 and j not in encendidas:
            encendidas.append(j)
        cambio = {"fig_on": list(encendidas), "fig_act": j}
        # Entra con la ráfaga de texto que contiene la palabra: un solo cambio en pantalla, no dos.
        antes = [b for b in scene.beats if b.at_word is not None and b.at_word <= salto + i]
        (antes[-1].patch if antes else scene.view).update(cambio)
    return por_rotulo


def volver_a_la_figura(scenes: list[Scene], explicacion: list[Scene], figura: list[Scene]) -> None:
    """El esquema vuelve en lo que viene después de explicarlo (la respuesta, el matiz, la práctica…) **si ese texto habla
    de sus piezas** (de una, en la respuesta; de dos, en el resto): con todas ya dichas, se enciende la que se nombra.
    Si no, no se fuerza: repetir el mismo dibujo sin que diga nada nuevo cansa."""
    fig = next(({k: v for k, v in s.view["fig"].items() if k != "title"} for s in explicacion if (s.view.get("fig") or {}).get("title")), None)  # sin su título: arriba va el del momento («El matiz»)
    if not fig or not figura:
        return
    completas = list(figura[0].view.get("pieces") or [])
    rotulos = sum(T.n_words(str(x)) for x in [fig.get("title"), fig.get("centro"), fig.get("centro_sub"), *(fig.get("polos") or []), *(p["t"] for p in fig["pieces"])] if x)
    for scene in scenes:
        if scene.kind != "c-frase" or scene.view.get("fig") or scene.view.get("foto") or scene.section not in VUELVE_EN:
            continue
        nombra = {j for _, j in _que_nombra(completas, scene.view.get("words") or [])[0]}
        if len(nombra) >= (1 if scene.section in ("Ampliación", "Respuesta") else 2):
            _seguir_figura(scene, fig, completas, list(range(len(completas))), max(PAGINA_MIN, min(PAGINA, EN_PANTALLA - rotulos)))


def abrir_con_la_figura(scenes: list[Scene], explicacion: list[Scene], figura: list[Scene]) -> None:
    """La idea se dice con el esquema de la lección dibujándose desde el primer segundo: imagen antes que párrafo.

    Si la idea nombra sus piezas, se encienden al nombrarlas; si no, el esquema está entero, sin señalar ninguna."""
    fig = next(({k: v for k, v in s.view["fig"].items() if k != "title"} for s in explicacion if (s.view.get("fig") or {}).get("title")), None)
    if not fig:
        return
    completas = list(figura[0].view.get("pieces") or [])
    rotulos = sum(T.n_words(str(x)) for x in [fig.get("centro"), fig.get("centro_sub"), *(fig.get("polos") or []), *(p["t"] for p in fig["pieces"])] if x)
    for scene in scenes:
        if scene.section == "Idea" and scene.kind == "c-frase":
            nombra = _que_nombra(completas, scene.view.get("words") or [])[0]
            if scene.view.get("foto"):
                if len({j for _, j in nombra}) < 2:
                    continue
                scene.view.pop("foto")  # si la frase recorre el esquema, el dibujo cuenta más que una foto de ambiente
            _seguir_figura(scene, fig, completas, [] if nombra else list(range(len(completas))), max(PAGINA_MIN, min(PAGINA, EN_PANTALLA - rotulos)))


VUELVE_EN = ("Ampliación", "Respuesta", "Conexiones", "Matiz", "Práctica")  # ni la pregunta (sería una pista) ni lo que va antes de explicar


CONEXION_PALABRAS = (12, 160)  # el campo va entero o no va: su salvedad («es lectura nuestra…») suele estar al final


def _apellido(nombre: str) -> str:
    palabras = [T.norm(w).strip(".,;:«»\"'()") for w in nombre.split()]
    return next((w for w in reversed(palabras) if len(w) >= 3), "")


def escena_conexion(lesson: Lesson) -> Scene | None:
    """Con qué otros autores conecta la idea: el campo `conexion_cruzada` de la lección, **entero y literal**.

    Junto al texto, los nombres de `autores_relacionados` que el propio texto menciona; cada uno se enciende cuando
    la voz lo nombra (por su apellido, tal cual). Un autor de la lista que el texto no menciona no se muestra.
    """
    texto = T.clean(lesson.conexion_cruzada)
    if not (CONEXION_PALABRAS[0] <= T.n_words(texto) <= CONEXION_PALABRAS[1]) or ANCLA_SERIE.search(texto):
        return None
    scene = escena_frase("Conexiones", "conexion", ROTULOS["conexion"], [Part(texto, "leccion.conexion_cruzada")], pause_after_s=0.5)
    tokens = [T.norm(w).strip(".,;:«»\"'()¿?¡!—–[]") for w in scene.view.get("words") or []]
    nombrados: list[tuple[int, str]] = []
    for nombre in dict.fromkeys(T.clean(a) for a in lesson.autores_relacionados):
        ap = _apellido(nombre)
        if not ap or T.n_words(nombre) > 4:
            continue
        i = next((k for k, w in enumerate(tokens) if w == ap), None)
        if i is not None and not any(_apellido(n) == ap for _, n in nombrados):
            nombrados.append((i, nombre))
    if 2 <= len(nombrados) <= 6:
        nombrados.sort()
        fig = {"pieces": [{"t": n, "tone": "x", "icon": ICONOS["nombres"]} for _, n in nombrados], "patron": "nombres"}
        encendidas: list[int] = []
        scene.view.update({"fig": fig, "fig_on": [], "fig_act": -1})
        for j, (i, _) in enumerate(nombrados):
            encendidas.append(j)
            cambio = {"fig_on": list(encendidas), "fig_act": j}
            antes = [b for b in scene.beats if b.at_word is not None and b.at_word <= i]
            (antes[-1].patch if antes else scene.view).update(cambio)
    return scene


def _pausa_pensar(q: Question) -> Scene:
    return Scene(
        "c-pausa",
        "Pregunta",
        {"kicker": ROTULOS["pensar"], "question": q.texto, "countdown": 3},
        [],
        [Beat({"countdown": c}, at_s=PAUSA_PENSAR_S * (3 - c) / 3) for c in (2, 1)],
        hold_s=PAUSA_PENSAR_S,
        pause_after_s=0.0,
    )


def escenas_predice(lesson: Lesson) -> list[Scene]:
    """La pregunta de la lección **antes** de explicarla: quien arriesga una respuesta atiende después para comprobarla.
    Solo pregunta y pausa; la respuesta llega donde siempre, tras la explicación (`escenas_comprueba`)."""
    q = pregunta_de_arranque(lesson)
    if not q:
        return []
    return [escena_frase("Pregunta", "pregunta", ROTULOS["predice"], [Part(q.texto, "pregunta.texto")], pause_after_s=0.15), _pausa_pensar(q)]


ARRANQUE_CUBIERTA = 0.6  # cuánto de la respuesta tiene que estar en el cuerpo para preguntarla antes de explicarlo


def pregunta_de_arranque(lesson: Lesson) -> Question | None:
    """La pregunta que se hace antes de explicar: la que el **cuerpo** de la lección responde mejor (así la explicación
    es la respuesta), y no una sobre el matiz o sobre la propia biblioteca. Ninguna, si el cuerpo no responde ninguna."""
    cuerpo = set(T.content_tokens(lesson.cuerpo))
    mejor: tuple[float, Question] | None = None
    for q in preguntas_autonomas(lesson):
        if SALVEDAD.search(q.texto) or "biblioteca" in T.norm(q.texto):
            continue
        resp = set(T.content_tokens(q.opciones[q.correcta]))
        parte = len(resp & cuerpo) / len(resp) if resp else 0.0
        if parte >= ARRANQUE_CUBIERTA and (mejor is None or parte > mejor[0]):
            mejor = (parte, q)
    return mejor[1] if mejor else None


def _solo(lesson: Lesson, qs: list[Question]) -> Lesson:
    return Lesson(id=lesson.id, titulo=lesson.titulo, orden=lesson.orden, cuerpo=lesson.cuerpo, preguntas=qs)


def con_indice(scenes: list[Scene]) -> None:
    """Pone junto al crédito el índice del vídeo: sus tramos, en orden, con su rótulo de formato. No se lee."""
    credito = next((s for s in scenes if s.kind == "c-credito"), None)
    tramos = list(dict.fromkeys(TRAMOS[s.section] for s in scenes if s.section in TRAMOS))
    if credito and len(tramos) >= 4:
        credito.view.update({"indice": tramos, "indice_rotulo": ROTULOS["indice"]})


def escena_repaso(figura: list[Scene]) -> Scene | None:
    """El esquema entero otra vez, sin voz, justo antes de despedirse: lo último que se ve es la estructura completa."""
    entero = next((s for s in reversed(figura) if s.view.get("mode") == "pie"), None)
    if not entero or not figura_entera(entero.view):
        return None
    return Scene("c-figura", "Repaso", dict(entero.view, kicker=ROTULOS["repaso"]), [], hold_s=ENTERO_LEER_S + 0.8, pause_after_s=0.3)


def escenas_comprueba(lesson: Lesson, breve: bool = False, rotulo: str | None = None, ya_hecha: bool = False) -> list[Scene]:
    """Pregunta → pausa para pensar → respuesta y su porqué. Vacío si la lección no tiene una pregunta que se entienda sola.
    Con `ya_hecha` (la pregunta se hizo al empezar), la pregunta solo se vuelve a ver un momento, sin voz ni cuenta atrás."""
    q = pregunta_autonoma(lesson)
    if not q:
        return []
    correcta = _punto(q.opciones[q.correcta])
    explic = explicacion_autonoma(q, EXPLICACION_PALABRAS if breve else EXPLICACION_LARGA)
    respuesta = [_fixed("respuesta"), Part(correcta, "pregunta.opcion")] + ([Part(explic, "pregunta.explicacion")] if explic else [])
    pensar = _pausa_pensar(q)
    if ya_hecha:
        vuelve = Scene("c-pausa", "Pregunta", {"kicker": rotulo or ROTULOS["resuelve"], "question": q.texto, "countdown": 0}, [], hold_s=max(2.2, T.n_words(q.texto) / LECTURA_PPS), pause_after_s=0.0)
        return [vuelve, escena_frase("Respuesta", "respuesta", ROTULOS["respuesta"], respuesta, skip_parts=1, pause_after_s=0.5)]
    return [
        escena_frase("Pregunta", "pregunta", rotulo or ROTULOS["pregunta"], [Part(q.texto, "pregunta.texto")], tema_txt=tema(lesson) if not rotulo else "", pause_after_s=0.15),
        pensar,
        escena_frase("Respuesta", "respuesta", ROTULOS["respuesta"], respuesta, skip_parts=1, pause_after_s=0.5),
    ]


def cubre(texto: str, otro: str, umbral: float = 0.75) -> bool:
    """¿Dice `otro` casi todo lo que dice `texto`? (palabras con contenido de `texto` que están en `otro`)."""
    a, b = set(T.content_tokens(texto)), set(T.content_tokens(otro))
    return bool(a) and len(a & b) / len(a) >= umbral


def pregunta_autonoma(lesson: Lesson) -> Question | None:
    """Una pregunta de la lección que se entiende sin la lección delante (y sin ver las demás opciones)."""
    candidatas = []
    for q in lesson.preguntas:
        if not q.valid:
            continue
        correcta = q.opciones[q.correcta]
        if ANCLA_WEB.search(q.texto) or ALUDE_OPCIONES.search(correcta) or ANCLA_WEB.search(correcta):
            continue
        if PREGUNTA_INVERSA.search(q.texto) or _NO_MAYUSCULAS.search(q.texto):
            continue
        if re.search(r"\b(todas|ninguna|ambas|a y b|b y c)\b", T.norm(correcta)) and T.n_words(correcta) <= 6:
            continue
        candidatas.append(q)
    if not candidatas:
        return None
    return sorted(candidatas, key=lambda q: (q.dificultad, len(q.texto), q.id))[0]


def explicacion_autonoma(q: Question, max_words: int = EXPLICACION_PALABRAS) -> str:
    """Las primeras frases de la explicación que no hablan de «las otras opciones» ni de «la lección»."""
    elegidas: list[str] = []
    total = 0
    for f in T.split_sentences(q.explicacion):
        if ALUDE_OPCIONES.search(f) or ANCLA_WEB.search(f):
            break  # solo el tramo inicial: saltar una frase puede dejar colgada la siguiente
        if elegidas and total + T.n_words(f) > max_words:
            break
        elegidas.append(f)
        total += T.n_words(f)
    return " ".join(elegidas)


def _punto(texto: str) -> str:
    t = T.clean(texto).rstrip()
    return t if t.endswith((".", "!", "?", "…", ":")) else t + "."


# ───────────────────────── texto cinético: páginas y ráfagas ─────────────────────────

_FIN_FRASE = (".", "!", "?", "…")
_FIN_CLAUSULA = (",", ";", ":", "—", "–")


def _cierra(tok: str, signos: tuple[str, ...]) -> bool:
    return tok.rstrip("\"'»”)]").endswith(signos)


# Palabras que piden otra detrás: cortar justo después («… el deseo en | nuestra conducta») parte la idea en dos.
_ENLAZA = frozenset(
    "el la los las un una unos unas lo al del a ante bajo con contra de desde durante en entre hacia hasta para por según sin sobre tras "
    "y e o u ni que si como cuando donde quien quienes cuyo cuya cuyos cuyas porque aunque pero sino mientras "
    "mi tu su mis tus sus nuestro nuestra nuestros nuestras este esta estos estas ese esa esos esas aquel aquella cada todo toda todos todas "
    "se me te le les nos no más menos muy tan casi solo es son era fue ser está están ha han había puede pueden".split()
)
# Las que abren un trozo nuevo: cortar justo antes es natural («… la investigación | que confirmaba»).
_ABRE = frozenset("a ante bajo con contra de del desde durante en entre hacia hasta para por según sin sobre tras y e o u ni que si como cuando donde quien porque aunque pero sino mientras cuyo cuya".split())


def _coste_corte(tokens: list[str], c: int) -> float:
    """Lo mal que queda cortar antes de la palabra `c`: 0 tras un final de frase, mucho tras un artículo o una preposición."""
    if _cierra(tokens[c - 1], _FIN_FRASE):
        return 0.0
    if _cierra(tokens[c - 1], _FIN_CLAUSULA):
        return 1.0
    if tokens[c].startswith(("%", "€", "$")):
        return 14.0  # la cifra y su signo no se separan
    if tokens[c - 1].strip("«»\"“”'()¿¡").lower() in _ENLAZA:
        return 14.0
    return 3.5 if tokens[c].strip("«»\"“”'()¿¡").lower() in _ABRE else 7.0


PAGINA_HOLGURA = 2  # palabras de más que se admiten en una página si así acaba en un signo de puntuación


def frases_de(tokens: list[str]) -> list[tuple[int, int]]:
    """Las frases del texto, como tramos [a, b) de palabras. Con el mismo criterio que el resto del sistema (abreviaturas,
    iniciales y comillas no cortan); si no cuadrara palabra a palabra, por los signos de cierre."""
    largos: list[int] = []
    suelto = 0  # «1.» no es una frase: va con la que numera
    for f in T.split_sentences(" ".join(tokens), unir_restos=False):
        if re.search(r"[^\W\d_]{2}", f):
            largos.append(suelto + len(f.split()))
            suelto = 0
        else:
            suelto += len(f.split())
    if suelto:
        largos.append(suelto)
    if sum(largos) != len(tokens):
        cortes = [i + 1 for i, t in enumerate(tokens) if _cierra(t, _FIN_FRASE)]
        largos = [b - a for a, b in zip([0, *cortes], [*cortes, len(tokens)]) if b > a]
    fines = list(itertools.accumulate(largos))
    return list(zip([0, *fines], fines))


def paginar(tokens: list[str], max_words: int = PAGINA) -> list[tuple[int, int]]:
    """Reparte el texto en páginas [a, b): **cada frase en la suya**.

    Una página nunca lleva el final de una frase y el principio de otra. Las frases cortas y seguidas comparten página,
    enteras, mientras no pasen de `GRUPO_FRASES` palabras; la que no cabe en `max_words` se reparte por sus comas (`_partir`).
    """
    paginas: list[tuple[int, int]] = []
    abierta = False  # la última página lleva frases enteras y admite otra corta
    for a, b in frases_de(tokens):
        if abierta and b - paginas[-1][0] <= min(GRUPO_FRASES, max_words):
            paginas[-1] = (paginas[-1][0], b)
        elif b - a <= max_words:
            paginas.append((a, b))
            abierta = True
        else:
            paginas += [(a + i, a + j) for i, j in _partir(tokens[a:b], max_words)]
            abierta = False
    return paginas


def clausulas(tokens: list[str], a: int, b: int, minimo: int = 4) -> list[int]:
    """Dónde empieza cada línea de la página [a, b): una por cláusula, si las dos partes tienen al menos `minimo` palabras.
    Una enumeración de palabras sueltas («fútbol, baloncesto, bádminton») sigue en su línea."""
    out = [a]
    fines = {f for _, f in frases_de(tokens[a:b])}
    for i in range(a + 1, b):
        if i - a in fines:
            out.append(i)
            continue
        fin = next((a + f for f in sorted(fines) if a + f > i), b)
        pide = minimo - 1 if _cierra(tokens[i - 1], (";", ":")) else minimo  # «El contenido era correcto; el registro, no.»
        if _cierra(tokens[i - 1], _FIN_CLAUSULA) and i - out[-1] >= pide and fin - i >= pide:
            out.append(i)
    return out


def _partir(tokens: list[str], max_words: int) -> list[tuple[int, int]]:
    """Reparte una frase en trozos [a, b) de como mucho `max_words` palabras (y `PAGINA_HOLGURA` más si cierra con puntuación).

    Mira todos los repartos posibles y se queda con el que menos parte las ideas: mejor cortar en un final de frase que
    en una coma, en una coma que a media cláusula, y casi nunca tras un artículo o una preposición. A igualdad, páginas
    parecidas entre sí, pocas y ninguna con dos palabras sueltas.
    """
    n = len(tokens)
    if n <= max_words:
        return [(0, n)] if n else []
    ideal = n / -(-n // max_words)
    mejor: list[tuple[float, int]] = [(0.0, 0)] + [(float("inf"), 0)] * n  # hasta cada palabra: (coste, dónde empieza su última página)
    for b in range(1, n + 1):
        corte = _coste_corte(tokens, b) if b < n else 0.0
        tope = max_words + (PAGINA_HOLGURA if corte <= 1.0 else 0)
        for a in range(max(0, b - tope), b):
            largo = b - a
            coste = mejor[a][0] + 1.0 + 3.0 * ((largo - ideal) / ideal) ** 2 + (12.0 if largo < 3 else 3.0 if largo < 5 else 0.0) + corte
            if coste < mejor[b][0]:
                mejor[b] = (coste, a)
    paginas: list[tuple[int, int]] = []
    b = n
    while b:
        a = mejor[b][1]
        paginas.append((a, b))
        b = a
    return paginas[::-1]


def rafagas(tokens: list[str], a: int, b: int, max_words: int = RAFAGA) -> list[tuple[int, int]]:
    """Ráfagas [i, j) dentro de una página: el trozo de frase que entra de una vez, de puntuación a puntuación, como lo dice
    la voz. Si es largo se reparte donde menos se nota, nunca tras un artículo o una preposición."""
    out: list[tuple[int, int]] = []
    i = a
    for k in range(a, b):
        fin = _cierra(tokens[k], _FIN_FRASE)
        if fin or k == b - 1 or (k - i >= 1 and _cierra(tokens[k], _FIN_CLAUSULA)):
            out += [(i + x, i + y) for x, y in _partir(tokens[i : k + 1], max_words)]
            i = k + 1
    # Una palabra suelta al final se une a la ráfaga anterior.
    if len(out) >= 2 and out[-1][1] - out[-1][0] == 1 and out[-2][1] - out[-2][0] <= max_words and not _cierra(tokens[out[-1][0] - 1], _FIN_FRASE):
        out[-2:] = [(out[-2][0], out[-1][1])]
    return out


def no_sino(tokens: list[str]) -> tuple[int, int, int] | None:
    """«no X, sino Y» dentro de una frase: (dónde está el «no», dónde está «sino», dónde acaba lo afirmado).

    Sirve para **señalar lo afirmado** (Y queda en color). Lo negado NO se marca: qué parte de la frase
    niega el «no» no se puede saber sin analizarla («no pierde fuerza por la edad, sino por el desuso» no
    niega que pierda fuerza), y apagar de más diría algo falso. Prudente: «no solo… sino también»,
    «no simplemente… sino» no niegan nada y no cuentan; ante la duda, None.
    """
    n = [T.norm(t).strip(".,;:«»\"()¿?¡!—–") for t in tokens]
    flojos = ("solo", "solamente", "unicamente", "tan", "obstante", "simplemente", "meramente", "exclusivamente", "necesariamente", "siempre", "apenas")
    for j, w in enumerate(n):
        if w != "sino" or n[j + 1 : j + 2] in (["tambien"], ["ademas"]) or n[j + 1 : j + 3] in (["que", "tambien"], ["que", "ademas"]):
            continue
        # el «no» más cercano hacia atrás, dentro de la misma frase
        if j == 0 or _cierra(tokens[j - 1], _FIN_FRASE):
            continue
        i = j - 2
        while i >= max(0, j - 15) and not _cierra(tokens[i], _FIN_FRASE):
            if n[i] == "no":
                break
            i -= 1
        else:
            continue
        if i < 0 or n[i] != "no" or any(x in flojos for x in n[i + 1 : i + 4]):
            continue
        k = j + 1
        while k < len(n) and not _cierra(tokens[k], (*_FIN_FRASE, ";", ":")):
            k += 1
        return i, j, min(k + 1, len(n))
    return None


def escena_frase(
    section: str,
    estilo: str,
    rotulo: str,
    parts: list[Part],
    skip_parts: int = 0,
    tema_txt: str = "",
    pause_after_s: float = 0.35,
    pagina: int = PAGINA,
) -> Scene:
    """Texto cinético: lo que dice la voz entra en pantalla por ráfagas, página a página.

    `skip_parts` son los tramos iniciales que no se escriben porque ya los dice el rótulo
    («El matiz.» → EL MATIZ). El resto de la locución se ve entero, literal.
    """
    narracion = " ".join(p.text for p in parts if p.text).strip()
    tokens = narracion.split()
    salto = sum(T.n_words(p.text) for p in parts[:skip_parts])
    visibles = tokens[salto:]
    giro = no_sino(visibles) if estilo == "idea" else None
    # Un «no X, sino Y» breve va en una sola página: el contraste se ve entero, con lo negado apagado junto a lo afirmado.
    paginas = [(0, len(visibles))] if (giro and len(visibles) <= GIRO_PAGINA) else paginar(visibles, pagina)
    cortes: list[tuple[int, int, int]] = []  # (página, inicio, fin) de cada ráfaga, sobre `visibles`
    for pi, (a, b) in enumerate(paginas):
        cortes += [(pi, i, j) for i, j in rafagas(visibles, a, b)]
    inicios = [a for a, _ in frases_de(visibles)]
    view: dict[str, Any] = {
        "style": estilo,
        "kicker": rotulo,
        "tema": tema_txt,
        "words": visibles,
        "pages": [list(p) for p in paginas],
        "frases": inicios,
        "lineas": [i for a, b in paginas for i in clausulas(visibles, a, b)],
        "page": 0,
        "shown": 0,
        "hot": [0, 0],
    }
    if giro:
        view["afi"] = [giro[1], giro[2]]
    beats: list[Beat] = []
    for n, (pi, i, j) in enumerate(cortes):
        patch = {"page": pi, "shown": j, "hot": [i, j]}
        if n == 0 and salto == 0:
            view.update(patch)  # la primera ráfaga está desde el primer fotograma
        else:
            if i == paginas[pi][0] and pi:  # página nueva: antes se retira la anterior
                beats.append(Beat({"page": pi, "shown": i, "hot": [i, i]}, at_word=salto + i, antes_s=LIMPIA_S if i in inicios else 0.08))
            beats.append(Beat(patch, at_word=salto + i))
    return Scene("c-frase", section, view, list(parts), beats, pause_after_s=pause_after_s)


# ───────────────────────── escenas compartidas ─────────────────────────

def foto_de(tipo: str, ident: str) -> dict[str, str] | None:
    """La imagen libre aprobada para un autor («autor», id del libro) o una lección («leccion», su id), lista para la
    vista: archivo y crédito. None si no hay: no se fuerza ninguna (ver `imagenes_libres`)."""
    e = IM.catalogo().get((tipo, str(ident)))
    return {"src": str(e["archivo"]), "credito": IM.credito(e)} if e else None


def _con_foto(scene: Scene, foto: dict[str, str] | None) -> Scene:
    if foto:
        scene.view["foto"] = foto
    return scene


def _fixed(clave: str, origen: str = "plantilla", **kw: Any) -> Part:
    return Part(FORMULAS[clave].format(**kw), origen)


def escena_credito(book: Book, clave: str = "credito", **kw: Any) -> Scene:
    clave = clave if book.autor else f"{clave}_sin_autor"
    parte = _fixed(clave, "plantilla+titulos", libro=titulo_corto(book.titulo), autor=book.autor, **kw)
    return _con_foto(
        Scene(
            "c-credito",
            "Libro",
            {"kicker": kw.get("rotulo") or ROTULOS["credito"], "title": titulo_corto(book.titulo), "author": book.autor, "eje": book.eje},
            [parte],
            pause_after_s=0.3,
        ),
        foto_de("autor", book.id),
    )


def escena_matiz(lesson: Lesson, max_words: int = MATIZ_PALABRAS) -> Scene | None:
    partes = matiz_partes(lesson, max_words)
    if not partes:
        return None
    return escena_frase("Matiz", "matiz", ROTULOS["matiz"], [_fixed("matiz"), *partes], skip_parts=1, pause_after_s=0.5)


def escena_cierre(book: Book, clave: str = "cta", recuerda: str = "", antes: str = "") -> Scene:
    """La marca y, encima, el gancho otra vez (literal, sin voz): la pieza cierra con lo que abrió, un solo mensaje para llevarse."""
    return Scene(
        "c-cierre",
        "",
        {
            "brand": ROTULOS["marca"], "lema": ROTULOS["lema"], "said": FORMULAS[clave], "cta": ROTULOS["seguir"],
            "title": book.titulo, "author": book.autor,
            # Entero siempre que quepa: cortar una idea a media frase puede dejar fuera justo su salvedad.
            "recuerda": arranque_literal(recuerda, RECUERDA_PALABRAS) if recuerda else "", "recuerda_rotulo": ROTULOS["recuerda"],
            "recuerda_antes": T.clean(antes),
        },
        [_fixed(clave)],
        pause_after_s=1.1,
    )


# Qué forma visual cuenta mejor cada tipo de figura. Todas usan los rótulos literales, en su orden.
PATRONES = {
    "comparar": "contraste",  # dos paneles enfrentados: la idea está en la diferencia
    "pasos": "cadena",  # eslabones que se van encadenando: la idea está en el orden (causa → efecto, antes → después)
    "piramide": "cadena",
    "tiempo": "cadena",  # cada eslabón, una fecha
    "ciclo": "ciclo",  # una cadena que vuelve al principio, alrededor de su centro
    "mapa": "radial",  # un centro y lo que sale de él
    "matriz": "matriz",  # dos ejes, cuatro cuadrantes
    "espectro": "espectro",  # dos polos y posiciones entre ellos
    "cifras": "cifra",  # el número, enorme, y qué mide
    "escalera": "cadena",
    "capas": "cadena",
    "embudo": "cadena",
    "balanza": "contraste",
    "bucle": "ciclo",
    "jerarquia": "radial",
    "iceberg": "iceberg",  # lo que se ve y, bajo la línea de flotación, lo que lo sostiene
}


PATRONES_EN_LISTA = ("contraste", "cadena", "ciclo", "radial", "iceberg")  # los que se pintan como paneles (ver compartir_frames.LISTAS)
ENTRADA_PRIMERA_S = 0.7  # cuándo entra la primera pieza de un esquema que se construye
ENTRADA_PIEZA_S = 0.55  # cada cuánto entra la siguiente


def patron_visual(spec: dict[str, Any]) -> str:
    """El patrón que cuenta la figura, o «silueta» (la forma dibujada por la app, con insignias) si no hay uno propio."""
    patron = PATRONES.get(str(spec.get("plantilla")), "silueta")
    datos = spec.get("datos") if isinstance(spec.get("datos"), dict) else {}
    if patron == "matriz" and len(datos.get("celdas") or []) != 4:
        return "silueta"
    return patron


def piezas_figura(spec: dict[str, Any] | None) -> list[G.Piece]:
    """Las piezas de una figura en orden de lectura, siempre con sus rótulos literales.

    Las de cajas las da `guia.pieces`; aquí se añaden las que ese módulo no recorre: las marcas de un
    espectro, los eventos de una línea de tiempo (fecha y hecho) y las cifras (número y qué mide).
    """
    ps = G.pieces(spec)
    if ps or not spec:
        return ps
    d = spec.get("datos") if isinstance(spec.get("datos"), dict) else {}

    s_ = _txt

    out: list[G.Piece] = []
    plantilla = spec.get("plantilla")
    if plantilla == "espectro":
        polos = [s_(x) for x in (d.get("polos") or [])]
        if len(polos) != 2 or not all(polos):
            return []
        for i, x in enumerate(sorted((m for m in d.get("marcas") or [] if isinstance(m, dict)), key=_pos)):
            out.append(G.Piece(s_(x.get("t")), s_(x.get("d")), tone=x.get("tono") or "a", dom=i))
    elif plantilla == "tiempo":
        for i, x in enumerate(d.get("eventos") or []):
            if isinstance(x, dict):
                out.append(G.Piece(s_(x.get("f")), s_(x.get("t")), items=[s_(x.get("d"))] if s_(x.get("d")) else [], tone=x.get("tono") or "a", dom=i))
    elif plantilla == "cifras":
        for i, x in enumerate(d.get("items") or []):
            if isinstance(x, dict):
                out.append(G.Piece(s_(x.get("n")), s_(x.get("t")), tone=x.get("tono") or "a", dom=i))
    elif plantilla in ("escalera", "capas", "embudo"):  # niveles o etapas en orden: una cadena
        clave = {"escalera": "escalones", "capas": "capas", "embudo": "etapas"}[plantilla]
        if any(isinstance(x, dict) and (x.get("v") is not None or x.get("unidad")) for x in d.get(clave) or []):
            return []  # un embudo con cantidades: aquí no se verían, mejor sin esquema
        for i, x in enumerate(d.get(clave) or []):
            if isinstance(x, dict):
                out.append(G.Piece(s_(x.get("t")), s_(x.get("d")), tone=x.get("tono") or "a", dom=i))
    elif plantilla == "balanza":  # dos platos: un contraste
        if d.get("inclina"):
            return []  # hacia dónde cae la balanza es parte del mensaje y un contraste no lo enseña
        for i, k in enumerate(("izq", "der")):
            col = d.get(k) if isinstance(d.get(k), dict) else {}
            out.append(G.Piece(s_(col.get("t")), items=[s_(x) for x in col.get("items") or [] if s_(x)], tone=col.get("tono") or "a", dom=i))
    elif plantilla == "bucle":  # un ciclo con nombre; solo si todos sus pasos refuerzan (un «−» cambia el sentido y aquí no se vería)
        if all(str(x).strip() == "+" for x in d.get("signos") or []):
            for i, x in enumerate(d.get("nodos") or []):
                if isinstance(x, dict):
                    out.append(G.Piece(s_(x.get("t")), s_(x.get("d")), tone=x.get("tono") or "a", dom=i))
    elif plantilla == "iceberg":
        for i, x in enumerate([*(d.get("visibles") or []), *(d.get("ocultos") or [])]):
            if isinstance(x, dict):
                out.append(G.Piece(s_(x.get("t")), s_(x.get("d")), tone=x.get("tono") or "a", dom=i))
        if not (d.get("visibles") and d.get("ocultos")):
            return []
    elif plantilla == "jerarquia":  # una raíz y sus ramas, cada una con sus hijos (solo dos niveles y sin descripciones que perder)
        ramas = [r for r in d.get("ramas") or [] if isinstance(r, dict)]
        plano = all(isinstance(h, dict) and not h.get("d") and not h.get("hijos") for r in ramas for h in r.get("hijos") or [])
        if plano and all(not r.get("d") for r in ramas):
            for i, r in enumerate(ramas):
                out.append(G.Piece(s_(r.get("t")), items=[s_(h.get("t")) for h in r.get("hijos") or [] if s_(h.get("t"))], tone=r.get("tono") or "a", dom=i))
    minimo = 1 if plantilla == "cifras" else 2
    if not (minimo <= len(out) <= G.MAX_PIECES) or any(not p.t for p in out):
        return []
    return out


def _pos(m: dict[str, Any]) -> float:
    """La posición de una marca en el espectro; sin posición válida, al centro (como `lib/diagram.js`)."""
    try:
        return min(1.0, max(0.0, float(m.get("pos"))))
    except (TypeError, ValueError):
        return 0.5


def _txt(v: Any) -> str:
    """Solo cadenas: un dato con otra forma (un número, un objeto) no se convierte en texto a ojo."""
    return T.clean(v) if isinstance(v, str) else ""


def marco_figura(spec: dict[str, Any]) -> dict[str, Any]:
    """Lo que enmarca las piezas y también es parte de la figura: el centro de un mapa o un ciclo, los polos, los ejes."""
    d = spec.get("datos") if isinstance(spec.get("datos"), dict) else {}
    plantilla = spec.get("plantilla")
    marco: dict[str, Any] = {}
    centro = d.get("centro") or (d.get("nombre") if plantilla == "bucle" else "") or (d.get("raiz") if plantilla == "jerarquia" else "")
    if _txt(centro):
        marco["centro"] = _txt(centro)
        marco["centro_sub"] = _txt(d.get("centroSub"))
    if plantilla == "espectro":
        marcas = sorted((m for m in d.get("marcas") or [] if isinstance(m, dict)), key=_pos)
        marco["polos"] = [_txt(x) for x in (d.get("polos") or [])][:2]
        marco["pos"] = [_pos(m) for m in marcas]
    if plantilla == "iceberg":
        marco["superficie"] = _txt(d.get("etiquetaVisible"))
        marco["fondo"] = _txt(d.get("etiquetaOculto"))
        marco["corte"] = len([x for x in d.get("visibles") or [] if isinstance(x, dict)])
    if plantilla == "matriz":
        ex = d.get("ejeX") if isinstance(d.get("ejeX"), dict) else {}
        ey = d.get("ejeY") if isinstance(d.get("ejeY"), dict) else {}
        marco["ejes"] = {
            "x": [_txt(ex.get("izq")), _txt(ex.get("der"))], "x_nombre": _txt(ex.get("nombre")),
            "y": [_txt(ey.get("arriba")), _txt(ey.get("abajo"))], "y_nombre": _txt(ey.get("nombre")),
        }
    return marco


def _con_icono(vista: dict[str, Any], lesson: Lesson) -> dict[str, Any]:
    icono = iconos_de_piezas().get((str(lesson.id), T.clean(vista.get("t"))))
    return dict(vista, icon=icono) if icono else vista


def _lectura(p: G.Piece, nivel: int) -> list[str]:
    """Qué se lee de una pieza del esquema: todo, título + su primer rótulo, o solo el título."""
    if nivel == 0:
        return p.lines
    if nivel == 1:
        return p.lines[:2]
    return [p.t]


ENTERO_PALABRAS = 80  # hasta cuánto texto tiene un esquema que se enseña entero, como en la web
ENTERO_PIEZAS = 4
ENTERO_LEER_S = 3.2  # lo que se queda a la vista el esquema entero cuando termina la voz


def figura_entera(view: dict[str, Any]) -> bool:
    """¿Se puede enseñar el esquema completo de una vez, como se ve en la web (título, todas las piezas con sus
    rótulos y el pie)? Solo los que se pintan como paneles, con pocas piezas y un texto que sigue siendo legible.

    Es la recapitulación: llega cuando la voz ya ha recorrido las piezas una a una, así que no hay nada nuevo que leer.
    """
    pz = view.get("pieces") or []
    if view.get("patron") not in PATRONES_EN_LISTA or not (2 <= len(pz) <= ENTERO_PIEZAS):
        return False
    if not any(p.get("d") or p.get("items") for p in pz):
        return False  # si las piezas son solo su título, la recapitulación de títulos ya es el esquema entero
    total = T.n_words(str(view.get("title") or "")) + T.n_words(str(view.get("pie") or ""))
    total += sum(T.n_words(str(x)) for p in pz for x in [p.get("t"), p.get("d"), *(p.get("items") or [])] if x)
    return total <= ENTERO_PALABRAS


def escenas_figura(lesson: Lesson, nivel_min: int = 0, max_words: int = FIGURA_PALABRAS, cual: int = 0) -> list[Scene]:
    """El esquema verificado en formato legible: silueta sin texto + tarjeta grande de cada pieza.

    La tarjeta enseña la pieza **entera y literal**; la voz la lee entera si el esquema es breve y,
    si no, solo su título (y su primer rótulo). Cada tarjeta dura lo que se tarda en leerla.
    """
    specs = lesson.main_diagrams()[cual : cual + 1]  # `cual`: 0 el esquema principal, 1 el segundo de la lección…
    try:
        ps = piezas_figura(specs[0]) if specs else []
        marco = marco_figura(specs[0]) if ps else {}
    except (AttributeError, TypeError, ValueError, KeyError):
        ps, marco = [], {}  # una figura con datos de forma inesperada: la pieza sale sin esquema, no revienta el libro
    if not ps:
        return []
    spec = specs[0]
    titulo = T.clean(spec.get("titulo"))
    pie = T.clean(spec.get("pie"))
    base = {
        "spec": spec, "pieces": [_con_icono(p.to_view(), lesson) for p in ps], "order": G.order(ps), "n": len(ps), "title": titulo,
        "kicker": ROTULOS["figura"], "patron": patron_visual(spec), "marco": marco,
    }
    nivel = next((nv for nv in (0, 1, 2) if nv >= nivel_min and sum(T.n_words(x) for p in ps for x in _lectura(p, nv)) <= max_words), 2)

    intro = _fixed("figura", "plantilla+esquema.titulo", titulo=titulo.rstrip(".")) if titulo else None
    scenes = [Scene("c-figura", "Esquema", dict(base, mode="titulo", active=-1, shown=len(ps)), [intro] if intro else [], hold_s=0.0 if intro else 1.2, pause_after_s=0.35)]
    if base["patron"] != "silueta":
        # La estructura no aparece hecha: se construye pieza a pieza (cada una se dibuja al entrar) mientras se dice su título.
        primera = scenes[0]
        primera.view["shown"] = 0
        primera.beats = [Beat({"shown": j + 1}, at_s=round(ENTRADA_PRIMERA_S + j * ENTRADA_PIEZA_S, 2)) for j in range(len(ps))]
        pasos = len(ps)
        if base["patron"] == "ciclo":
            # Lo último que se dibuja en un ciclo es la flecha que vuelve al principio: es lo que lo hace ciclo.
            primera.view["vuelta"] = 0
            primera.beats.append(Beat({"vuelta": 1}, at_s=round(ENTRADA_PRIMERA_S + pasos * ENTRADA_PIEZA_S, 2)))
            pasos += 1
        construir = ENTRADA_PRIMERA_S + pasos * ENTRADA_PIEZA_S + 0.5
        if intro:
            primera.pause_after_s = round(max(0.35, construir - segundos_locucion(intro.text)), 2)
        else:
            primera.hold_s = round(max(1.2, construir), 2)
    for j, p in enumerate(ps):
        partes = [Part(_punto(x), "esquema.datos") for x in _lectura(p, nivel)]
        hablado = segundos_locucion(" ".join(x.text for x in partes))
        leer = sum(T.n_words(x) for x in p.lines) / LECTURA_PPS + 0.5
        scenes.append(
            Scene("c-figura", "Esquema", dict(base, mode="pieza", active=j, shown=j + 1), partes, pause_after_s=round(min(PAUSA_TARJETA_MAX, max(0.35, leer - hablado)), 2))
        )
    entero = figura_entera(dict(base, pie=pie))
    if pie:
        # Con el pie, el esquema entero como en la web (si cabe): se queda un momento a la vista para repasarlo.
        scenes.append(Scene("c-figura", "Esquema", dict(base, mode="pie", active=-1, shown=len(ps), pie=pie), [Part(_punto(pie), "esquema.pie")], pause_after_s=ENTERO_LEER_S if entero else 0.6))
    elif entero:
        scenes.append(Scene("c-figura", "Esquema", dict(base, mode="pie", active=-1, shown=len(ps), pie=""), [], hold_s=ENTERO_LEER_S + 1.0, pause_after_s=0.4))
    return scenes


# ───────────────────────── las cuatro piezas ─────────────────────────

def _sin_recorrido(figura: list[Scene]) -> list[Scene]:
    """El esquema como recapitulación: la estructura entera (y su pie), sin recorrer las piezas una a una."""
    return [s for s in figura if s.view.get("mode") != "pieza"]


def _sin_pie_repetido(figura: list[Scene], lesson: Lesson) -> list[Scene]:
    """Si el pie del esquema dice lo mismo que el matiz que viene justo después, se queda el matiz (que es obligatorio
    y va entero): oír dos veces seguidas la misma salvedad no la refuerza, cansa."""
    return [s for s in figura if not (s.view.get("mode") == "pie" and cubre(str(s.view.get("pie") or ""), lesson.autocorreccion))]


def _base(book: Book, **kw: Any) -> Pieza:
    pieza = Pieza(book_id=book.id, book_title=book.titulo, book_author=book.autor, eje=book.eje, total=len(book.lessons), kind="pieza", number=0, **kw)
    _con_ruta(pieza.scenes)
    from .guion_visual import aplicar

    if not (pieza.tipo == "fondo" and aplicar(pieza, T.slugify(book.titulo))):  # con guion, se dibuja el argumento; sin él, lo que se nombra
        dibujar_lo_nombrado(pieza.scenes, ideas_centrales(pieza.scenes))
    for s in pieza.scenes:
        # Lo explica el dibujo y el texto se queda en subtítulo. No en las preguntas, que hay que leer, ni sobre una foto.
        if s.kind == "c-frase" and s.view.get("style") != "pregunta" and not s.view.get("foto") and (ICONOS.get(str(s.view.get("style") or "")) or s.view.get("fig")):
            s.view["visual"] = True
            # Sin nada que explicar con un dibujo, la frase sola: un emblema de adorno no ayuda a entender.
            if not s.view.get("historia"):
                fig = None
                for paso in [s.view, *(b.patch for b in s.beats)]:
                    fig = paso["fig"] if "fig" in paso else fig
                    paso["limpia"] = not fig
    variar_formas(pieza.scenes, f"{pieza.book_id} {pieza.key}", vertical=pieza.format != "fondo")
    # Las imágenes que salen en la pieza se atribuyen también en la descripción, junto al crédito del libro.
    usadas = {str(s.view["foto"]["src"]) for s in pieza.scenes if isinstance(s.view.get("foto"), dict)}
    fichas = [e for e in IM.catalogo().values() if str(e.get("archivo")) in usadas]
    if fichas and pieza.descripcion_pub:
        creditos = "; ".join(dict.fromkeys(IM.credito_largo(e) for e in fichas))
        pieza.descripcion_pub = "\n\n".join(
            (par + f" Imágenes: {creditos}." if par.startswith("Del libro «") else par) for par in pieza.descripcion_pub.split("\n\n")
        )
    return pieza


def _clave(tipo: str, k: int, lesson: Lesson) -> str:
    return f"{tipo}-{k:02d}-{T.slugify(lesson.titulo, 44)}"


def _etiquetas(book: Book, lesson: Lesson | None = None) -> list[str]:
    """Etiquetas de publicación: marca, libros, eje, autor (si es uno) y hasta dos del dominio de la lección."""

    def tag(texto: str) -> str:
        return "#" + "".join(w[:1].upper() + w[1:] for w in re.split(r"[^\wáéíóúüñÁÉÍÓÚÜÑ]+", T.clean(texto)) if w)

    out = ["#MenteFría", "#libros"] + ["#" + e for e in ETIQUETAS_EJE.get(book.eje, [])]
    if book.autor and not re.search(r"\by\b|,|&| and ", book.autor) and T.n_words(book.autor) <= 4:
        out.append(tag(book.autor))
    for e in (lesson.etiquetas if lesson else [])[:2]:
        if 1 <= T.n_words(e) <= 3 and len(e) <= 28:
            out.append(tag(e).lower())
    vistos: list[str] = []
    for t in out:
        if len(t) > 1 and T.norm(t) not in [T.norm(v) for v in vistos]:
            vistos.append(t)
    return vistos[:8]


def _descripcion(book: Book, cuerpo: list[str]) -> str:
    credito = f"Del libro «{book.titulo}»" + (f", de {book.autor}." if book.autor else ".")
    return "\n\n".join([*[c for c in cuerpo if c], credito, f"{ROTULOS['marca']} · {ROTULOS['lema'].lower()}"])


def _matiz_pub(lesson: Lesson) -> str:
    frases = T.split_sentences(lesson.autocorreccion)
    return f"El matiz: {frases[0]}" if frases else ""


def pregunta_del_cuerpo(lesson: Lesson) -> str:
    """Si la propia lección arranca con una pregunta breve, esa pregunta (literal): es su tensión, y la idea la resuelve."""
    frases = T.split_sentences(lesson.cuerpo.split("\n\n")[0] if lesson.cuerpo else "")
    if frases and frases[0].endswith("?") and 4 <= T.n_words(frases[0]) <= 24 and not ANCLA_WEB.search(frases[0]):
        return frases[0]
    return ""


def pieza_idea(book: Book, index: int, breve: bool = False) -> Pieza | None:
    """La pieza principal, con arco: tensión (la idea en frío, o la pregunta que la lección se hace) →
    de dónde sale → **la explicación** (los primeros párrafos del cuerpo, enteros) → el esquema, que la resume a la
    vista → giro (el matiz) → cierre que retoma el gancho.

    Dura lo que la explicación pida (lo normal, 70-130 s): una idea afirmada sin su porqué se recuerda peor y se
    malinterpreta mejor. `breve=True` da la versión de antes: sin explicación y apretada para no pasar de 60 s.

    Si la lección no da para ese arco, no se fuerza:
      · sin figura recorrible → idea y matiz («sin_esquema»);
      · sin idea redactada y con un arranque que solo habla del libro → abre el esquema («esquema_primero»);
      · sin ninguna de las dos cosas → no hay pieza.
    """
    if not breve:
        return _pieza_idea(book, index, explicar=True)
    pieza = None
    for apretar in (0, 1, 2, 3):  # 0: como sale · 1: matiz breve · 2 y 3: el esquema se lee menos en voz alta
        pieza = _pieza_idea(book, index, apretar)
        if pieza is None or pieza.estimated_seconds <= OBJETIVO_S:
            break
    return pieza


def _pieza_idea(book: Book, index: int, apretar: int = 0, explicar: bool = False) -> Pieza | None:
    lesson = book.lessons[index]
    k = index + 1
    idea, origen = hilo(lesson)
    figura = escenas_figura(lesson, nivel_min=max(0, apretar - 1))
    largo_figura = sum(s.estimated_seconds for s in figura)
    flojo = origen in ("cuerpo", "titulo") and (origen == "titulo" or bool(ARRANQUE_META.search(idea)))
    if flojo and not figura:
        return None
    scenes: list[Scene] = []
    if flojo:
        arco = "esquema_primero"
        gancho, gancho_origen = T.clean(figura[0].view.get("title")), "esquema.titulo"
        figura[0].view["tema"] = tema(lesson)
        scenes += [*figura, escena_credito(book), *(escenas_explicacion(lesson) if explicar else [])]
        recuerda = T.clean(figura[-1].view.get("pie")) or gancho
    else:
        arco = "completo" if figura else "sin_esquema"
        gancho, gancho_origen = idea, f"leccion.{origen}"
        abre = pregunta_del_cuerpo(lesson) if origen != "cuerpo" else ""
        if abre:
            scenes.append(escena_frase("Pregunta", "pregunta", ROTULOS["idea"], [Part(abre, "leccion.cuerpo")], tema_txt=tema(lesson), pause_after_s=0.7))
            gancho, gancho_origen = abre, "leccion.cuerpo"
        explicacion = escenas_explicacion(lesson, ya_dicho=(abre, idea)) if explicar else []
        if acompanar(explicacion, figura):
            figura = _sin_recorrido(figura)  # la explicación ya nombró cada pieza con el esquema delante
        # Lo concreto, si la lección lo trae: el párrafo que cuenta un caso, aunque la explicación no haya llegado a él.
        caso = caso_parrafo(lesson, [p for e in explicacion for p in e.parts]) if explicacion else None
        if caso:
            explicacion.append(escena_frase("Caso", "caso", ROTULOS["caso"], [caso], pause_after_s=0.55))
        scenes += [
            _con_foto(escena_frase("Idea", "idea", ROTULOS["idea"], [Part(idea, f"leccion.{origen}")], tema_txt=tema(lesson), pause_after_s=0.4), foto_de("leccion", lesson.id)),
            escena_credito(book),
            *explicacion,
            *figura,
        ]
        recuerda = idea
    if explicar and arco != "esquema_primero":
        figura_sin_pie = _sin_pie_repetido(figura, lesson)
        scenes = [s for s in scenes if s not in figura or s in figura_sin_pie]
    practica: list[Part] = []
    if explicar:
        matiz = escena_matiz(lesson, MATIZ_ENTERO)
        practica = practica_partes(lesson, PRACTICA_BREVE)  # y qué hacer con la idea: la pieza no acaba en la teoría
    else:
        matiz = escena_matiz(lesson, MATIZ_CORTO if (largo_figura > 16 or apretar) else MATIZ_PALABRAS)
    if matiz:
        scenes.append(matiz)
    if practica:
        scenes.append(escena_frase("Práctica", "practica", ROTULOS["practica"], practica, pause_after_s=0.5))
    scenes.append(escena_cierre(book, recuerda=recuerda))
    return _base(
        book,
        key=_clave("idea", k, lesson),
        format="idea",
        tipo="idea",
        title=lesson.titulo,
        lesson_id=lesson.id,
        leccion_n=k,
        scenes=scenes,
        summary=idea,
        gancho=gancho,
        gancho_origen=gancho_origen,
        arco=arco,
        titulo_pub=arranque_literal(lesson.titulo, 16),
        descripcion_pub=_descripcion(book, [gancho if flojo else idea, _matiz_pub(lesson)]),
        etiquetas_pub=_etiquetas(book, lesson),
        portada={"tag": ROTULOS["idea"], "text": arranque_literal(gancho, PORTADA_PALABRAS), "tema": tema(lesson)},
    )


def pieza_pregunta(book: Book, index: int, breve: bool = False) -> Pieza | None:
    """Pregunta → pausa → respuesta y su porqué. Sin las opciones falsas: sueltas en una captura, desinforman."""
    lesson = book.lessons[index]
    q = pregunta_autonoma(lesson)
    if not q:
        return None
    k = index + 1
    correcta = _punto(q.opciones[q.correcta])
    scenes: list[Scene] = [*escenas_comprueba(lesson, breve), escena_credito(book)]
    matiz = escena_matiz(lesson, MATIZ_CORTO if breve else MATIZ_ENTERO)
    if matiz:
        scenes.append(matiz)
    scenes.append(escena_cierre(book, recuerda=correcta, antes=q.texto))  # cierra con la pregunta y su respuesta, juntas: la respuesta sola no dice de qué
    return _base(
        book,
        key=_clave("pregunta", k, lesson),
        format="pregunta",
        tipo="pregunta",
        title=lesson.titulo,
        lesson_id=lesson.id,
        leccion_n=k,
        scenes=scenes,
        summary=q.texto,
        gancho=q.texto,
        gancho_origen="pregunta.texto",
        titulo_pub=arranque_literal(q.texto, 18),
        descripcion_pub=_descripcion(book, [q.texto, f"La respuesta: {correcta}", _matiz_pub(lesson)]),
        etiquetas_pub=_etiquetas(book, lesson),
        portada={"tag": ROTULOS["pregunta"], "text": arranque_literal(q.texto, PORTADA_PALABRAS), "tema": tema(lesson)},
    )


def pieza_practica(book: Book, index: int, breve: bool = False) -> Pieza | None:
    """Qué probar → la idea que hay detrás → el matiz."""
    if not breve:
        return _pieza_practica(book, index, PRACTICA_PALABRAS, MATIZ_ENTERO)
    pieza = _pieza_practica(book, index, PRACTICA_PALABRAS)
    if pieza is not None and pieza.estimated_seconds > OBJETIVO_S:
        pieza = _pieza_practica(book, index, PRACTICA_BREVE)
    return pieza


def _pieza_practica(book: Book, index: int, max_words: int, matiz_words: int = MATIZ_CORTO) -> Pieza | None:
    lesson = book.lessons[index]
    partes = practica_partes(lesson, max_words)
    if not partes:
        return None
    k = index + 1
    idea, origen = hilo(lesson)
    if origen in ("cuerpo", "titulo") and (origen == "titulo" or ARRANQUE_META.search(idea)):
        return None  # sin una idea que decir, «la idea detrás» no se sostiene
    gancho = T.split_sentences(partes[0].text)[0]
    scenes: list[Scene] = [
        escena_frase("Práctica", "practica", ROTULOS["practica"], partes, tema_txt=tema(lesson), pause_after_s=0.45),
        escena_frase("Idea", "idea", ROTULOS["idea_detras"], [_fixed("idea_detras"), Part(idea, f"leccion.{origen}")], skip_parts=1, pause_after_s=0.4),
        escena_credito(book),
    ]
    matiz = escena_matiz(lesson, matiz_words)
    if matiz:
        scenes.append(matiz)
    scenes.append(escena_cierre(book, recuerda=gancho))
    return _base(
        book,
        key=_clave("practica", k, lesson),
        format="practica",
        tipo="practica",
        title=lesson.titulo,
        lesson_id=lesson.id,
        leccion_n=k,
        scenes=scenes,
        summary=partes[0].text,
        gancho=gancho,
        gancho_origen="leccion.aplicacion_practica",
        titulo_pub=arranque_literal(f"Pruébalo: {titulo_corto(lesson.titulo)}", 16),
        descripcion_pub=_descripcion(book, [partes[0].text, f"La idea detrás: {idea}" if idea else "", _matiz_pub(lesson)]),
        etiquetas_pub=_etiquetas(book, lesson),
        portada={"tag": ROTULOS["practica"], "text": arranque_literal(gancho, PORTADA_PALABRAS), "tema": tema(lesson)},
    )


# ───────────────────────── anécdotas: historias que el propio texto cuenta ─────────────────────────
# Qué párrafo de una lección es una anécdota no se adivina con reglas: se elige a mano en `anecdotas.csv` y aquí solo
# se lee. Lo que se cuenta es ese tramo del cuerpo, literal y entero; si el texto de la lección cambia, deja de valer.
ANECDOTAS = Path(__file__).resolve().parent / "anecdotas.csv"
ANECDOTA_PALABRAS = (30, 140)
HISTORIA_MIN = 3  # frases que hacen falta para enseñar el hilo de la historia
HISTORIA_ROTULO = 4  # palabras con las que se recuerda cada momento ya contado
_anecdotas: dict[str, dict[str, str]] | None = None


def anecdotas(recargar: bool = False) -> dict[str, dict[str, str]]:
    """Las anécdotas aprobadas, por id de lección."""
    global _anecdotas
    if _anecdotas is None or recargar:
        _anecdotas = {}
        if ANECDOTAS.is_file():
            import csv

            with ANECDOTAS.open(encoding="utf-8", newline="") as fh:
                _anecdotas = {r["leccion_id"]: r for r in csv.DictReader(fh) if (r.get("estado") or "").strip().lower() == "aprobada" and r.get("leccion_id")}
    return _anecdotas


def anecdota_partes(lesson: Lesson) -> list[Part]:
    """El tramo del cuerpo aprobado como anécdota (un párrafo, o sus frases de la A a la B), literal. [] si no hay o ya no cuadra."""
    r = anecdotas().get(lesson.id)
    if not r:
        return []
    try:
        parrafo = T.paragraphs(lesson.cuerpo)[int(r.get("parrafo") or 0) - 1]
        frases = T.split_sentences(parrafo)
        a, _, b = (r.get("frases") or "").strip().partition("-")
        tramo = frases[int(a) - 1 : int(b or a)] if a else frases
    except (ValueError, IndexError):
        return []
    texto = " ".join(tramo)
    if int(r.get("parrafo") or 0) < 1 or not texto or not texto.startswith((r.get("empieza") or "").strip() or "\0"):
        return []  # el texto de la lección ya no es el que se aprobó
    if not (ANECDOTA_PALABRAS[0] <= T.n_words(texto) <= ANECDOTA_PALABRAS[1]):
        return []
    return [Part(texto, "leccion.cuerpo")]


def con_historia(scene: Scene) -> Scene:
    """El hilo de la historia: cada frase del relato es un momento, una parada de la ruta que se dibuja mientras se cuenta
    (cada una guarda además sus primeras palabras, un prefijo literal). No pone nombre a los momentos: eso sería interpretar el relato."""
    palabras = scene.view.get("words") or []
    inicios, nuevo = [], True
    for i, w in enumerate(palabras):
        if nuevo:
            inicios.append(i)
        nuevo = _cierra(w, _FIN_FRASE)
    if len(inicios) < HISTORIA_MIN:
        return scene
    hitos = []
    for n, i in enumerate(inicios):
        fin = inicios[n + 1] if n + 1 < len(inicios) else len(palabras)
        corta = fin - i <= HISTORIA_ROTULO
        hitos.append({"i": i, "t": " ".join(palabras[i:fin]) if corta else " ".join(palabras[i : i + HISTORIA_ROTULO]).rstrip(" ,;:—–(") + "…"})
    scene.view["historia"] = hitos
    return scene


def pieza_caso(book: Book, index: int, breve: bool = False) -> Pieza | None:
    """Lo concreto antes que lo abstracto: el caso que cuenta la lección → la idea que hay detrás → el matiz."""
    lesson = book.lessons[index]
    partes = anecdota_partes(lesson) or caso_partes(lesson)  # la anécdota elegida a mano manda sobre el caso detectado
    if not partes:
        return None
    k = index + 1
    idea, origen = hilo(lesson)
    es_anecdota = bool(anecdota_partes(lesson))
    sin_idea = origen in ("cuerpo", "titulo")
    if sin_idea and not es_anecdota:
        return None  # sin idea redactada, el caso se quedaría sin la idea que ilustra (y el arranque del cuerpo puede ser el propio caso)
    if sin_idea:
        idea = ""  # una anécdota elegida a mano se sostiene sola: se cuenta, se dice de qué libro es y se da su matiz
    gancho = T.split_sentences(partes[0].text)[0]
    scenes: list[Scene] = [con_historia(escena_frase("Caso", "caso", ROTULOS["caso"], partes, tema_txt=tema(lesson), pause_after_s=0.6))]
    if idea:
        scenes.append(escena_frase("Idea", "idea", ROTULOS["idea_detras"], [_fixed("idea_detras"), Part(idea, f"leccion.{origen}")], skip_parts=1, pause_after_s=0.4))
    scenes.append(escena_credito(book))
    matiz = escena_matiz(lesson, MATIZ_CORTO if breve else MATIZ_ENTERO)
    if matiz:
        scenes.append(matiz)
    scenes.append(escena_cierre(book, recuerda=idea))  # el caso abre; lo que se lleva uno es la idea
    return _base(
        book,
        key=_clave("caso", k, lesson),
        format="caso",
        tipo="caso",
        title=lesson.titulo,
        lesson_id=lesson.id,
        leccion_n=k,
        scenes=scenes,
        summary=partes[0].text,
        gancho=gancho,
        gancho_origen="leccion.cuerpo",
        titulo_pub=arranque_literal(f"Un caso: {titulo_corto(lesson.titulo)}", 16),
        descripcion_pub=_descripcion(book, [partes[0].text, f"La idea detrás: {idea}" if idea else "", _matiz_pub(lesson)]),
        etiquetas_pub=_etiquetas(book, lesson),
        portada={"tag": ROTULOS["caso"], "text": arranque_literal(gancho, PORTADA_PALABRAS), "tema": tema(lesson)},
    )


def _otras_figuras(lesson: Lesson) -> list[Scene]:
    """Los demás esquemas de la lección (pocas tienen más de uno), recorridos enteros tras el principal. Solo en la
    pieza «a fondo»: la corta enseña uno."""
    out: list[Scene] = []
    for cual in range(1, min(3, len(lesson.main_diagrams()))):
        out += _sin_pie_repetido(escenas_figura(lesson, max_words=FIGURA_FONDO, cual=cual), lesson)
    return out


# ───────────────────────── enumeraciones del propio texto ─────────────────────────
# Cuando un párrafo enumera («por tres razones. Primero, … Segundo, … Tercero, …» o «(1) … (2) … (3) …»), la
# enumeración se ve: una lista numerada junto al texto, y cada punto se enciende cuando la voz llega a él. La lista
# no añade nada: cada rótulo es el arranque literal de su punto, cortado donde el propio texto pone el signo
# (punto, dos puntos, punto y coma, interrogación), o solo su ordinal si ese arranque es largo.
_ORDINALES = (("primero", "primera"), ("segundo", "segunda"), ("tercero", "tercera"), ("cuarto", "cuarta"), ("quinto", "quinta"), ("sexto", "sexta"))
_FIN_PUNTO = ".:;?!…"
ENUMERA_ROTULO = 7  # palabras, como mucho, del rótulo de un punto
ENUMERA_TOTAL = 30  # y entre todos los rótulos
_NUMERAL = re.compile(r"^\((\d)\)$")


def _es_inicio(tokens: list[str], i: int) -> bool:
    return i == 0 or tokens[i - 1][-1:] in _FIN_PUNTO


def _rotulo_punto(tokens: list[str], i: int, tope: int, desde: int = 0) -> str:
    """El arranque literal del punto que empieza en `i`, hasta el primer signo que lo cierra; '' si no cierra a tiempo."""
    for j in range(i + desde, min(len(tokens), tope, i + desde + ENUMERA_ROTULO)):
        sigue = tokens[j + 1 : j + 3]
        ante_numeral = bool(sigue) and bool(_NUMERAL.match(sigue[0]) or (len(sigue) > 1 and sigue[0] in ("y", "o", "e", "u") and _NUMERAL.match(sigue[1])))
        if tokens[j][-1:] in _FIN_PUNTO or (tokens[j].endswith(",") and ante_numeral):
            return " ".join(tokens[i + desde : j + 1]).rstrip(".:;,…")
    return ""


def enumeracion(tokens: list[str]) -> list[tuple[int, str]]:
    """Los puntos de una enumeración que el propio texto marca: [(índice de la palabra donde empieza, rótulo literal)].

    Vale «Primero, … Segundo, …» (el ordinal abre frase y lleva coma o dos puntos) y «(1) … (2) …». Tienen que ir
    en orden desde el primero y ser entre dos y seis. [] si no hay una enumeración clara.
    """
    puntos: list[int] = []
    for i, tok in enumerate(tokens):
        k = len(puntos)
        if k < len(_ORDINALES) and tok[-1:] in ",:" and tok[:-1].lower() in _ORDINALES[k] and _es_inicio(tokens, i):
            puntos.append(i)
    if 2 <= len(puntos) <= 6:
        fines = puntos[1:] + [len(tokens)]
        rotulos = [_rotulo_punto(tokens, i, fin) if not tokens[i].endswith(":") else "" for i, fin in zip(puntos, fines)]
        if all(rotulos) and sum(T.n_words(r) for r in rotulos) <= ENUMERA_TOTAL:
            return list(zip(puntos, rotulos))  # con algún arranque largo solo quedaría «Primero», «Segundo»…: un dibujo que no dice nada
    puntos = []
    for i, tok in enumerate(tokens):
        m = _NUMERAL.match(tok)
        if m and int(m.group(1)) == len(puntos) + 1:
            puntos.append(i)
    if 2 <= len(puntos) <= 6:
        fines = puntos[1:] + [len(tokens)]
        rotulos = [_rotulo_punto(tokens, i, fin, desde=1) for i, fin in zip(puntos, fines)]
        rotulos = [re.sub(r"\s+[yo]$", "", r) for r in rotulos]  # «…, y (5) …»: la conjunción es del enlace, no del punto
        if all(rotulos) and sum(T.n_words(r) for r in rotulos) <= ENUMERA_TOTAL:
            return list(zip(puntos, rotulos))
    return _lista_tras_dos_puntos(tokens)


SERIE_ROTULO = 4  # palabras, como mucho, de cada término de una serie


def _lista_tras_dos_puntos(tokens: list[str]) -> list[tuple[int, str]]:
    """Una serie corta escrita como tal: «…: tarea (qué haces), tiempo (cuándo), técnica (cómo) y equipo (con quién).»
    → sus términos, literales y sin la aclaración entre paréntesis. Exige dos puntos delante, de tres a seis términos de
    pocas palabras, comas entre ellos, conjunción antes del último y que la frase acabe ahí."""
    for i, tok in enumerate(tokens[:-3]):
        if not tok.endswith(":"):
            continue
        puntos: list[int] = []
        rotulos: list[str] = []
        actual: list[str] = []
        ini, hondo, conj, bien = i + 1, 0, False, False
        for j in range(i + 1, len(tokens)):
            t = tokens[j]
            if not hondo and t in ("y", "e", "o", "u") and (actual or puntos):
                if conj:
                    break  # dos conjunciones: no se sabe dónde acaba cada término
                conj = True
                if actual:
                    puntos.append(ini)
                    rotulos.append(" ".join(actual))
                actual, ini = [], j + 1
                continue
            abre = hondo == 0 and t.startswith("(")
            if hondo == 0 and not abre:
                actual.append(t.rstrip(",.;"))
            hondo = max(0, hondo + t.count("(") - t.count(")"))
            if hondo:
                continue
            if t[-1:] in ".;":
                puntos.append(ini)
                rotulos.append(" ".join(actual))
                bien = True
                break
            if t[-1:] in ":?!…—" or (conj and t.endswith(",")):
                break
            if t.endswith(","):
                puntos.append(ini)
                rotulos.append(" ".join(actual))
                actual, ini = [], j + 1
        if bien and conj and 3 <= len(puntos) <= 6 and all(1 <= T.n_words(r) <= SERIE_ROTULO and not re.search(r"[(){}«»\"—]", r) for r in rotulos):
            return list(zip(puntos, rotulos))
    return []


def _con_iconos_de_rotulo(piezas: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Cada rótulo con su icono, si lo tienen todos: una lista mitad números y mitad iconos diría que hay dos clases de cosas."""
    tabla = iconos_de_palabras()["rotulos"]
    iconos = [tabla.get(p["t"]) for p in piezas]
    return [{**p, "icon": i} for p, i in zip(piezas, iconos)] if piezas and all(iconos) else piezas


def _con_lista(scene: Scene, puntos: list[tuple[int, str]], patron: str, todas: bool = False) -> Scene:
    """Pone junto al texto de una escena una lista de rótulos literales; cada uno se enciende en su palabra
    (o están todos encendidos desde el principio, con `todas`). La página de texto se acorta para que quepan."""
    rotulos = sum(T.n_words(r) for _, r in puntos)
    pagina = max(PAGINA_MIN, min(PAGINA, EN_PANTALLA - rotulos))
    salto = _repaginar(scene, pagina)
    fig = {"pieces": _con_iconos_de_rotulo([{"t": r, "tone": "x"} for _, r in puntos]), "patron": patron}
    scene.view.update({"fig": fig, "fig_on": list(range(len(puntos))) if todas else [], "fig_act": -1})
    if todas:
        return scene
    encendidas: list[int] = []
    for j, (i, _) in enumerate(puntos):
        encendidas.append(j)
        cambio = {"fig_on": list(encendidas), "fig_act": j}
        antes = [b for b in scene.beats if b.at_word is not None and b.at_word <= salto + i]
        (antes[-1].patch if antes else scene.view).update(cambio)
    return scene


def enumerar(scene: Scene) -> bool:
    """Si el texto de la escena enumera, dibuja su lista: entra con la frase que la presenta. Hasta entonces sigue el
    esquema que hubiera (o el emblema), que vuelve en el párrafo siguiente. Devuelve si lo ha hecho."""
    if scene.kind != "c-frase":
        return False
    puntos = enumeracion(list(scene.view.get("words") or []))
    if not puntos:
        return False
    antes = [(-1, scene.view)] + [(b.at_word or 0, b.patch) for b in scene.beats]
    fig, cambios = scene.view.get("fig"), [(i, {k: v[k] for k in ("fig_on", "fig_act")}) for i, v in antes if "fig_act" in v]
    _con_lista(scene, puntos, "enumera")
    salto = len(scene.narration.split()) - len(scene.view["words"])
    presenta = max(0, puntos[0][0] - 1)  # la palabra de los dos puntos, o la que haya justo antes
    pagina = next(n for n, (a, b) in enumerate(scene.view["pages"]) if a <= presenta < b)
    entrada = next((k for k, b in enumerate(scene.beats) if b.patch.get("page") == pagina and b.at_word is not None and b.at_word >= salto), None) if pagina else None
    if entrada is None:
        return True  # la presenta la primera frase: la lista está desde el principio
    scene.beats[entrada].patch = {"fig": scene.view["fig"], "fig_on": [], "fig_act": -1, **scene.beats[entrada].patch}
    for k in ("fig", "fig_on", "fig_act"):
        scene.view.pop(k)
    if fig:
        scene.view.update({"fig": fig, **cambios[0][1]})
        for i, cambio in cambios[1:]:
            previos = [b for b in scene.beats[:entrada] if (b.at_word or 0) <= i]
            if i < (scene.beats[entrada].at_word or 0):
                (previos[-1].patch if previos else scene.view).update(cambio)
    return True


_PORCIENTO = re.compile(r"^\d{1,3}([.,]\d+)?\s?%$")


def dibujar_porcentajes(scene: Scene) -> bool:
    """La página que da un porcentaje lo dibuja: cien puntos y encendidos los que dice la cifra, que es la del texto.
    Al pasar de página vuelve lo que hubiera (el esquema, la lista o el emblema)."""
    from .compartir_frames import dato_de_pagina

    if scene.kind != "c-frase" or scene.view.get("foto") or scene.view.get("style") == "pregunta":
        return False
    palabras, paginas = scene.view.get("words") or [], scene.view.get("pages") or []
    datos = {}
    for n, (a, b) in enumerate(paginas):
        dato = dato_de_pagina(palabras, a, b)
        if dato and _PORCIENTO.match(dato[1]) and 0 < float(dato[1].rstrip(" %").replace(",", ".")) <= 100:
            datos[n] = dato
    if not datos:
        return False
    CLAVES = ("fig", "fig_on", "fig_act")
    lo_de_antes = {"fig": scene.view.get("fig"), "fig_on": scene.view.get("fig_on") or [], "fig_act": scene.view.get("fig_act", -1)}
    puesto = False
    for paso in [scene.view, *(b.patch for b in scene.beats)]:
        lo_de_antes.update({k: paso[k] for k in CLAVES if k in paso})
        n = paso.get("page", 0)
        if n in datos:
            i, cifra = datos[n]
            dicho = i < int(paso.get("shown") or 0)
            paso.update({"fig": {"pieces": [{"t": cifra, "tone": "x"}], "patron": "porciento"}, "fig_on": [0] if dicho else [], "fig_act": 0 if dicho else -1})
            puesto = True
        elif puesto:
            paso.update(lo_de_antes)
            puesto = False
    return True


VINETA = (2, 4)  # cuántas cosas nombradas en una página hacen una viñeta, y cuántas caben
_BORDES = "«»\"“”'(){}[]¿?¡!.,;:…—–"


def cosas_nombradas(palabras: list[str], a: int, b: int) -> list[tuple[int, str, str]]:
    """Lo dibujable que la voz nombra entre las palabras `a` y `b`: (posición, palabra tal cual, icono). Cada icono, una vez."""
    dic = iconos_de_palabras()
    limpias = [w.strip(_BORDES).lower() for w in palabras]
    out: list[tuple[int, str, str]] = []
    for i in range(a, min(b, len(palabras))):
        icono = dic["palabras"].get(limpias[i])
        if not icono or any(icono == x[2] for x in out):
            continue
        hecha = any(
            limpias[k : k + len(e)] == e for e in dic["salvo"] for k in range(max(0, i - len(e) + 1), i + 1) if k + len(e) > i
        )
        if not hecha:
            out.append((i, palabras[i].strip(_BORDES), icono))
    return out


GIRO = (8, 10)  # palabras, como mucho, de lo que se niega y de lo que se afirma
_CORTA = re.compile(r"[.,;:?!…—]$")
_COPULA = {"es", "son", "era", "eran", "fue", "fueron", "ser", "sería", "está", "están"}


def giro(palabras: list[str], a: int, b: int) -> list[tuple[int, str]]:
    """«No es A, sino B» entre las palabras `a` y `b`: [(dónde, A), (dónde, B)], literales y sin el verbo. [] si no está claro:
    otra negación por medio, un «no solo… sino también» (que suma, no opone), un inciso, o partes demasiado largas."""
    ligeras = [w.strip(_BORDES).lower() for w in palabras]
    for k in range(a + 2, b - 1):
        if ligeras[k] != "sino":
            continue
        no = next((i for i in range(k - 1, a - 1, -1) if ligeras[i] in ("no", "ni", "nunca", "tampoco")), None)
        if no is None or ligeras[no] != "no" or "también" in ligeras[k + 1 : k + 3] or {"solo", "sólo", "solamente", "únicamente", "tanto", "simplemente"} & set(ligeras[no + 1 : k]):
            continue
        if any(_CORTA.search(w) for w in palabras[no + 1 : k - 1]) or "—" in palabras[no + 1 : k] or any(x in ("no", "ni") for x in ligeras[a:no] if x):
            continue
        fin = next((i + 1 for i in range(k + 1, b) if _CORTA.search(palabras[i]) or (i + 1 < b and palabras[i + 1].startswith(("—", "(")))), b)
        if not _CORTA.search(palabras[fin - 1]) and not (fin < b) or (palabras[fin - 1].endswith(",") and fin - k > 4):
            continue  # la frase sigue: lo que se afirma quedaría a medias
        if any(c in "".join(palabras[no + 1 : fin]) for c in "«»\"“”()"):
            continue  # con comillas o paréntesis, un trozo suelto quedaría cojo
        ini_a, ini_b = no + 1, k + 1
        if ligeras[ini_a] in _COPULA and ligeras[ini_b] == "que":
            continue  # «no es X, sino que Y»: Y no se entiende sin ese «que»
        if ligeras[ini_a] in _COPULA:
            ini_a += 1
        if ligeras[ini_b] == "que" or ligeras[ini_b] in _COPULA:
            ini_b += 1
        if 1 <= k - ini_a <= GIRO[0] and 1 <= fin - ini_b <= GIRO[1]:
            return [(ini_a, " ".join(palabras[ini_a:k]).strip(" ,.;:—")), (k, " ".join(palabras[ini_b:fin]).strip(" ,.;:—"))]
    return []


# Palabras que hablan del texto o de quien lo cuenta, no de la idea: dibujar un libro porque se dice «el libro» no explica nada.
NO_ES_ARGUMENTO = frozenset(
    "libro libros capítulo capítulos artículo artículos página páginas autor autora autores lectura lector lectores pregunta preguntas pregúntate "
    "respuesta respuestas estudio estudios investigación investigaciones investigador investigadores escribe escribir escribió escrito anota anotar "
    "ejemplo ejemplos idea ideas dato datos periodistas texto textos nota notas biblioteca medir tiempo vez veces persona personas gente mundo "
    "tema temas palabra palabras semana semanas día días año años mes meses hora horas mira piensa".split()
)


def ideas_centrales(scenes: list[Scene]) -> set[str]:
    """Las raíces de lo que la lección defiende: su título, su idea, las piezas de su esquema y su respuesta."""
    textos: list[str] = []
    for s in scenes:
        if s.section in ("Idea", "Respuesta"):
            textos.append(s.narration)
        textos += [str(s.view.get("tema") or ""), str((s.view.get("fig") or {}).get("title") or "")]
        for p in [*(s.view.get("pieces") or []), *((s.view.get("fig") or {}).get("pieces") or [])]:
            textos.append(str(p.get("t") or ""))
    return {_raiz(w) for t in textos for w in _limpias(t.split())}


def dibujar_lo_nombrado(scenes: list[Scene], centrales: set[str] | None = None) -> int:
    """Que el dibujo cuente lo que la voz nombra, con los iconos del diccionario y la palabra literal, en su palabra.

    - Una página que nombra varias cosas las dibuja una a una (`vineta`), en lugar del emblema o de un esquema del que esa
      página no nombra ninguna pieza. Al pasar de página vuelve lo que hubiera. El esquema se ve siempre al estrenarse.
    - Una que corrige algo («no es A, sino B») lo dibuja así (`giro`): A se tacha y entra B cuando la voz dice «sino».
    - Una que da una cifra la enseña en grande (`dato`), cuando la voz la dice.
    - Con `centrales` (las ideas de la lección) solo cuenta lo que es parte de la idea, una vez por pieza, y una cosa suelta no
      se dibuja: una palabra con su icono al lado no explica nada. Sin ellas, el emblema se transforma en lo que se nombra.
    - Un esquema del que no se habla en dos páginas seguidas se retira hasta que se le vuelve a nombrar.
    Las preguntas no: un dibujo podría dar la respuesta. Devuelve cuántas viñetas ha puesto."""
    from .compartir_frames import dato_de_pagina

    puestas, vistos = 0, set()
    dibujados: set[str] = set()
    quieto = 0  # páginas seguidas con un esquema del que no se dice nada
    for scene in scenes:
        v = scene.view
        if scene.kind != "c-frase" or v.get("foto") or v.get("historia") or v.get("style") == "pregunta":
            continue
        palabras, paginas = v.get("words") or [], v.get("pages") or []
        salto = len(scene.narration.split()) - len(palabras)
        # Lo que se ve en cada página, tal como estaba.
        CLAVES = ("fig", "fig_on", "fig_act")
        ahora: dict[str, Any] = {"fig": v.get("fig"), "fig_on": v.get("fig_on") or [], "fig_act": v.get("fig_act", -1)}
        pasos = [v, *(b.patch for b in scene.beats)]
        figs: dict[int, list[dict[str, Any]]] = {}
        antes: list[dict[str, Any]] = []
        # Páginas en las que la voz nombra una pieza. Que siga encendida la de la página anterior no cuenta.
        nombra = {int(p.get("page") or 0) for p in pasos if (p.get("fig_act") if p.get("fig_act") is not None else -1) >= 0}
        for paso in pasos:
            ahora = {**ahora, **{k: paso[k] for k in CLAVES if k in paso}}
            antes.append(ahora)
            figs.setdefault(int(paso.get("page") or 0), []).append(ahora)
        vinetas: dict[int, list[tuple[int, str, str]]] = {}
        giros: set[int] = set()
        datos: set[int] = set()
        sueltas: list[tuple[int, str, str]] = []
        en_emblema: set[int] = set()  # páginas en las que el esquema deja el sitio a la única cosa que se nombra
        for n, (a, b) in enumerate(paginas):
            vistas = figs.get(n) or []
            if not vistas:
                continue
            fig = next((x["fig"] for x in vistas if x["fig"]), None)
            if fig:
                marca = json.dumps([fig.get("patron"), [p.get("t") for p in fig.get("pieces") or []]], ensure_ascii=False)
                estrena = marca not in vistos
                vistos.add(marca)
                if estrena or fig.get("patron") in ("enumera", "nombres", "porciento") or n in nombra:
                    quieto = 0
                    continue
                quieto += 1
            vuelta = giro(palabras, a, b)
            if vuelta:
                vinetas[n] = [(i, t, "") for i, t in vuelta]
                giros.add(n)
                continue
            dato = dato_de_pagina(palabras, a, b)
            if dato:
                # Con lo que cuenta, si va detrás: «10.000 horas» dice más que «10.000».
                i, cifra = dato
                que = palabras[i + 1].strip(_BORDES) if i + 1 < b and not _CORTA.search(palabras[i]) else ""
                junto = f"{palabras[i].strip(_BORDES)} {que}"
                vinetas[n] = [(i, junto if cifra in junto and len(que) > 3 and que.isalpha() and que.islower() and que not in ("para", "como", "entre", "según", "sobre", "desde", "hasta", "sino", "cuando", "pero") else cifra, "")]
                datos.add(n)
                continue
            cosas = cosas_nombradas(palabras, a, b)
            if centrales is not None:
                cosas = [c for c in cosas if c[1].lower() not in NO_ES_ARGUMENTO and _limpias([c[1]])[0] in centrales and c[2] not in dibujados]
            cosas = cosas[: VINETA[1]]
            if len(cosas) >= VINETA[0]:
                vinetas[n] = cosas
                dibujados |= {c[2] for c in cosas}
            elif centrales is not None:
                if fig and quieto > 1:
                    en_emblema.add(n)
            elif cosas and (not fig or ICONOS.get(str(v.get("style") or ""))):
                sueltas.append(cosas[0])
                if fig:
                    en_emblema.add(n)
        if not vinetas and not sueltas and not en_emblema:
            continue
        puestas += len(vinetas)
        cosas_escena = list(dict.fromkeys(i for _, _, i in sueltas))
        if cosas_escena:
            v["cosas"] = cosas_escena
            v["cosas_t"] = {i: t for _, t, i in reversed(sueltas)}
        puesto = False
        for paso, era in zip(pasos, antes):
            n = int(paso.get("page") or 0)
            if n in vinetas:
                if n in giros:
                    dibujo = {"pieces": [{"t": t, "tone": tono} for (_, t, _), tono in zip(vinetas[n], ("mute", "x"))], "patron": "giro"}
                elif n in datos:
                    dibujo = {"pieces": [{"t": vinetas[n][0][1], "tone": "x"}], "patron": "dato"}
                else:
                    dibujo = {"pieces": [{"t": t, "tone": "x", "icon": i} for _, t, i in vinetas[n]], "patron": "vineta"}
                inicio = paginas[n][0]
                # Al entrar la página no se ha dicho nada; en cada grupo, lo dicho hasta su primera palabra.
                desde = int((paso.get("hot") or [inicio])[0]) if paso is not v else 0
                hechas = [j for j, (i, _, _) in enumerate(vinetas[n]) if i < desde]
                paso.update({"fig": dibujo, "fig_on": hechas, "fig_act": hechas[-1] if hechas else -1})
                puesto = True
            elif n in en_emblema:
                paso.update({"fig": None, "fig_on": [], "fig_act": -1})
                puesto = True
            elif puesto:
                paso.update(era)
                puesto = False
        nuevos: list[tuple[int, dict[str, Any]]] = []
        for cosas in vinetas.values():
            nuevos += [(i, {"fig_on": list(range(j + 1)), "fig_act": j}) for j, (i, _, _) in enumerate(cosas)]
        for i, _, icono in sueltas:
            nuevos.append((i, {"cosa": icono}))
        for i, cambio in nuevos:
            _en_su_palabra(scene, salto + i, cambio)
        # Una página después de la suya, el emblema vuelve a ser el del momento.
        con_cosa = {next(n for n, (a, b) in enumerate(paginas) if a <= i < b) for i, _, _ in sueltas}
        for paso in pasos:
            n = paso.get("page")
            if n and n not in con_cosa and n - 1 in con_cosa and not paso.get("cosa"):
                paso["cosa"] = None
    return puestas


# De cuántas maneras puede dibujarse cada esquema sin cambiar lo que dice («» = la de siempre). Las que no caben con muchas
# piezas, o en vertical, se saltan (`_formas_que_caben`).
FORMAS: dict[str, tuple[str, ...]] = {
    "contraste": ("", "balanza", "bifurcacion"),
    "cadena": ("", "escalera", "secuencia", "engranajes"),
    "radial": ("", "panal"),
    "vineta": ("", "trazo", "cartas", "secuencia"),
    "nombres": ("", "secuencia", "cartas"),
    "enumera": ("", "cartas", "panal"),
    "ambitos": ("", "panal"),
    "emblema": ("", "poligono", "rayos"),
}
FORMAS_ANCHAS = {"escalera", "engranajes"}  # las piezas van en fila: en vertical no caben sus rótulos


def variar_formas(scenes: list[Scene], semilla: str, vertical: bool = False) -> None:
    """Turna las formas de cada dibujo para que un vídeo no repita siempre la misma. Un esquema conserva la suya mientras
    dura la sección, o dos escenas seguidas en una sección larga: cambiar en cada frase obligaría a reconocerlo de nuevo."""
    turno = {k: sum(map(ord, semilla + k)) for k in FORMAS}
    actual: dict[str, tuple[str, str]] = {}  # esquema → (forma, sección)
    usos: dict[str, int] = {}

    def forma(patron: str, n: int, marca: str, seccion: str, nueva_escena: bool) -> str:
        if patron not in FORMAS:
            return ""
        caben = [x for x in FORMAS[patron] if not (vertical and x in FORMAS_ANCHAS) and not (x in ("balanza", "bifurcacion") and n != 2) and not (x in FORMAS_ANCHAS and n > 5) and not (x == "panal" and not 3 <= n <= 6)]
        antes = actual.get(marca)
        if antes and antes[1] == seccion and not (nueva_escena and usos.get(marca, 0) >= 2):
            usos[marca] = usos.get(marca, 0) + nueva_escena
            return antes[0]
        turno[patron] += 1
        usos[marca] = 1
        actual[marca] = (caben[turno[patron] % len(caben)], seccion)
        return actual[marca][0]

    for k, scene in enumerate(scenes):
        if scene.kind == "c-figura":
            v = scene.view
            marca = json.dumps([v.get("patron"), [p.get("t") for p in v.get("pieces") or []]], ensure_ascii=False)
            v["forma"] = forma(str(v.get("patron")), len(v.get("pieces") or []), marca, scene.section, False)
            continue
        if scene.kind != "c-frase":
            continue
        v = scene.view
        if not v.get("historia"):
            v["forma"] = forma("emblema", 0, f"emblema {k}", scene.section, False)
        estrenada: set[str] = set()
        for paso in [v, *(b.patch for b in scene.beats)]:
            fig = paso.get("fig")
            if not fig or fig.get("guion"):
                continue
            marca = json.dumps([fig.get("patron"), [p.get("t") for p in fig.get("pieces") or []]], ensure_ascii=False)
            f = forma(str(fig.get("patron")), len(fig.get("pieces") or []), marca, scene.section, marca not in estrenada)
            estrenada.add(marca)
            paso["fig"] = {**fig, "forma": f}


def _en_su_palabra(scene: Scene, palabra: int, cambio: dict[str, Any]) -> None:
    """Aplica un cambio justo cuando la voz llega a esa palabra: en el paso que ya haya ahí o en uno nuevo."""
    if palabra <= 0:
        scene.view.update(cambio)
        return
    previos = [k for k, b in enumerate(scene.beats) if b.at_word is not None and b.at_word <= palabra]
    if previos and scene.beats[previos[-1]].at_word == palabra:
        scene.beats[previos[-1]].patch.update(cambio)
        return
    scene.beats.insert(previos[-1] + 1 if previos else 0, Beat(at_word=palabra, patch=cambio))


DETALLE_PALABRAS = (25, 140)  # un apartado de ampliación va entero o no va
DETALLES_MAX = 260  # palabras de ampliación, como mucho, en una pieza


def escenas_detalles(lesson: Lesson, max_words: int = DETALLES_MAX) -> list[Scene]:
    """Los apartados de ampliación que algunas lecciones traen (`detalles`): cada uno con su título, que la voz dice
    y la pantalla deja de rótulo, y su texto **entero**. Van en su orden mientras quepan; uno que alude a la web, que
    está en otro idioma o que repite un párrafo del cuerpo no entra."""
    cuerpo = {T.norm(p) for p in T.paragraphs(lesson.cuerpo)}
    out: list[Scene] = []
    total = 0
    for d in lesson.detalles:
        titulo = T.clean(d.get("titulo"))
        parrafos = T.paragraphs(d.get("cuerpo"))
        texto = " ".join(parrafos)
        w = T.n_words(texto)
        if not titulo or not (DETALLE_PALABRAS[0] <= w <= DETALLE_PALABRAS[1]) or total + w > max_words:
            continue
        if ANCLA_SERIE.search(texto) or ANCLA_WEB.search(titulo) or parece_ingles(texto) or any(T.norm(p) in cuerpo for p in parrafos):
            continue
        for n, parrafo in enumerate(parrafos):
            partes = ([Part(_punto(titulo), "leccion.detalles")] if n == 0 else []) + [Part(parrafo, "leccion.detalles")]
            scene = escena_frase("Ampliación", "explica", ROTULOS["detalle"], partes, skip_parts=1 if n == 0 else 0, tema_txt=titulo, pause_after_s=0.55)
            enumerar(scene)
            out.append(scene)
        total += w
    return out


def preguntas_autonomas(lesson: Lesson) -> list[Question]:
    """Las preguntas de la lección que se entienden solas, de la más fácil a la más difícil (ver `pregunta_autonoma`)."""
    primera = pregunta_autonoma(lesson)
    if not primera:
        return []
    resto = Lesson(id=lesson.id, titulo=lesson.titulo, orden=lesson.orden, cuerpo=lesson.cuerpo, preguntas=[q for q in lesson.preguntas if q.id != primera.id])
    return [primera] + preguntas_autonomas(resto)


def escenas_comprueba_otra(lesson: Lesson, primera: Question | None = None) -> list[Scene]:
    """Una segunda pregunta, distinta de la primera, para el final de la pieza larga: volver a recordar al cabo de un
    rato fija más que hacerlo una sola vez. Vacío si no hay otra que se entienda sola y pregunte por otra cosa."""
    qs = preguntas_autonomas(lesson)
    if len(qs) < 2:
        return []
    primera = primera or qs[0]
    for q in [x for x in qs if x.id != primera.id]:
        if cubre(q.opciones[q.correcta], primera.opciones[primera.correcta], 0.6) or cubre(q.texto, primera.texto, 0.7):
            continue
        solo = Lesson(id=lesson.id, titulo=lesson.titulo, orden=lesson.orden, cuerpo=lesson.cuerpo, preguntas=[q])
        return escenas_comprueba(solo, rotulo=ROTULOS["comprueba2"])
    return []


AMBITOS = (2, 5)  # cuántos ámbitos de aplicación hacen falta para enseñarlos, y cuántos caben


def con_ambitos(scene: Scene, lesson: Lesson) -> Scene:
    """Junto a «qué probar», los ámbitos donde la lección dice que se aplica (`dominio_aplicacion`), tal cual están
    escritos. Solo se ven: la voz no los lee. Si la práctica enumera sus pasos, manda la enumeración."""
    ambitos = list(dict.fromkeys(T.clean(e) for e in lesson.etiquetas if T.clean(e)))
    if scene.view.get("fig") or not (AMBITOS[0] <= len(ambitos) <= AMBITOS[1]) or any(T.n_words(a) > 4 or parece_ingles(a) for a in ambitos):
        return scene
    _con_lista(scene, [(0, a) for a in ambitos], "ambitos", todas=True)
    scene.view["fig"]["kicker"] = ROTULOS["ambitos"]
    return scene


def pieza_fondo(book: Book, index: int, breve: bool = False) -> Pieza | None:
    """La lección entera, suelta: la idea → de dónde sale → **todo el cuerpo**, párrafo a párrafo → el esquema leído
    entero → el matiz completo → qué probar → cierre. De dos a cuatro minutos; para YouTube, LinkedIn o quien quiera
    entender la idea y no solo oírla. No resume ni elige: lo que la lección explica, en su orden."""
    lesson = book.lessons[index]
    k = index + 1
    idea, origen = hilo(lesson)
    if origen == "titulo":
        return None  # sin cuerpo no hay nada que contar a fondo
    explicacion = escenas_explicacion(lesson, None, ya_dicho=(idea,))
    if sum(T.n_words(s.narration) for s in explicacion) < 60:
        return None  # con tan poco cuerpo, la pieza «idea» ya lo dice todo
    # Abrir con lo concreto: la anécdota aprobada de la lección o el párrafo que ella misma presenta como caso, entero.
    # Después, la idea («La idea detrás.»); el párrafo ya contado no se repite en la explicación.
    abre: list[Part] = []
    if FONDO_GANCHO:
        caso = caso_parrafo(lesson, [], GANCHO_PALABRAS)
        abre = [p for p in anecdota_partes(lesson) if T.n_words(p.text) <= GANCHO_PALABRAS] or ([caso] if caso else [])
        if abre and len(explicacion) > 2:
            explicacion = [s for s in explicacion if T.clean(s.narration) != T.clean(abre[0].text)]
        else:
            abre = []
    figura = escenas_figura(lesson, max_words=FIGURA_FONDO)
    acompanar(explicacion, figura)  # el esquema, a la vista mientras se explica; después se recorre entero igualmente
    for scene in explicacion:
        enumerar(scene)  # un párrafo que enumera enseña su propia lista en lugar del esquema
    if abre:
        cabeza = [
            _con_foto(escena_frase("Caso", "caso", ROTULOS["caso"], abre, tema_txt=tema(lesson), pause_after_s=0.5), foto_de("leccion", lesson.id)),
            escena_credito(book),
            escena_frase("Idea", "idea", ROTULOS["idea_detras"], [_fixed("idea_detras"), Part(idea, f"leccion.{origen}")], skip_parts=1, pause_after_s=0.4),
        ]
    else:
        cabeza = [
            _con_foto(escena_frase("Idea", "idea", ROTULOS["fondo"], [Part(idea, f"leccion.{origen}")], tema_txt=tema(lesson), pause_after_s=0.4), foto_de("leccion", lesson.id)),
            escena_credito(book),
        ]
    scenes: list[Scene] = [
        *cabeza,
        *(predice := escenas_predice(lesson) if FONDO_V2 else []),
        *explicacion,
        *_sin_pie_repetido(figura, lesson),
        *_otras_figuras(lesson),
        *escenas_detalles(lesson),  # lo que la lección amplía en apartados propios
        *escenas_comprueba(_solo(lesson, [q0]) if (q0 := pregunta_de_arranque(lesson) if predice else None) else lesson, rotulo=ROTULOS["resuelve" if predice else "comprueba"], ya_hecha=bool(predice)),  # antes de seguir: ¿se ha entendido? (recordar activamente fija la idea)
    ]
    conexion = escena_conexion(lesson)
    if conexion:
        scenes.append(conexion)  # la idea, situada entre otros autores, antes de su matiz
    matiz = escena_matiz(lesson, 10**6)
    if matiz:
        enumerar(matiz)
        scenes.append(matiz)
    practica = practica_partes(lesson, 10**6)
    if practica:
        escena = escena_frase("Práctica", "practica", ROTULOS["practica"], practica, pause_after_s=0.5)
        enumerar(escena)
        scenes.append(con_ambitos(escena, lesson))
    scenes += escenas_comprueba_otra(lesson, q0)  # antes de irse, otra vez: ¿qué queda?
    volver_a_la_figura(scenes, explicacion, figura)
    abrir_con_la_figura(scenes, explicacion, figura)
    for escena in scenes:
        dibujar_porcentajes(escena)
    if FONDO_V2:
        repaso = escena_repaso(figura)
        if repaso:
            scenes.append(repaso)
        con_indice(scenes)
    if FONDO_VOZ2:
        for sc in scenes:
            if sc.narration and (sc.section == "Matiz" or (sc.section == "Pregunta" and sc.kind == "c-frase")):
                sc.view["voz"] = VOZ_EDGE_2  # otra voz para quien pregunta y para la nota de la biblioteca
    scenes.append(escena_cierre(book, recuerda=idea))
    return _base(
        book,
        key=_clave("fondo", k, lesson),
        format="fondo",
        tipo="fondo",
        title=lesson.titulo,
        lesson_id=lesson.id,
        leccion_n=k,
        scenes=scenes,
        summary=idea,
        gancho=idea,
        gancho_origen=f"leccion.{origen}",
        titulo_pub=arranque_literal(f"A fondo: {titulo_corto(lesson.titulo)}", 16),
        descripcion_pub=_descripcion(book, [idea, _matiz_pub(lesson)]),
        etiquetas_pub=_etiquetas(book, lesson),
        portada={"tag": ROTULOS["fondo"], "text": arranque_literal(idea, PORTADA_PALABRAS), "tema": tema(lesson), **_portada_dibujada(lesson, explicacion)},
    )


PORTADA_DIBUJO = 14  # palabras, como mucho, entre los rótulos del esquema que va en la miniatura


def _portada_dibujada(lesson: Lesson, explicacion: list[Scene]) -> dict[str, Any]:
    """La miniatura con el dibujo de la lección en lugar de la frase entera: el tema en grande y el esquema. {} si no hay
    esquema a la vista o tiene demasiado texto para leerse pequeño."""
    fig = next((s.view["fig"] for s in explicacion if (s.view.get("fig") or {}).get("title")), None)
    if not fig or T.n_words(tema(lesson)) > 7 or sum(T.n_words(str(p["t"])) for p in fig["pieces"]) > PORTADA_DIBUJO:
        return {}
    return {"fig": {k: v for k, v in fig.items() if k != "title"}, "fig_on": list(range(len(fig["pieces"]))), "fig_act": -1}


def pieza_libro(book: Book) -> Pieza | None:
    """El libro en una frase y en sus ideas centrales: el mapa verificado de `datos/mapas.json`."""
    mapa = book.mapa or {}
    nodos = [n for n in (mapa.get("nodos") or []) if isinstance(n, dict) and T.clean(n.get("etiqueta"))]
    cierre = T.clean(mapa.get("cierre"))
    if len(nodos) < 3 or not cierre or parece_ingles(cierre):
        return None
    n = len(nodos)
    rotulo = ROTULOS["libro"].format(n=n)
    scenes: list[Scene] = [
        escena_frase("Libro", "idea", ROTULOS["libro_frase"], [Part(_punto(cierre), "mapa.cierre")], pause_after_s=0.4),
        escena_credito(book, "libro", n=n, rotulo=rotulo),
    ]
    etiquetas = [T.clean(x.get("etiqueta")) for x in nodos]
    for i, nodo in enumerate(nodos):
        etiqueta = etiquetas[i].rstrip(".")
        texto = T.clean(nodo.get("texto")).rstrip(".")
        scenes.append(
            Scene(
                "c-nodo",
                "Ideas",
                {"kicker": rotulo, "index": i, "n": n, "icon": nodo.get("icono"), "label": etiqueta, "text": texto},
                [Part(f"{etiqueta}." + (f" {texto}." if texto else ""), "mapa.nodos")],
                pause_after_s=0.3,
            )
        )
    scenes.append(escena_frase("Cierre", "idea", ROTULOS["une"], [_fixed("une"), Part(_punto(cierre), "mapa.cierre")], skip_parts=1, pause_after_s=0.5))
    scenes.append(escena_cierre(book, "cta_libro", recuerda=cierre))
    return _base(
        book,
        key="libro",
        format="libro",
        tipo="libro",
        title=book.titulo,
        scenes=scenes,
        summary=cierre,
        gancho=cierre,
        gancho_origen="mapa.cierre",
        titulo_pub=arranque_literal(f"{titulo_corto(book.titulo)} en {n} ideas", 16),
        descripcion_pub=_descripcion(book, [_punto(cierre), " · ".join(etiquetas)]),
        etiquetas_pub=_etiquetas(book),
        portada={"tag": rotulo, "text": arranque_literal(cierre, PORTADA_PALABRAS), "tema": ""},
    )


RECORRIDO_MIN = 3  # lecciones con idea redactada que hacen falta para recorrer un libro
RECORRIDO_IDEA = 34  # palabras: la idea de cada lección se ve entera, de una vez
RECORRIDO_ABRE = (6, 45)  # la descripción del libro, entera, si cabe


def _paradas(book: Book) -> list[tuple[int, Lesson, str, str]]:
    """Las lecciones que caben en un recorrido: las que tienen su idea redactada y se ve entera de una vez."""
    paradas: list[tuple[int, Lesson, str, str]] = []
    for i, lesson in enumerate(book.lessons):
        idea, origen = hilo(lesson)
        if origen in ("idea_clave", "cita_memorable") and T.n_words(idea) <= RECORRIDO_IDEA and not ANCLA_SERIE.search(idea) and not parece_ingles(lesson.titulo):
            paradas.append((i, lesson, idea, origen))
    return paradas


def _abre_libro(book: Book) -> str:
    """La descripción del libro, si cabe entera y se entiende fuera de la web; si no, cadena vacía."""
    abre = T.clean(book.descripcion)
    return abre if RECORRIDO_ABRE[0] <= T.n_words(abre) <= RECORRIDO_ABRE[1] and not parece_ingles(abre) and not ANCLA_WEB.search(abre) else ""


def _escenas_paradas(paradas: list[tuple[int, Lesson, str, str]], rotulo: str) -> list[Scene]:
    n = len(paradas)
    scenes: list[Scene] = []
    for k, (i, lesson, idea, origen) in enumerate(paradas):
        titulo = T.clean(lesson.titulo).rstrip(".")
        scenes.append(
            Scene(
                "c-nodo",
                "Ideas",
                {"kicker": rotulo, "index": k, "n": n, "icon": ICONOS["idea"], "label": titulo, "text": idea, "espera": True},
                [Part(f"{titulo}.", f"leccion[{i + 1}].titulo"), Part(idea, f"leccion[{i + 1}].{origen}")],
                [Beat({"espera": False}, at_word=T.n_words(titulo))],  # primero el título; la idea entra cuando la voz llega a ella
                pause_after_s=0.45,
            )
        )
    return scenes


def _con_ruta(scenes: list[Scene]) -> list[Scene]:
    """Las paradas de cada tramo de ideas comparten su recorrido: cada una conoce los iconos de las demás."""
    for seccion in dict.fromkeys(s.section for s in scenes if s.kind == "c-nodo"):
        tramo = [s for s in scenes if s.kind == "c-nodo" and s.section == seccion]
        for s in tramo:
            s.view["ruta"] = [x.view.get("icon") for x in tramo]
    return scenes


def pieza_presentacion(book: Book) -> Pieza | None:
    """La muestra del libro: su presentación y su recorrido en una sola pieza.

    Abre con el libro en una frase (el cierre del mapa), dice de qué va (la descripción), enseña sus ideas centrales
    (las etiquetas del mapa, sin su texto: el desarrollo viene después) y recorre las lecciones, cada una con su idea
    literal. Cierra con la frase que las une. Todo es texto del corpus; sin mapa, es el recorrido."""
    paradas = _paradas(book)
    if len(paradas) < RECORRIDO_MIN:
        return None
    mapa = book.mapa or {}
    cierre = T.clean(mapa.get("cierre"))
    cierre = "" if not cierre or parece_ingles(cierre) else cierre
    nodos = [n for n in (mapa.get("nodos") or []) if isinstance(n, dict) and T.clean(n.get("etiqueta"))]
    rotulo = ROTULOS["presentacion"]
    abre = _abre_libro(book)
    scenes: list[Scene] = []
    if cierre:
        scenes.append(escena_frase("Libro", "idea", ROTULOS["libro_frase"], [Part(_punto(cierre), "mapa.cierre")], pause_after_s=0.4))
    scenes.append(escena_credito(book, rotulo=rotulo))
    if abre:
        scenes.append(escena_frase("Libro", "idea", ROTULOS["de_que_va"], [Part(_punto(abre), "libro.descripcion")], pause_after_s=0.4))
    if cierre and len(nodos) >= 3:
        m = len(nodos)
        for i, nodo in enumerate(nodos):
            etiqueta = T.clean(nodo.get("etiqueta")).rstrip(".")
            scenes.append(Scene("c-nodo", "Mapa", {"kicker": ROTULOS["libro"].format(n=m), "index": i, "n": m, "icon": nodo.get("icono"), "label": etiqueta, "text": ""}, [Part(f"{etiqueta}.", "mapa.nodos")], pause_after_s=0.2))
    scenes.extend(_escenas_paradas(paradas, rotulo))
    if cierre:
        scenes.append(escena_frase("Cierre", "idea", ROTULOS["une"], [_fixed("une"), Part(_punto(cierre), "mapa.cierre")], skip_parts=1, pause_after_s=0.5))
    gancho = cierre or abre or paradas[0][2]
    scenes.append(escena_cierre(book, "cta_libro", recuerda=cierre or gancho))
    return _base(
        book,
        key="presentacion",
        format="presentacion",
        tipo="presentacion",
        title=book.titulo,
        scenes=scenes,
        summary=gancho,
        gancho=gancho,
        gancho_origen="mapa.cierre" if cierre else "libro.descripcion" if abre else f"leccion[{paradas[0][0] + 1}].{paradas[0][3]}",
        titulo_pub=arranque_literal(f"Idea a idea: {titulo_corto(book.titulo)}", 16),
        descripcion_pub=_descripcion(book, [_punto(cierre or abre) if (cierre or abre) else "", " · ".join(T.clean(l.titulo).rstrip(".") for _, l, _, _ in paradas)]),
        etiquetas_pub=_etiquetas(book),
        portada={"tag": rotulo, "text": arranque_literal(gancho, PORTADA_PALABRAS), "tema": ""},
    )


def pieza_recorrido(book: Book) -> Pieza | None:
    """El libro, lección a lección: el título de cada una y **su idea, literal** (la `idea_clave` o la idea redactada
    por la app). Abre con la descripción del libro y, si el libro tiene mapa, cierra con la frase que une las ideas.

    No resume: enumera lo que cada lección ya dice en una frase. Una lección sin idea redactada (o con una idea
    demasiado larga para verse entera) no entra, y el recuento que se ve es el de las que entran."""
    paradas = _paradas(book)
    if len(paradas) < RECORRIDO_MIN:
        return None
    rotulo = ROTULOS["recorrido"]
    scenes: list[Scene] = []
    abre = _abre_libro(book)
    if abre:
        scenes.append(escena_frase("Libro", "idea", ROTULOS["de_que_va"], [Part(_punto(abre), "libro.descripcion")], pause_after_s=0.4))
    scenes.append(escena_credito(book, rotulo=rotulo))
    scenes.extend(_escenas_paradas(paradas, rotulo))
    cierre = T.clean((book.mapa or {}).get("cierre"))
    if cierre and not parece_ingles(cierre):
        scenes.append(escena_frase("Cierre", "idea", ROTULOS["une"], [_fixed("une"), Part(_punto(cierre), "mapa.cierre")], skip_parts=1, pause_after_s=0.5))
    else:
        cierre = ""
    gancho = abre or paradas[0][2]
    scenes.append(escena_cierre(book, "cta_libro", recuerda=cierre or gancho))
    return _base(
        book,
        key="recorrido",
        format="recorrido",
        tipo="recorrido",
        title=book.titulo,
        scenes=scenes,
        summary=gancho,
        gancho=gancho,
        gancho_origen="libro.descripcion" if abre else f"leccion[{paradas[0][0] + 1}].{paradas[0][3]}",
        titulo_pub=arranque_literal(f"Idea a idea: {titulo_corto(book.titulo)}", 16),
        descripcion_pub=_descripcion(book, [_punto(abre) if abre else "", " · ".join(T.clean(l.titulo).rstrip(".") for _, l, _, _ in paradas)]),
        etiquetas_pub=_etiquetas(book),
        portada={"tag": rotulo, "text": arranque_literal(gancho, PORTADA_PALABRAS), "tema": ""},
    )


# ───────────────────────── el plan de un libro ─────────────────────────

@dataclass
class Plan:
    piezas: list[Pieza]
    omitidas: list[Omitida]
    orden: list[str]  # claves en el orden de publicación sugerido


_MOTIVO = {
    "idea": "la lección no tiene idea redactada, su arranque solo habla del libro y su figura no se puede recorrer: no hay arco que contar",
    "pregunta": "la lección no tiene una pregunta que se entienda sin la lección delante",
    "practica": "la aplicación práctica no cabe en una pieza, o la lección no tiene una idea que poner detrás",
    "caso": "la lección no cuenta un caso concreto («Un ejemplo:», «Imagina que…»), o no tiene idea redactada que ilustrar",
    "libro": "el libro no tiene mapa con frase de cierre en datos/mapas.json",
    "fondo": "la lección no tiene cuerpo suficiente (o solo se entiende dentro de la serie) para una pieza larga",
    "recorrido": "el libro tiene menos de tres lecciones con una idea redactada que quepa entera en pantalla",
    "presentacion": "el libro tiene menos de tres lecciones con una idea redactada que quepa entera en pantalla",
}


def _huella_gancho(texto: str) -> str:
    return " ".join(T.content_tokens(texto))


def plan_libro(book: Book, tipos: tuple[str, ...] | list[str] = TIPOS, solo_leccion: int | None = None, breve: bool = False) -> Plan:
    """Todas las piezas de un libro, sin ganchos repetidos, y el orden en que conviene publicarlas."""
    piezas: list[Pieza] = []
    omitidas: list[Omitida] = []
    if "libro" in tipos and solo_leccion is None:
        p = pieza_libro(book)
        if p:
            piezas.append(p)
        else:
            omitidas.append(Omitida("libro", 0, book.titulo, _MOTIVO["libro"]))
    if "recorrido" in tipos and solo_leccion is None:
        p = pieza_recorrido(book)
        if p:
            piezas.append(p)
        else:
            omitidas.append(Omitida("recorrido", 0, book.titulo, _MOTIVO["recorrido"]))
    if "presentacion" in tipos and solo_leccion is None:
        p = pieza_presentacion(book)
        if p:
            piezas.append(p)
        else:
            omitidas.append(Omitida("presentacion", 0, book.titulo, _MOTIVO["presentacion"]))
    indices = range(len(book.lessons)) if solo_leccion is None else [solo_leccion]
    constructores = {"idea": pieza_idea, "pregunta": pieza_pregunta, "practica": pieza_practica, "caso": pieza_caso, "fondo": pieza_fondo}
    for i in indices:
        for tipo in constructores:
            if tipo not in tipos:
                continue
            p = constructores[tipo](book, i, breve)
            if p:
                piezas.append(p)
            else:
                omitidas.append(Omitida(tipo, i + 1, book.lessons[i].titulo, _MOTIVO[tipo]))

    # Dos piezas no pueden abrir igual: la segunda se cae (y queda anotada). La pieza «a fondo» es otra cosa
    # (la versión larga de la idea): abre como ella a propósito y solo se compara con las demás «a fondo».
    vistos: dict[str, str] = {}
    unicas: list[Pieza] = []
    for p in piezas:
        prefijo = f"{p.tipo}·" if p.tipo in ("fondo", "recorrido", "presentacion") else ""  # las versiones largas abren como las cortas a propósito
        h = prefijo + _huella_gancho(p.gancho)
        if h.removeprefix(prefijo) and h in vistos:
            omitidas.append(Omitida(p.tipo, p.leccion_n, p.title, f"abre igual que «{vistos[h]}»"))
            continue
        vistos[h] = p.key
        unicas.append(p)
    return Plan(unicas, omitidas, orden_sugerido(unicas))


def orden_sugerido(piezas: list[Pieza]) -> list[str]:
    """Orden de publicación: el libro primero; después dos ideas y una pieza de otro tipo de una lección ya vista.

    Así el formato cambia de un día a otro y dos piezas de la misma lección no salen seguidas.
    """
    libro = [p.key for p in piezas if p.tipo in ("presentacion", "libro")]
    ideas = [p for p in piezas if p.tipo == "idea"]
    otras = sorted((p for p in piezas if p.tipo in ("pregunta", "practica", "caso", "fondo")), key=lambda p: (p.leccion_n, p.tipo))
    # Se alternan pregunta, práctica, caso y la versión a fondo en lo posible.
    colas = [[p for p in otras if p.tipo == t] for t in ("pregunta", "practica", "caso", "fondo")]
    cola: list[Pieza] = []
    while any(colas):
        for c in colas:
            if c:
                cola.append(c.pop(0))
    orden = list(libro)
    al_final = [p.key for p in piezas if p.tipo == "recorrido"]  # el repaso del libro, cuando ya se han visto sus ideas
    ultima_leccion = 0
    desde_otra = 0
    while ideas or cola:
        if ideas and (desde_otra < 2 or not cola):
            p = ideas.pop(0)
            desde_otra += 1
        else:
            # una pieza de una lección ya presentada y distinta de la que acaba de salir
            j = next((i for i, c in enumerate(cola) if c.leccion_n != ultima_leccion and (not ideas or c.leccion_n < ideas[0].leccion_n)), 0)
            p = cola.pop(j)
            desde_otra = 0
        orden.append(p.key)
        ultima_leccion = p.leccion_n
    return orden + al_final


def motivo_libro(book: Book) -> int:
    """Motivo gráfico del libro (0-3): con el acento del eje, hace reconocibles las piezas de un mismo libro."""
    return int(hashlib.sha256(book.id.encode("utf-8")).hexdigest(), 16) % 4


# ───────────────────────── publicación ─────────────────────────

def _rotulo_tipo(p: Pieza) -> str:
    return ROTULOS[p.tipo].format(n=sum(1 for s in p.scenes if s.kind == "c-nodo"))


def _recorta(texto: str, max_chars: int) -> str:
    """El texto si cabe; si no, su arranque literal hasta donde quepa, por palabras enteras, con «…»."""
    t = " ".join(str(texto).split())
    if len(t) <= max_chars:
        return t
    return t[: max_chars - 1].rsplit(" ", 1)[0].rstrip(" ,;:—–(") + "…"


def textos_por_red(p: Pieza) -> dict[str, dict[str, str]]:
    """El texto que acompaña al vídeo, a la medida de cada red. Mismo material (título, descripción, etiquetas:
    corpus y `ROTULOS`), distinta longitud. No lleva enlaces: no caducan y cada cuenta pone el suyo."""
    etiquetas = p.etiquetas_pub
    parrafos = [x for x in p.descripcion_pub.split("\n\n") if x]
    credito = next((x for x in parrafos if x.startswith("Del libro «")), "")
    cuerpo = [x for x in parrafos if x != credito and not x.startswith(ROTULOS["marca"])]
    breve = " ".join(etiquetas[:4])
    # Donde el espacio es poco, el libro va con su título corto (un prefijo literal del título).
    credito_corto = f"Del libro «{titulo_corto(p.book_title)}»" + (f", de {p.book_author}." if p.book_author else ".")
    x_cola = f" {credito_corto} {' '.join(etiquetas[:2])}".rstrip()
    # La pieza larga no es un Short: va a YouTube como vídeo normal.
    youtube = ("youtube", _recorta(p.titulo_pub, 100)) if p.tipo == "fondo" else ("youtube_shorts", _recorta(p.titulo_pub, 92) + " #Shorts")
    return {
        youtube[0]: {
            "titulo": youtube[1],
            "descripcion": p.descripcion_pub + "\n\n" + " ".join(etiquetas),
        },
        "tiktok": {"texto": _recorta(f"{p.titulo_pub}. {credito_corto}", 150 - len(breve) - 1) + " " + breve},
        "instagram_reels": {"texto": "\n\n".join([p.titulo_pub, *cuerpo, credito, " ".join(etiquetas)])},
        "linkedin": {"texto": "\n\n".join([*cuerpo, credito, ROTULOS["marca"] + " · " + ROTULOS["lema"].lower(), " ".join(etiquetas[:5])])},
        "x": {"texto": _recorta(p.gancho, max(40, 280 - len(x_cola))) + x_cola},
        "whatsapp": {"texto": f"{_recorta(p.gancho, 220)}\n{credito_corto}"},
    }


def texto_publicacion(p: Pieza, duracion_s: float = 0.0) -> str:
    """Lo que acompaña al vídeo al subirlo: título, descripción y etiquetas, y debajo la versión de cada red."""
    lineas = [p.titulo_pub, "", p.descripcion_pub, "", " ".join(p.etiquetas_pub)]
    if duracion_s:
        lineas += ["", f"({_rotulo_tipo(p)} · {duracion_s:.0f} s)"]
    nombres = {"youtube": "YouTube", "youtube_shorts": "YouTube Shorts", "tiktok": "TikTok", "instagram_reels": "Instagram Reels", "linkedin": "LinkedIn", "x": "X", "whatsapp": "WhatsApp"}
    for red, campos in textos_por_red(p).items():
        lineas += ["", "", f"── {nombres[red]} " + "─" * 30]
        for campo, valor in campos.items():
            lineas += ["", f"[{campo}]", valor] if len(campos) > 1 else ["", valor]
    return "\n".join(lineas).rstrip() + "\n"


def guion_markdown(p: Pieza) -> str:
    """Guion legible para revisar una pieza antes de renderizarla: qué se oye, qué se ve y de qué campo sale."""
    from .compartir_frames import estados, palabras_en_pantalla

    lineas = [
        f"# Pieza «{p.tipo}» · {p.title}",
        "",
        f"- **Libro:** {p.book_title}" + (f" — {p.book_author}" if p.book_author else ""),
        f"- **Gancho** ({p.gancho_origen}): {p.gancho}",
        f"- **Palabras:** {p.total_words} · **duración estimada:** ~{p.estimated_seconds:.0f} s",
        f"- **Título de publicación:** {p.titulo_pub}",
        "",
        "---",
        "",
    ]
    for i, s in enumerate(p.scenes, start=1):
        maximo = max((palabras_en_pantalla(s.kind, v) for v in estados(s)), default=0)
        lineas.append(f"## {i}. {s.view.get('kicker') or s.kind} · `{s.kind}` (~{s.estimated_seconds:.0f} s · hasta {maximo} palabras a la vista)")
        lineas.append("")
        if s.kind == "c-figura":
            spec = s.view.get("spec") or {}
            lineas.append(f"**En pantalla:** silueta del esquema «{spec.get('titulo', '')}» ({spec.get('plantilla', '?')}), modo {s.view.get('mode')}")
        elif s.kind == "c-pausa":
            lineas.append(f"*Silencio de {s.hold_s:.0f} s con la pregunta a la vista y cuenta atrás.*")
        for part in s.parts:
            lineas.append(f"> {part.text}  \n> <sub>{part.origin}</sub>")
        lineas.append("")
    return "\n".join(lineas)
