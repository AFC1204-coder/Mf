/**
 * Marcas de libro: «dejado» (no lo voy a acabar) y la estantería en papel (lo tengo · lo quiero · para regalar).
 * Formato: { idLibro: { d?: 1, p?: 'tengo'|'quiero'|'regalo', n?: 'para quién' } }. Lógica pura; interfaz: estanteria-ui.js.
 * UMD: window.Estanteria / module.exports.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Estanteria = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TIPOS = { tengo: 'Lo tengo', quiero: 'Lo quiero en papel', regalo: 'Para regalar' };
  const MAX_NOTA = 60;

  /** Copia limpia: descarta lo que no reconoce y los libros sin ninguna marca. */
  function normalizar(m) {
    const out = {};
    if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
    Object.keys(m).forEach(id => {
      const x = m[id] || {}, y = {};
      if (x.d) y.d = 1;
      if (Object.prototype.hasOwnProperty.call(TIPOS, x.p)) y.p = x.p;
      if (y.p === 'regalo' && typeof x.n === 'string' && x.n.trim()) y.n = x.n.trim().slice(0, MAX_NOTA);
      if (y.d || y.p) out[id] = y;
    });
    return out;
  }

  const cambiar = (m, id, f) => { const c = normalizar(m); c[id] = f(Object.assign({}, c[id])); return normalizar(c); };
  const dejar = (m, id, si) => cambiar(m, id, x => { if (si) x.d = 1; else delete x.d; return x; });
  /** tipo null la quita. */
  const papel = (m, id, tipo, nota) => cambiar(m, id, x => { delete x.p; delete x.n; if (tipo) { x.p = tipo; if (nota) x.n = nota; } return x; });

  const dejados = m => Object.keys(normalizar(m)).filter(id => m[id].d);

  /** Libros de cada estante, por título, ignorando los que ya no están en la biblioteca. */
  function estantes(m, libros) {
    const c = normalizar(m), por = { tengo: [], quiero: [], regalo: [] };
    (libros || []).forEach(b => { const x = c[b.id]; if (x && x.p) por[x.p].push({ libro: b, nota: x.n || '' }); });
    Object.keys(por).forEach(k => por[k].sort((a, b) => a.libro.titulo.localeCompare(b.libro.titulo, 'es')));
    return por;
  }

  /** Texto para compartir: solo títulos y autores. Nunca a quién se regala ni qué se ha leído. */
  function texto(items, titulosEs) {
    return items.map(({ libro: b }) => `· ${(titulosEs && titulosEs[b.id]) || b.titulo} — ${b.autor}`).join('\n');
  }

  /** Búsqueda en todostuslibros.com (librerías de España): por ISBN si está comprobado; si no, por título y autor. */
  function enlace(libro, isbn, tituloEs) {
    const n = String(isbn || '').replace(/[^0-9X]/gi, '');
    if (isbnValido(n)) return `https://www.todostuslibros.com/busquedas?keyword=${n}`;
    return 'https://www.todostuslibros.com/busquedas?keyword=' + encodeURIComponent(`${tituloEs || libro.titulo} ${libro.autor}`);
  }
  function isbnValido(n) {
    if (!/^97[89]\d{10}$/.test(n)) return false;
    return n.split('').reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  }

  return { TIPOS, MAX_NOTA, normalizar, dejar, papel, dejados, estantes, texto, enlace, isbnValido };
});
