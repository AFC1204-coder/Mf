/**
 * Terminar libros: qué está a punto de acabarse, cuándo se acaba y qué enseñar entonces.
 * Lógica pura (sin DOM). UMD: window.Terminar / module.exports. Interfaz: terminar-ui.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Terminar = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_PENDIENTES = 3, PREGUNTAS = 3;

  const porLibro = lecs => {
    const m = new Map();
    (lecs || []).forEach(l => { if (l && l.id) { if (!m.has(l.libro_id)) m.set(l.libro_id, []); m.get(l.libro_id).push(l); } });
    m.forEach(v => v.sort((a, b) => (a.orden || 0) - (b.orden || 0)));
    return m;
  };

  /**
   * Libros empezados a los que les faltan pocas lecciones y ya van por la mitad o más, el más cercano al final primero.
   * o.libros, o.lecs, o.leidas (Set), o.dejados (ids), o.minutos(lec), o.max.
   */
  function casi(o) {
    const lp = porLibro(o.lecs), dejados = new Set(o.dejados || []), leidas = o.leidas || new Set();
    const out = [];
    (o.libros || []).forEach(b => {
      const ls = lp.get(b.id);
      if (!ls || dejados.has(b.id)) return;
      const faltan = ls.filter(l => !leidas.has(l.id)), hechas = ls.length - faltan.length;
      if (!hechas || !faltan.length || faltan.length > MAX_PENDIENTES || hechas < faltan.length) return;
      out.push({ libro: b, faltan: faltan.length, hechas, total: ls.length, siguiente: faltan[0],
        minutos: faltan.reduce((s, l) => s + (o.minutos ? o.minutos(l) : 0), 0) });
    });
    return out.sort((a, b) => a.faltan - b.faltan || b.hechas / b.total - a.hechas / a.total || a.minutos - b.minutos).slice(0, o.max || 6);
  }

  /** ¿Leer esta lección ha completado el libro? (`leidas` ya la incluye.) */
  function acaba(lec, lecs, leidas) {
    if (!lec) return false;
    const ls = (lecs || []).filter(l => l.libro_id === lec.libro_id);
    return ls.length > 1 && ls.every(l => leidas.has(l.id));
  }

  /** Lo que se enseña al cerrar un libro: sus ideas en orden y hasta tres preguntas, de lecciones distintas si se puede. */
  function cierre(o) {
    const ls = (porLibro(o.lecs).get(o.libro.id) || []);
    const ideas = ls.filter(l => (l.idea_clave || '').trim()).map(l => ({ id: l.id, titulo: l.titulo, idea: l.idea_clave.trim() }));
    const validas = (o.preguntas || []).filter(p => p && p.libro_id === o.libro.id && Array.isArray(p.opciones) && p.opciones.length >= 2 && p.opciones[p.correcta] != null);
    const rnd = o.azar || Math.random, bar = validas.map(p => [rnd(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const usadas = new Set(), sel = [];
    bar.forEach(p => { if (sel.length < PREGUNTAS && p.leccion_id && !usadas.has(p.leccion_id)) { usadas.add(p.leccion_id); sel.push(p); } });
    bar.forEach(p => { if (sel.length < PREGUNTAS && !sel.includes(p)) sel.push(p); });
    return { libro: o.libro, total: ls.length, ideas, preguntas: sel };
  }

  return { MAX_PENDIENTES, casi, acaba, cierre };
});
