/**
 * Listas de libros y lecciones — la parte pura.
 * Una lista es una selección con nombre, una nota opcional y elementos en orden (libros enteros o lecciones sueltas).
 * Sirve para organizar la biblioteca y para empaquetar una selección en un archivo HTML autónomo que se puede
 * mandar a otra persona: el archivo lleva SOLO lo elegido, sin enlaces ni datos del resto de la biblioteca.
 *
 * UMD: window.Listas en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Listas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_LISTAS = 50, MAX_ITEMS = 500, MAX_NOMBRE = 60, MAX_NOTA = 400;
  const TIPOS = ['libro', 'leccion'];

  const texto = (s, max) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
  const parrafo = (s, max) => String(s == null ? '' : s).replace(/\r/g, '').trim().slice(0, max);

  function nuevoId(ahora, azar) {
    const a = Math.floor(Number.isFinite(azar) ? azar * 1679616 : Math.random() * 1679616);
    return 'l' + Math.floor(ahora || Date.now()).toString(36) + a.toString(36).padStart(4, '0');
  }

  /** Limpia lo que venga del almacenamiento: solo listas y elementos válidos, sin repetidos ni excesos. */
  function normalizar(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [], ids = new Set();
    for (const l of raw) {
      if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !l.id || ids.has(l.id)) continue;
      const nombre = texto(l.nombre, MAX_NOMBRE);
      if (!nombre) continue;
      ids.add(l.id);
      const vistos = new Set(), items = [];
      for (const it of Array.isArray(l.items) ? l.items : []) {
        if (!it || !TIPOS.includes(it.t) || typeof it.id !== 'string' || !it.id) continue;
        const k = it.t + ':' + it.id;
        if (vistos.has(k)) continue;
        vistos.add(k);
        const item = { t: it.t, id: it.id };
        const nota = texto(it.nota, MAX_NOTA);
        if (nota) item.nota = nota;
        items.push(item);
        if (items.length >= MAX_ITEMS) break;
      }
      out.push({ id: l.id, nombre, nota: texto(l.nota, MAX_NOTA), ts: Number(l.ts) || 0, items });
      if (out.length >= MAX_LISTAS) break;
    }
    return out;
  }

  const tocar = (l, ahora) => Object.assign({}, l, { ts: ahora || Date.now() });
  const cambiar = (listas, id, fn) => listas.map(l => (l.id === id ? fn(l) : l));

  /** Crea una lista. Devuelve { listas, lista } (lista es null si el nombre está vacío o hay demasiadas). */
  function crear(listas, nombre, ahora, azar) {
    const base = normalizar(listas), n = texto(nombre, MAX_NOMBRE);
    if (!n || base.length >= MAX_LISTAS) return { listas: base, lista: null };
    const lista = { id: nuevoId(ahora, azar), nombre: n, nota: '', ts: ahora || Date.now(), items: [] };
    return { listas: base.concat([lista]), lista };
  }

  function renombrar(listas, id, nombre, ahora) {
    const n = texto(nombre, MAX_NOMBRE);
    return n ? cambiar(listas, id, l => tocar(Object.assign({}, l, { nombre: n }), ahora)) : listas;
  }

  function ponerNota(listas, id, nota, ahora) {
    return cambiar(listas, id, l => tocar(Object.assign({}, l, { nota: texto(nota, MAX_NOTA) }), ahora));
  }

  function borrar(listas, id) { return listas.filter(l => l.id !== id); }

  function anadir(listas, id, tipo, itemId, ahora) {
    if (!TIPOS.includes(tipo) || !itemId) return listas;
    return cambiar(listas, id, l => {
      if (l.items.some(i => i.t === tipo && i.id === itemId) || l.items.length >= MAX_ITEMS) return l;
      return tocar(Object.assign({}, l, { items: l.items.concat([{ t: tipo, id: itemId }]) }), ahora);
    });
  }

  function quitar(listas, id, tipo, itemId, ahora) {
    return cambiar(listas, id, l => tocar(Object.assign({}, l, {
      items: l.items.filter(i => !(i.t === tipo && i.id === itemId))
    }), ahora));
  }

  /** Sube (delta -1) o baja (delta +1) un elemento una posición. */
  function mover(listas, id, tipo, itemId, delta, ahora) {
    return cambiar(listas, id, l => {
      const i = l.items.findIndex(x => x.t === tipo && x.id === itemId), j = i + delta;
      if (i < 0 || j < 0 || j >= l.items.length) return l;
      const items = l.items.slice();
      [items[i], items[j]] = [items[j], items[i]];
      return tocar(Object.assign({}, l, { items }), ahora);
    });
  }

  function ponerNotaItem(listas, id, tipo, itemId, nota, ahora) {
    return cambiar(listas, id, l => tocar(Object.assign({}, l, {
      items: l.items.map(i => {
        if (!(i.t === tipo && i.id === itemId)) return i;
        const n = texto(nota, MAX_NOTA), c = { t: i.t, id: i.id };
        if (n) c.nota = n;
        return c;
      })
    }), ahora));
  }

  /** Ids de las listas que contienen ese libro o esa lección. */
  function listasCon(listas, tipo, itemId) {
    return listas.filter(l => l.items.some(i => i.t === tipo && i.id === itemId)).map(l => l.id);
  }

  /**
   * Convierte los elementos de una lista en entradas leíbles, en orden: un libro se despliega en todas sus
   * lecciones (por orden); una lección suelta lleva su libro. Lo que ya no exista se cuenta como perdido
   * y una lección que aparezca dos veces (suelta y dentro de un libro) sale solo una.
   */
  function resolver(lista, libros, lecs) {
    const porLibro = new Map(libros.map(l => [l.id, l]));
    const lecPorId = new Map(lecs.map(l => [l.id, l]));
    const vistas = new Set(), entradas = [];
    let perdidos = 0;
    for (const it of (lista && lista.items) || []) {
      if (it.t === 'libro') {
        const libro = porLibro.get(it.id);
        if (!libro) { perdidos++; continue; }
        const ls = lecs.filter(x => x.libro_id === libro.id && !vistas.has(x.id))
          .sort((a, b) => (a.orden || 0) - (b.orden || 0));
        ls.forEach(x => vistas.add(x.id));
        entradas.push({ tipo: 'libro', libro, lecciones: ls, nota: it.nota || '' });
      } else {
        const lec = lecPorId.get(it.id), libro = lec && porLibro.get(lec.libro_id);
        if (!lec || !libro) { perdidos++; continue; }
        if (vistas.has(lec.id)) continue;
        vistas.add(lec.id);
        entradas.push({ tipo: 'leccion', libro, lecciones: [lec], nota: it.nota || '' });
      }
    }
    return { entradas, perdidos };
  }

  function resumen(resuelto) {
    const libros = new Set(), lecciones = new Set();
    for (const e of resuelto.entradas) {
      libros.add(e.libro.id);
      e.lecciones.forEach(l => lecciones.add(l.id));
    }
    return { libros: libros.size, lecciones: lecciones.size };
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parrafos = s => parrafo(s, 20000).split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');

  const CSS = `
:root{color-scheme:light dark;--bg:#faf8f3;--fg:#1f1b14;--mut:#6d6557;--ac:#8a6a1c;--bd:#e3dccb;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#121110;--fg:#ece6d8;--mut:#a39a86;--ac:#c9a84c;--bd:#2e2a22;--card:#1a1814}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.65 Georgia,'Times New Roman',serif}
main{max-width:42rem;margin:0 auto;padding:2rem 1.25rem 4rem}
h1{font-size:1.9rem;line-height:1.2;margin:0 0 .4rem}h2{font-size:1.25rem;margin:3rem 0 .2rem;color:var(--ac)}
h3{font-size:1.15rem;margin:2.2rem 0 .3rem}.mut{color:var(--mut);font-size:.9rem}
.nota{border-left:3px solid var(--ac);padding:.2rem 1rem;margin:1.2rem 0;color:var(--mut);font-style:italic}
nav ol{padding-left:1.2rem}nav a{color:var(--fg)}nav li{margin:.25rem 0}
article{border-top:1px solid var(--bd);margin-top:2rem;padding-top:.5rem}
.clave{font-weight:700;background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:.8rem 1rem;margin:1rem 0}
.k{font:.7rem/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--ac);margin:1.4rem 0 .3rem}
footer{margin-top:4rem;border-top:1px solid var(--bd);padding-top:1rem}
@media print{body{background:#fff;color:#000}nav{display:none}}`;

  /**
   * Archivo HTML autónomo con solo lo elegido: sin scripts, sin recursos externos, sin enlaces a la biblioteca.
   * opciones: { fecha: 'texto', de: 'nombre opcional' }
   */
  function htmlAutonomo(lista, resuelto, opciones) {
    const op = opciones || {}, r = resumen(resuelto);
    const partes = [];
    const indice = [];
    let n = 0;
    for (const e of resuelto.entradas) {
      if (e.tipo === 'libro') {
        n++;
        partes.push(`<h2 id="e${n}">${esc(e.libro.titulo)}</h2><p class="mut">${esc(e.libro.autor || '')}</p>`);
        if (e.libro.descripcion_breve) partes.push(`<p>${esc(e.libro.descripcion_breve)}</p>`);
        if (e.nota) partes.push(`<p class="nota">${esc(e.nota)}</p>`);
        indice.push(`<li><a href="#e${n}">${esc(e.libro.titulo)}</a></li>`);
      }
      e.lecciones.forEach(l => {
        n++;
        const id = 'e' + n;
        const cab = e.tipo === 'leccion'
          ? `<p class="mut">${esc(e.libro.titulo)} · ${esc(e.libro.autor || '')}</p>` : '';
        const pie = [];
        if (l.idea_clave) pie.push(`<div class="clave">${esc(l.idea_clave)}</div>`);
        const cuerpo = parrafos(l.cuerpo);
        const giro = l.autocorreccion ? `<p class="k">El matiz</p>\n${parrafos(l.autocorreccion)}` : '';
        const hoy = l.aplicacion_practica ? `<p class="k">Para llevártelo</p>\n${parrafos(l.aplicacion_practica)}` : '';
        const idea = l.cita_memorable ? `<p class="k">Idea</p>\n<p><em>${esc(l.cita_memorable)}</em></p>` : '';
        const nota = e.tipo === 'leccion' && e.nota ? `<p class="nota">${esc(e.nota)}</p>` : '';
        partes.push(`<article id="${id}">\n<h3>${esc(l.titulo)}</h3>\n${cab}${nota}${pie.join('')}\n${cuerpo}\n${giro}\n${hoy}\n${idea}\n</article>`);
        indice.push(`<li><a href="#${id}">${esc(l.titulo)}</a></li>`);
      });
    }
    const sub = [`${r.libros} ${r.libros === 1 ? 'libro' : 'libros'}`, `${r.lecciones} ${r.lecciones === 1 ? 'lección' : 'lecciones'}`]
      .concat(op.fecha ? [esc(op.fecha)] : []).join(' · ');
    return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(lista.nombre)}</title><style>${CSS}</style></head>
<body><main>
<p class="k">Mente fría${op.de ? ' · de ' + esc(op.de) : ''}</p>
<h1>${esc(lista.nombre)}</h1><p class="mut">${sub}</p>
${lista.nota ? `<p class="nota">${esc(lista.nota)}</p>` : ''}
<nav aria-label="Contenido"><ol>${indice.join('')}</ol></nav>
${partes.join('\n')}
<footer class="mut">Selección de Mente fría. Este archivo contiene solo los textos de esta lista.</footer>
</main></body></html>`;
  }

  /** Nombre de archivo seguro y legible a partir del nombre de la lista. */
  function nombreArchivo(lista) {
    const base = String(lista && lista.nombre || 'lista').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return 'mente-fria-' + (base || 'lista') + '.html';
  }

  return { MAX_LISTAS, MAX_ITEMS, MAX_NOMBRE, MAX_NOTA, normalizar, crear, renombrar, ponerNota, borrar, anadir, quitar,
    mover, ponerNotaItem, listasCon, resolver, resumen, htmlAutonomo, nombreArchivo, esc };
});
