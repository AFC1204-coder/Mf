/* ═══════════════════════════════════════════
   CABECERA FIJA DE LA LECCIÓN
   Al bajar por una lección, una barra compacta queda arriba con el título del libro, la lección,
   el porcentaje leído (barra fina) y el botón de volver (el mismo destino que «← Lecciones»).
   Aparece cuando la cabecera normal sale de la pantalla y solo en la vista de lección.
═══════════════════════════════════════════ */
(function () {
  let barra = null, pedido = false;

  function crear() {
    if (barra) return barra;
    barra = document.createElement('div');
    barra.className = 'lec-barra';
    barra.id = 'lec-barra';
    barra.setAttribute('role', 'region');
    barra.setAttribute('aria-label', 'Progreso de la lección');
    barra.innerHTML =
      '<button type="button" class="lec-barra-back" aria-label="Volver">←</button>' +
      '<div class="lec-barra-txt"><span class="lec-barra-libro"></span><span class="lec-barra-lec"></span></div>' +
      '<span class="lec-barra-pct" aria-live="off">0%</span>' +
      '<div class="lec-barra-prog" aria-hidden="true"><i></i></div>';
    // Vuelve a donde lleve el botón de la cabecera normal (lecciones, repaso, favoritos, «Este tomo»…).
    barra.querySelector('.lec-barra-back').addEventListener('click', () => {
      document.getElementById('back-lec-btn')?.click();
    });
    document.body.appendChild(barra);
    return barra;
  }

  /** Altura ocupada arriba por la navegación fija o pegada, para colocar la barra justo debajo. */
  function bajoNavegacion() {
    let tope = 0;
    document.querySelectorAll('nav:not(.lec-pasos):not(.biblio-tabs), .bottom-nav').forEach(n => {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || (cs.position !== 'fixed' && cs.position !== 'sticky')) return;
      const r = n.getBoundingClientRect();
      if (r.top <= 1 && r.height > 0 && r.bottom > tope && r.bottom < innerHeight / 2) tope = r.bottom;
    });
    return Math.round(tope);
  }

  function actualizar() {
    pedido = false;
    const vista = document.getElementById('view-leccion');
    const folio = document.querySelector('#leccion-contenido .folio');
    const activa = vista && vista.classList.contains('active') && folio && typeof lecActual !== 'undefined' && lecActual;
    if (!activa) { if (barra) barra.classList.remove('on'); return; }
    const b = crear();
    const tope = bajoNavegacion();
    b.style.top = tope + 'px';
    // Se muestra cuando el título de la lección ya ha pasado por debajo de la navegación.
    const titulo = folio.querySelector('.lec-titulo') || folio;
    const visible = titulo.getBoundingClientRect().bottom < tope;
    // Progreso: cuánto del texto ha pasado ya por la ventana (0 % arriba, 100 % al llegar al final).
    const r = folio.getBoundingClientRect();
    const recorrido = r.height - (innerHeight - tope);
    const pct = recorrido > 0 ? Math.min(100, Math.max(0, Math.round((tope - r.top) / recorrido * 100))) : 100;
    const libro = typeof libros !== 'undefined' ? libros.find(l => l.id === lecActual.libro_id) : null;
    const tl = b.querySelector('.lec-barra-libro'), tc = b.querySelector('.lec-barra-lec');
    const nl = libro ? libro.titulo : '', nc = lecActual.titulo || '';
    if (tl.textContent !== nl) tl.textContent = nl;
    if (tc.textContent !== nc) tc.textContent = nc;
    b.querySelector('.lec-barra-pct').textContent = pct + '%';
    b.querySelector('.lec-barra-prog i').style.width = pct + '%';
    b.classList.toggle('on', visible);
    b.setAttribute('aria-hidden', visible ? 'false' : 'true');
    b.querySelector('.lec-barra-back').tabIndex = visible ? 0 : -1;
  }

  function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(actualizar); } }

  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  // Cambios de vista o de lección: la vista activa cambia de clase y el contenido se repinta.
  const obs = new MutationObserver(pedir);
  function vigilar() {
    const v = document.getElementById('view-leccion');
    const c = document.getElementById('leccion-contenido');
    if (v) obs.observe(v, { attributes: true, attributeFilter: ['class'] });
    if (c) obs.observe(c, { childList: true });
    pedir();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilar);
  else vigilar();
  window.LecBarra = { actualizar };
})();
