/**
 * El hilo de hoy — un tema contado por tres autores de la biblioteca, sin texto nuevo.
 * Parte de una lección con «conexión cruzada» (texto ya escrito y revisado que la relaciona con otros autores)
 * y busca, para dos de esos autores, una lección suya de la biblioteca sobre un tema cercano
 * (comparten `dominio_aplicacion`). Si un apellido es ambiguo (dos autores distintos lo llevan) y el texto de
 * la conexión no cita el título de uno de sus libros, ese autor se descarta: mejor un hilo menos que una voz equivocada.
 * Lógica pura (sin red ni DOM). UMD: window.Hilo en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hilo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VOCES = 2;          // además de la lección de partida
  const INTENTOS = 80;      // candidatas que se prueban como mucho

  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const tiene = s => !!String(s || '').trim();
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Hash estable (FNV-1a) para ordenar de forma determinista según el día. */
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /** Libros del autor citado por `nombre` (apellido o nombre completo), o [] si no está o es ambiguo. */
  function librosDeAutor(nombre, texto, libros) {
    const n = norm(nombre);
    if (n.length < 3) return [];
    const re = new RegExp('(^|[^a-z0-9])' + escRe(n) + '($|[^a-z0-9])');
    const cand = libros.filter(b => re.test(norm(b.autor)));
    const t = norm(texto);
    const enTexto = cand.filter(b => { const tit = norm(String(b.titulo).split(':')[0]); return tit.length >= 6 && t.includes(tit); });
    const autores = new Set(cand.map(b => norm(b.autor)));
    // Un solo autor: si el texto nombra uno de sus libros, ese; si no, cualquiera de los suyos
    if (autores.size <= 1) return enTexto.length ? enTexto : cand;
    // Varios autores con ese apellido: vale solo si el texto cita el título de un libro de uno de ellos
    const citados = new Set(enTexto.map(b => norm(b.autor)));
    return citados.size === 1 ? enTexto : [];
  }

  const comunes = (a, b) => {
    const s = new Set((a || []).map(norm));
    return (b || []).filter(x => s.has(norm(x))).length;
  };

  /** La lección del autor más cercana a la de partida: más temas en común; luego sin leer; luego el azar del día. */
  function vozMasCercana(ancla, librosAutor, porLibro, leidas, semilla) {
    let mejor = null, mejorP = -1;
    librosAutor.forEach(b => (porLibro.get(b.id) || []).forEach(l => {
      if (!tiene(l.idea_clave)) return;
      const p = comunes(ancla.dominio_aplicacion, l.dominio_aplicacion) * 1e10 + (leidas.has(l.id) ? 0 : 1e9) + hash(semilla + l.id) % 1e9;
      if (p > mejorP) { mejorP = p; mejor = l; }
    }));
    return mejor && comunes(ancla.dominio_aplicacion, mejor.dominio_aplicacion) ? mejor : null;
  }

  /**
   * o: { lecs, libros (solo públicos), dia: 'YYYY-MM-DD', leidas?: Set de ids }
   * → { tema, ancla:{lec,libro}, voces:[{lec,libro,autor}], cruce } o null
   */
  function elegir(o) {
    const libros = (o.libros || []).filter(b => b && b.publico !== false);
    const libroPorId = new Map(libros.map(b => [b.id, b]));
    const leidas = o.leidas || new Set();
    const semilla = String(o.dia || '');
    const porLibro = new Map();
    (o.lecs || []).forEach(l => { if (libroPorId.has(l.libro_id)) { if (!porLibro.has(l.libro_id)) porLibro.set(l.libro_id, []); porLibro.get(l.libro_id).push(l); } });

    const candidatas = (o.lecs || []).filter(l => libroPorId.has(l.libro_id) && tiene(l.idea_clave) && tiene(l.conexion_cruzada)
      && Array.isArray(l.autores_relacionados) && l.autores_relacionados.length >= VOCES && Array.isArray(l.dominio_aplicacion) && l.dominio_aplicacion.length);
    // Primero las que aún no has leído; dentro de cada grupo, el orden del día
    candidatas.sort((a, b) => (leidas.has(a.id) - leidas.has(b.id)) || (hash(semilla + a.id) - hash(semilla + b.id)));

    for (const ancla of candidatas.slice(0, INTENTOS)) {
      const libroAncla = libroPorId.get(ancla.libro_id);
      const usados = new Set([norm(libroAncla.autor)]);
      const voces = [];
      for (const nombre of ancla.autores_relacionados) {
        if (voces.length >= VOCES) break;
        const lbs = librosDeAutor(nombre, ancla.conexion_cruzada, libros).filter(b => b.id !== libroAncla.id && !usados.has(norm(b.autor)));
        if (!lbs.length) continue;
        const lec = vozMasCercana(ancla, lbs, porLibro, leidas, semilla);
        if (!lec) continue;
        const libro = libroPorId.get(lec.libro_id);
        usados.add(norm(libro.autor));
        voces.push({ lec, libro, autor: nombre });
      }
      if (voces.length < VOCES) continue;
      // Tema: el dominio de la lección de partida que más comparten las voces
      const tema = ancla.dominio_aplicacion.slice().sort((x, y) =>
        voces.filter(v => comunes([y], v.lec.dominio_aplicacion)).length - voces.filter(v => comunes([x], v.lec.dominio_aplicacion)).length)[0];
      return { tema, ancla: { lec: ancla, libro: libroAncla }, voces, cruce: ancla.conexion_cruzada };
    }
    return null;
  }

  return { VOCES, norm, hash, librosDeAutor, vozMasCercana, elegir };
});
