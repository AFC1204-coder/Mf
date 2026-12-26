/**
 * Temas — agrupa las lecciones por asunto (decidir, pareja, sueño…) en lugar de por los cinco ejes.
 * Lógica pura (sin red ni DOM). Datos: datos/temas.json { temas: [{ id, nombre, ini, choque, ensayo }], lecciones: { idLección: [posiciones en temas] } }.
 * UMD: window.Temas en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Temas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Temas de una lección, el principal primero. */
  const deLeccion = (d, id) => ((d && d.lecciones && d.lecciones[id]) || []).map(i => d.temas[i]).filter(Boolean);

  /** Lecciones de un tema que están en la biblioteca: primero las que lo tienen como tema principal. */
  function lecciones(d, temaId, lecs) {
    const i = d.temas.findIndex(t => t.id === temaId);
    if (i < 0) return [];
    const con = (lecs || []).filter(l => (d.lecciones[l.id] || []).includes(i));
    return con.filter(l => d.lecciones[l.id][0] === i).concat(con.filter(l => d.lecciones[l.id][0] !== i));
  }

  /** Índice: cada tema con cuántas lecciones hay y cuántas has leído, por orden alfabético. */
  function indice(d, lecs, leidas) {
    const n = d.temas.map(() => ({ total: 0, leidas: 0 }));
    (lecs || []).forEach(l => (d.lecciones[l.id] || []).forEach(i => { if (n[i]) { n[i].total++; if (leidas && leidas.has(l.id)) n[i].leidas++; } }));
    return d.temas.map((t, i) => Object.assign({ id: t.id, nombre: t.nombre }, n[i])).filter(t => t.total)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  /** Agrupa por libro, los que más lecciones tienen del tema primero; dentro, por orden del libro. */
  function porLibro(ls) {
    const g = new Map();
    ls.forEach(l => { if (!g.has(l.libro_id)) g.set(l.libro_id, []); g.get(l.libro_id).push(l); });
    return Array.from(g, ([libro_id, lecs]) => ({ libro_id, lecs: lecs.sort((a, b) => (a.orden || 0) - (b.orden || 0)) })).sort((a, b) => b.lecs.length - a.lecs.length);
  }

  /** Para escuchar el tema: las de entrada y después una sin leer por libro, para no repetir autor. */
  function paraEscuchar(d, temaId, lecs, leidas, n) {
    const t = d.temas.find(x => x.id === temaId), ls = lecciones(d, temaId, lecs), hay = new Set(ls.map(l => l.id));
    const out = ((t && t.ini) || []).filter(id => hay.has(id)), libros = new Set(ls.filter(l => out.includes(l.id)).map(l => l.libro_id));
    for (const l of ls) {
      if (out.length >= (n || 8)) break;
      if (out.includes(l.id) || libros.has(l.libro_id) || (leidas && leidas.has(l.id))) continue;
      out.push(l.id); libros.add(l.libro_id);
    }
    return out;
  }

  return { deLeccion, lecciones, indice, porLibro, paraEscuchar };
});
