/* Listas de libros y lecciones: pantalla, hoja «Añadir a lista» y exportación a archivo autónomo.
   La lógica pura vive en lib/listas.js; aquí solo hay pantalla y almacenamiento en este dispositivo. */
(function () {
  'use strict';
  const KEY = 'scs2_listas';
  let abierta = null;          // id de la lista que se está viendo (null = índice)
  let ctxAnadir = null;        // { tipo, id } mientras la hoja está abierta

  const cargar = () => Listas.normalizar(LS.get(KEY, []));
  const guardar = ls => { try { LS.set(KEY, Listas.normalizar(ls)); } catch (e) { toast('No se pudo guardar la lista'); } };
  const esc = Listas.esc;
  const nLec = id => lecs.filter(l => l.libro_id === id).length;

  /* ── Índice y detalle ── */
  function renderListas() {
    const cont = document.getElementById('listas-cont');
    if (!cont) return;
    const ls = cargar();
    if (abierta && !ls.some(l => l.id === abierta)) abierta = null;
    cont.innerHTML = abierta ? detalleHtml(ls.find(l => l.id === abierta)) : indiceHtml(ls);
  }

  function indiceHtml(ls) {
    const filas = ls.map(l => {
      const r = Listas.resumen(Listas.resolver(l, libros, lecs));
      const sub = l.items.length ? `${r.libros} ${r.libros === 1 ? 'libro' : 'libros'} · ${r.lecciones} ${r.lecciones === 1 ? 'lección' : 'lecciones'}` : 'Vacía';
      return `<button type="button" class="tu-row" data-acc="abrir" data-id="${esc(l.id)}"><span class="tu-row-t">${esc(l.nombre)}</span><span class="tu-row-s">${esc(sub)}${l.nota ? ' · ' + esc(l.nota) : ''}</span></button>`;
    }).join('');
    return `<div class="lst-nueva">
        <input type="text" id="lst-nombre" maxlength="${Listas.MAX_NOMBRE}" placeholder="Nombre de la lista nueva" autocomplete="off">
        <button type="button" class="act-btn share" data-acc="crear">Crear</button>
      </div>
      ${filas ? `<div class="tu-list">${filas}</div>` : `<div class="fav-empty"><span class="fav-empty-ico">📚</span>Aún no tienes listas. Crea una y añade libros o lecciones desde su pantalla con «Añadir a lista».</div>`}
      <p class="tu-nota">Las listas se guardan en este dispositivo.</p>`;
  }

  function detalleHtml(l) {
    const r = Listas.resolver(l, libros, lecs), res = Listas.resumen(r);
    const items = l.items.map((it, i) => {
      let t, s;
      if (it.t === 'libro') {
        const b = libros.find(x => x.id === it.id);
        if (!b) return filaPerdida(it);
        t = b.titulo; s = `${b.autor || ''} · libro entero (${nLec(b.id)} lecciones)`;
      } else {
        const lc = lecs.find(x => x.id === it.id), b = lc && libros.find(x => x.id === lc.libro_id);
        if (!lc || !b) return filaPerdida(it);
        t = lc.titulo; s = `${b.titulo} · ${b.autor || ''}`;
      }
      const d = `data-t="${it.t}" data-id="${esc(it.id)}"`;
      return `<div class="lst-item">
        <button type="button" class="lst-main" data-acc="ver" ${d}><span class="tu-row-t">${esc(t)}</span><span class="tu-row-s">${esc(s)}</span></button>
        <span class="lst-btns">
          <button type="button" class="lst-b" data-acc="sube" ${d} aria-label="Subir"${i === 0 ? ' disabled' : ''}>↑</button>
          <button type="button" class="lst-b" data-acc="baja" ${d} aria-label="Bajar"${i === l.items.length - 1 ? ' disabled' : ''}>↓</button>
          <button type="button" class="lst-b" data-acc="quita" ${d} aria-label="Quitar de la lista">✕</button>
        </span></div>`;
    }).join('');
    return `<button class="back-btn" data-acc="indice">← Listas</button>
      <input type="text" id="lst-titulo" class="lst-titulo" maxlength="${Listas.MAX_NOMBRE}" value="${esc(l.nombre)}" aria-label="Nombre de la lista">
      <textarea id="lst-nota" class="notas-area" rows="2" maxlength="${Listas.MAX_NOTA}" placeholder="Una nota para esta lista (aparece también en el archivo)">${esc(l.nota)}</textarea>
      <p class="tu-nota">${res.libros} ${res.libros === 1 ? 'libro' : 'libros'} · ${res.lecciones} ${res.lecciones === 1 ? 'lección' : 'lecciones'}</p>
      <div class="lst-items">${items || '<div class="fav-empty">Lista vacía. Añade libros o lecciones con «Añadir a lista».</div>'}</div>
      <div class="lec-actions">
        <button type="button" class="act-btn share" data-acc="exportar"${res.lecciones ? '' : ' disabled'}>Exportar archivo</button>
        <button type="button" class="act-btn" data-acc="borrar">Eliminar lista</button>
      </div>
      <p class="tu-nota">El archivo es una página HTML con solo lo de esta lista, sin conexión ni enlaces al resto de la biblioteca. Quien lo recibe no necesita cuenta.</p>`;
  }

  const filaPerdida = it => `<div class="lst-item"><span class="lst-main"><span class="tu-row-t">Ya no está disponible</span></span><span class="lst-btns"><button type="button" class="lst-b" data-acc="quita" data-t="${it.t}" data-id="${esc(it.id)}" aria-label="Quitar">✕</button></span></div>`;

  /* ── Acciones de la pantalla ── */
  function actualizar(fn) { guardar(fn(cargar())); renderListas(); }

  function crearDesdeInput() {
    const inp = document.getElementById('lst-nombre');
    const r = Listas.crear(cargar(), inp ? inp.value : '');
    if (!r.lista) { toast(inp && inp.value.trim() ? 'Hay demasiadas listas' : 'Escribe un nombre'); return; }
    guardar(r.listas); abierta = r.lista.id; renderListas();
  }

  async function exportar() {
    const l = cargar().find(x => x.id === abierta);
    if (!l) return;
    const res = Listas.resolver(l, libros, lecs);
    if (!Listas.resumen(res).lecciones) { toast('La lista no tiene lecciones'); return; }
    const hoy = new Date().toISOString().slice(0, 10);
    const fecha = (typeof Novedad !== 'undefined' && Novedad.fechaCorta) ? Novedad.fechaCorta(hoy) : hoy;
    const html = Listas.htmlAutonomo(l, res, { fecha });
    const nombre = Listas.nombreArchivo(l);
    const archivo = new File([html], nombre, { type: 'text/html' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
        await navigator.share({ files: [archivo], title: l.nombre });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const url = URL.createObjectURL(archivo);
    const a = document.createElement('a');
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Archivo descargado');
  }

  function clic(e) {
    const b = e.target.closest('[data-acc]');
    if (!b) return;
    const acc = b.dataset.acc, t = b.dataset.t, id = b.dataset.id;
    if (acc === 'crear') crearDesdeInput();
    else if (acc === 'abrir') { abierta = id; renderListas(); window.scrollTo(0, 0); }
    else if (acc === 'indice') { abierta = null; renderListas(); }
    else if (acc === 'sube') actualizar(ls => Listas.mover(ls, abierta, t, id, -1));
    else if (acc === 'baja') actualizar(ls => Listas.mover(ls, abierta, t, id, 1));
    else if (acc === 'quita') actualizar(ls => Listas.quitar(ls, abierta, t, id));
    else if (acc === 'ver') { if (t === 'libro') verLibro(id); else { const lc = lecs.find(x => x.id === id); if (lc) { libroActual = libros.find(x => x.id === lc.libro_id) || libroActual; verLeccion(id); } } }
    else if (acc === 'exportar') exportar();
    else if (acc === 'borrar') {
      const l = cargar().find(x => x.id === abierta);
      if (l && confirm(`¿Eliminar la lista «${l.nombre}»? Los libros y lecciones no se borran.`)) { guardar(Listas.borrar(cargar(), abierta)); abierta = null; renderListas(); }
    }
  }

  function cambio(e) {
    if (!abierta) return;
    if (e.target.id === 'lst-titulo') actualizar(ls => Listas.renombrar(ls, abierta, e.target.value));
    else if (e.target.id === 'lst-nota') { guardar(Listas.ponerNota(cargar(), abierta, e.target.value)); }
  }

  /* ── Hoja «Añadir a lista» ── */
  function panel() {
    let p = document.getElementById('lst-panel');
    if (p) return p;
    p = document.createElement('div');
    p.id = 'lst-panel'; p.className = 'amb-panel'; p.hidden = true;
    p.innerHTML = '<div class="amb-fondo" data-cerrar></div><div class="amb-hoja" role="dialog" aria-label="Añadir a lista"></div>';
    p.addEventListener('click', e => {
      if (e.target.hasAttribute('data-cerrar')) { cerrarHoja(); return; }
      const fila = e.target.closest('[data-lista]');
      if (fila && ctxAnadir) {
        const ls = cargar(), dentro = Listas.listasCon(ls, ctxAnadir.tipo, ctxAnadir.id).includes(fila.dataset.lista);
        guardar(dentro ? Listas.quitar(ls, fila.dataset.lista, ctxAnadir.tipo, ctxAnadir.id)
                       : Listas.anadir(ls, fila.dataset.lista, ctxAnadir.tipo, ctxAnadir.id));
        pintarHoja(); renderListas();
        return;
      }
      if (e.target.closest('#lst-hoja-crear') && ctxAnadir) {
        const inp = p.querySelector('#lst-hoja-nombre');
        const r = Listas.crear(cargar(), inp.value);
        if (!r.lista) { toast(inp.value.trim() ? 'Hay demasiadas listas' : 'Escribe un nombre'); return; }
        guardar(Listas.anadir(r.listas, r.lista.id, ctxAnadir.tipo, ctxAnadir.id));
        toast('Añadido a «' + r.lista.nombre + '»');
        pintarHoja(); renderListas();
      }
    });
    document.body.appendChild(p);
    return p;
  }

  function pintarHoja() {
    const p = panel(), ls = cargar(), dentro = new Set(Listas.listasCon(ls, ctxAnadir.tipo, ctxAnadir.id));
    const que = ctxAnadir.tipo === 'libro' ? 'este libro' : 'esta lección';
    p.querySelector('.amb-hoja').innerHTML = `
      <p class="amb-k">Añadir ${que} a una lista</p>
      <div class="amb-opts">${ls.map(l => `<button type="button" class="amb-opt${dentro.has(l.id) ? ' on' : ''}" data-lista="${esc(l.id)}"><b>${dentro.has(l.id) ? '✓ ' : ''}${esc(l.nombre)}</b><span>${l.items.length} ${l.items.length === 1 ? 'elemento' : 'elementos'}</span></button>`).join('') || '<p class="tu-nota">Aún no tienes listas. Crea la primera:</p>'}</div>
      <div class="lst-nueva"><input type="text" id="lst-hoja-nombre" maxlength="${Listas.MAX_NOMBRE}" placeholder="Lista nueva" autocomplete="off"><button type="button" class="act-btn share" id="lst-hoja-crear">Crear</button></div>
      <div class="amb-acc"><button type="button" class="amb-cerrar" data-cerrar>Listo</button></div>`;
  }

  function abrirAnadir(tipo, id) {
    if (!id || (tipo !== 'libro' && tipo !== 'leccion')) return;
    ctxAnadir = { tipo, id };
    pintarHoja();
    panel().hidden = false;
  }
  function cerrarHoja() { const p = document.getElementById('lst-panel'); if (p) p.hidden = true; ctxAnadir = null; }

  document.addEventListener('DOMContentLoaded', () => {
    const c = document.getElementById('listas-cont');
    if (c) { c.addEventListener('click', clic); c.addEventListener('change', cambio); c.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lst-nombre') crearDesdeInput(); }); }
  });

  window.renderListas = renderListas;
  window.ListasUI = { abrirAnadir, abrir: id => { abierta = id || null; showView('listas'); }, cargar };
})();
