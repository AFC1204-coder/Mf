/* ═══════════════════════════════════════════
   TERMINAR LIBROS — el estante «A punto de terminar» de Hoy, «dejar este libro» y la pantalla de cierre.
   Lógica pura y pruebas: lib/terminar.js. Usa los globales de app.js y estanteria-ui.js.
═══════════════════════════════════════════ */
const TerminarUI = (() => {
  function casiHtml() {
    if (modoCarta() || !lecs.length) return '';
    const r = Terminar.casi({ libros, lecs, leidas: completadasSet(), dejados: librosDejados(), minutos: Didactica.minutosLectura });
    if (!r.length) return '';
    return `<p class="sec-label">A punto de terminar</p><ul class="tr-lista">${r.map(x => `<li class="tr-fila">
      <button type="button" class="tr-ir" onclick="TerminarUI.seguir('${x.siguiente.id}')">
        <b>${esc(x.libro.titulo)}</b><span>${x.faltan === 1 ? 'Te falta 1 lección' : `Te faltan ${x.faltan} lecciones`} · ${x.minutos} min</span>
        <i class="tr-barra" aria-hidden="true"><i style="width:${Math.round(x.hechas / x.total * 100)}%"></i></i></button>
      <button type="button" class="tr-dejar" onclick="TerminarUI.dejar('${x.libro.id}')" aria-label="Dejar ${escAttr(x.libro.titulo)}">Dejar</button></li>`).join('')}</ul>`;
  }
  function seguir(lecId) {
    if (typeof track === 'function') track('casi', { accion: 'seguir' });
    abrirFolioAtril(lecId);
  }
  function dejar(id) {
    guardarMarcas(Estanteria.dejar(marcasLibros(), id, true));
    if (typeof track === 'function') track('casi', { accion: 'dejar' });
    toast('Fuera de tus pendientes. Lo leído se queda');
    repintar(id);
  }
  function retomar(id) { guardarMarcas(Estanteria.dejar(marcasLibros(), id, false)); toast('De vuelta entre tus pendientes'); repintar(id); }
  function repintar(id) {
    if (document.getElementById('view-lecciones')?.classList.contains('active') && libroActual && libroActual.id === id) renderLibroHero();
    if (typeof mazoFichas !== 'undefined') { mazoFichas = null; const m = document.getElementById('mazo'); if (m) m.dataset.semilla = ''; }
    renderAtril();
    if (typeof renderMazo === 'function') renderMazo();
  }
  /** En la página del libro: dejarlo, retomarlo o ver el cierre. */
  function botonLibro(b, hechas, total) {
    const cls = 'class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem"';
    if (modoCarta() || !hechas) return '';
    if (hechas === total) return total > 1 ? `<button ${cls} onclick="TerminarUI.cierre('${b.id}')">Cierre del libro</button>` : '';
    return librosDejados().includes(b.id)
      ? `<button ${cls} onclick="TerminarUI.retomar('${b.id}')">Retomar</button>`
      : `<button ${cls} onclick="TerminarUI.dejar('${b.id}')">Dejar este libro</button>`;
  }
  /** Al final de la lección que completa el libro. */
  function avisoHtml(lec) {
    if (modoCarta() || !Terminar.acaba(lec, lecs, completadasSet())) return '';
    const b = libros.find(x => x.id === lec.libro_id); if (!b) return '';
    return `<div class="tr-fin" id="tr-fin"><p><b>Has terminado «${esc(b.titulo)}»</b></p><button type="button" class="mz-btn" onclick="TerminarUI.cierre('${b.id}')">Ver el cierre</button></div>`;
  }
  /** Tras marcar una lección: si completa el libro, lo ofrece (o lo abre si la marcaste tú). */
  function alMarcar(id, opts) {
    const lec = lecs.find(l => l.id === id);
    if (modoCarta() || !lec || !Terminar.acaba(lec, lecs, completadasSet())) return false;
    if (typeof track === 'function') track('libro_terminado', { libro: lec.libro_id });
    if (!opts.auto && !opts.sinNavegar) { cierre(lec.libro_id); return true; }
    if (lecActual && lecActual.id === id && !document.getElementById('tr-fin')) document.querySelector('#leccion-contenido .lec-actions')?.insertAdjacentHTML('beforebegin', avisoHtml(lec));
    return false;
  }

  function cierre(libroId) {
    const b = libros.find(x => x.id === libroId); if (!b) return;
    libroActual = b;
    render(b);
    showView('cierre');
  }
  function render(b) {
    const root = document.getElementById('cierre-cont'); if (!root) return;
    const comp = completadasSet(), c = Terminar.cierre({ libro: b, lecs, preguntas: preg });
    const empezados = new Set(lecs.filter(l => comp.has(l.id)).map(l => l.libro_id));
    const despues = Didactica.relacionados(b, libros, lecs, 12).filter(x => !empezados.has(x.id)).slice(0, 3);
    root.innerHTML = `<p class="mz-k">${comp.size && lecs.filter(l => l.libro_id === b.id).every(l => comp.has(l.id)) ? 'Libro terminado' : 'Resumen del libro'}</p>
      <h1 class="page-title">${esc(b.titulo)}</h1><p class="page-sub">${esc(b.autor)} · ${c.total} lecciones</p>
      ${c.ideas.length ? `<p class="sec-label cie-sec">Lo que te llevas</p><ol class="cie-ideas">${c.ideas.map(i => `<li><button type="button" onclick="verLeccion('${i.id}')">${esc(i.idea)}</button></li>`).join('')}</ol>` : ''}
      ${c.preguntas.length ? `<p class="sec-label cie-sec">${c.preguntas.length === 1 ? 'Una pregunta' : c.preguntas.length + ' preguntas'} para cerrar</p>${c.preguntas.map(preguntaHtml).join('')}` : ''}
      ${despues.length ? `<p class="sec-label cie-sec">Y después</p><ul class="pap-lista">${despues.map(x => `<li class="pap-fila"><button type="button" class="pap-lib" onclick="verLibro('${x.id}')"><b>${esc(x.titulo)}</b><span>${esc(x.autor)}</span>${x.descripcion_breve ? `<em>${esc(x.descripcion_breve)}</em>` : ''}</button></li>`).join('')}</ul>` : ''}
      <div class="mz-acc"><button type="button" class="mz-btn ghost" onclick="EstanteriaUI.abrir('${b.id}')">¿Lo quieres en papel?</button><button type="button" class="mz-btn ghost" onclick="showView('home')">Volver a Hoy</button></div>`;
  }
  return { casiHtml, seguir, dejar, retomar, botonLibro, avisoHtml, alMarcar, cierre, render };
})();
