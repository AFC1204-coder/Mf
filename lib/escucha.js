/**
 * Modo escucha: una cola de lecciones de cualquier libro, dónde se quedó cada audio y qué cuenta como escuchado.
 * Lógica pura; interfaz: escucha-ui.js. UMD: window.Escucha / module.exports.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Escucha = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX = 60, OIDA = 0.8, MARGEN_INICIO = 10, MARGEN_FIN = 15;

  function normalizar(ids) {
    const v = new Set();
    (Array.isArray(ids) ? ids : []).forEach(x => { if (typeof x === 'string' && x && v.size < MAX) v.add(x); });
    return [...v];
  }
  const anadir = (cola, ids) => normalizar(normalizar(cola).concat(ids));
  const quitar = (cola, id) => normalizar(cola).filter(x => x !== id);
  function mover(cola, id, delta) {
    const c = normalizar(cola), i = c.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= c.length) return c;
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  }
  /** La que va después de `id`; null si es la última o no está en la cola. */
  function siguiente(cola, id) {
    const c = normalizar(cola), i = c.indexOf(id);
    return i < 0 ? null : c[i + 1] || null;
  }

  /**
   * «Lo que tengo a medias»: la lección que toca de cada libro empezado y sin acabar, el más reciente primero.
   * o.lecs, o.leidas (ids, la más reciente primero), o.dejados (ids), o.conAudio(lec) → bool, o.max.
   */
  function aMedias(o) {
    const leidas = new Set(o.leidas || []), dejados = new Set(o.dejados || []);
    const porId = new Map((o.lecs || []).map(l => [l.id, l])), porLibro = new Map();
    (o.lecs || []).forEach(l => { if (!porLibro.has(l.libro_id)) porLibro.set(l.libro_id, []); porLibro.get(l.libro_id).push(l); });
    const libros = [];
    (o.leidas || []).forEach(id => { const l = porId.get(id); if (l && !libros.includes(l.libro_id)) libros.push(l.libro_id); });
    const out = [];
    libros.filter(b => !dejados.has(b)).forEach(b => {
      const l = porLibro.get(b).slice().sort((x, y) => (x.orden || 0) - (y.orden || 0)).find(x => !leidas.has(x.id));
      if (l && (!o.conAudio || o.conAudio(l))) out.push(l.id);
    });
    return out.slice(0, o.max || 8);
  }

  /** Segundo desde el que seguir: el guardado, salvo que sea de otra lección o esté casi al principio o al final. */
  function reanudar(pos, id, duracion) {
    const s = pos && pos.id === id ? Number(pos.s) || 0 : 0;
    if (s < MARGEN_INICIO || (Number.isFinite(duracion) && s > duracion - MARGEN_FIN)) return 0;
    return s;
  }

  /** Segundos realmente sonados entre dos avisos del reproductor: los saltos (adelantar o volver) no cuentan. */
  function sonado(antes, ahora, velocidad) {
    const d = ahora - antes;
    return d > 0 && d <= 2 * (velocidad || 1) ? d : 0;
  }
  const oida = (segundos, duracion) => duracion > 0 && segundos / duracion >= OIDA;

  /** ¿Toca apagar? `fin` = marca de tiempo, 'leccion' (al acabar esta) o null. */
  const apagar = (fin, ahora, acabo) => (fin === 'leccion' ? !!acabo : !!fin && ahora >= fin);

  return { MAX, OIDA, normalizar, anadir, quitar, mover, siguiente, aMedias, reanudar, sonado, oida, apagar };
});
