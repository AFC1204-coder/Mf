/**
 * Cara a cara — dos autores enfrentados sobre una idea, sin texto nuevo.
 * A = el autor de una lección (su idea clave). B = otro autor que la «conexión cruzada» de esa lección
 * presenta EN CONTRASTE con ella. La postura de B es la frase literal de esa conexión (texto ya revisado),
 * que solo se acepta si nombra a B dentro de una construcción de contraste («a diferencia de B»,
 * «contrastarse con B», «B, en cambio», «en sentido contrario»…). Mejor pocos duelos que un duelo falso.
 * Lógica pura (sin red ni DOM). UMD: window.Duelo en el navegador, module.exports en tests.
 * Usa Hilo (lib/hilo.js) para normalizar, ordenar por día y resolver autores.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hilo.js'));
  else root.Duelo = factory(root.Hilo);
})(typeof self !== 'undefined' ? self : this, function (Hilo) {
  'use strict';

  const { norm, hash } = Hilo;
  const tiene = s => !!String(s || '').trim();
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Frases de un texto (respeta paréntesis con puntos dentro de títulos poco habituales; basta para estos textos). */
  const frases = t => String(t || '').split(/(?<=[.!?])\s+(?=[¿¡«"(A-ZÁÉÍÓÚÑ])/).map(s => s.trim()).filter(Boolean);

  const sinAcentos = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Construcción «contraste + autor»: entre la expresión y el apellido solo puede haber otros nombres
  // (palabras con mayúscula, «y», partículas de apellido, comas y paréntesis con títulos).
  const ANTES = /(?:^|[^a-z])(?:contrast(?:a|an|ar|arse|ando|e) con|en contraste con|a diferencia de|frente a|como contrapunto de|choca con|chocaria con|en tension con|discrepa(?:ria)? de|mientras que)\s+/g;
  const PARTICULAS = new Set(['y', 'e', 'de', 'del', 'la', 'van', 'von', 'der', 'da', 'di', 'le', 'mac', 'st.']);
  const soloNombres = gap => {
    const g = gap.replace(/\([^)]*\)/g, ' ').trim();
    if (g.length > 70) return false;
    return g.split(/[\s,]+/).filter(Boolean).every(t => PARTICULAS.has(t.toLowerCase()) || /^[A-Z]/.test(t));
  };
  // Construcción «autor + contraste»: tras el apellido (y su título entre paréntesis) una sola oración de relativo,
  // sin comas, que acaba en la expresión de contraste.
  const DESPUES = /^(?:\s*\([^)]*\))?\s*,?\s*[^.;,()]{0,110}?(?:en cambio|mas optimista|mas pesimista|mas esceptic[oa]|en sentido contrario|en direccion opuesta)(?![a-z])/;

  const NO_CHOQUE = /no es una contradiccion|no se contradice|no hay contradiccion|complementari/;

  /** La frase del cruce que pone a `autor` en contraste con la lección, o null. */
  function fraseContraste(texto, autor) {
    const s = norm(autor);
    if (s.length < 3) return null;
    const reNombre = new RegExp('(^|[^a-z0-9])(' + escRe(s) + ')(?=$|[^a-z0-9])', 'g');
    for (const f of frases(texto)) {
      const orig = sinAcentos(f), low = orig.toLowerCase();
      if (NO_CHOQUE.test(low)) continue;   // el propio texto dice que no es un choque
      const posiciones = [];
      let m;
      reNombre.lastIndex = 0;
      while ((m = reNombre.exec(low))) posiciones.push(m.index + m[1].length);
      if (!posiciones.length) continue;
      for (const pos of posiciones) {
        if (DESPUES.test(low.slice(pos + s.length))) return f;
        ANTES.lastIndex = 0;
        while ((m = ANTES.exec(low))) {
          const fin = m.index + m[0].length;
          if (fin <= pos && soloNombres(orig.slice(fin, pos))) return f;
        }
      }
    }
    return null;
  }

  /**
   * o: { lecs, libros (públicos), dia, vistos?: Set de ids de lección ya enfrentadas }
   * → { a:{lec,libro}, b:{autor, frase, lec?, libro?}, tema } o null
   */
  function elegir(o) {
    const libros = (o.libros || []).filter(b => b && b.publico !== false);
    const libroPorId = new Map(libros.map(b => [b.id, b]));
    const vistos = o.vistos || new Set();
    const semilla = 'duelo' + String(o.dia || '');
    const porLibro = new Map();
    (o.lecs || []).forEach(l => { if (libroPorId.has(l.libro_id)) { if (!porLibro.has(l.libro_id)) porLibro.set(l.libro_id, []); porLibro.get(l.libro_id).push(l); } });

    const cand = (o.lecs || []).filter(l => libroPorId.has(l.libro_id) && tiene(l.idea_clave) && tiene(l.conexion_cruzada)
      && Array.isArray(l.autores_relacionados) && l.autores_relacionados.length);
    cand.sort((x, y) => (vistos.has(x.id) - vistos.has(y.id)) || (hash(semilla + x.id) - hash(semilla + y.id)));

    for (const a of cand) {
      const libroA = libroPorId.get(a.libro_id);
      for (const autor of a.autores_relacionados) {
        if (new RegExp('(^|[^a-z0-9])' + escRe(norm(autor)) + '($|[^a-z0-9])').test(norm(libroA.autor))) continue;   // no contra sí mismo
        const frase = fraseContraste(a.conexion_cruzada, autor);
        if (!frase) continue;
        const b = { autor, frase };
        const lbs = Hilo.librosDeAutor(autor, a.conexion_cruzada, libros).filter(x => x.id !== libroA.id);
        const lec = lbs.length ? Hilo.vozMasCercana(a, lbs, porLibro, new Set(), semilla) : null;
        if (lec) { b.lec = lec; b.libro = libroPorId.get(lec.libro_id); }
        else if (lbs.length && new Set(lbs.map(x => norm(x.autor))).size === 1) b.libro = lbs[0];   // sin lección cercana: su libro
        const tema = (a.dominio_aplicacion || [])[0] || '';
        return { a: { lec: a, libro: libroA }, b, tema };
      }
    }
    return null;
  }

  return { frases, fraseContraste, elegir };
});
