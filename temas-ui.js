/* ═══════════════════════════════════════════
   TEMAS — entrar por lo que interesa: índice (#temas) y página de cada tema (#tema/ID).
   Lógica pura y pruebas: lib/temas.js. Datos: datos/temas.json (se pide la primera vez que hace falta).
═══════════════════════════════════════════ */
const TemasUI = (() => {
  let d = null, pidiendo = null, tema = null;
  const cargar = () => d ? Promise.resolve(d) : (pidiendo ||= leerJSON('datos/temas.json').then(j => { if (!j || !Array.isArray(j.temas)) throw new Error('temas'); d = j; return d; }).catch(e => { pidiendo = null; throw e; }));
  const fallo = root => { root.innerHTML = '<p class="tu-nota">No se han podido cargar los temas. Prueba cuando tengas conexión.</p>'; };

  async function renderIndice() {
    const root = document.getElementById('temas-cont'); if (!root) return;
    try { await cargar(); } catch (e) { return fallo(root); }
    root.innerHTML = `<div class="tem-ind">${Temas.indice(d, lecs, completadasSet()).map(t => `<button type="button" class="tem-it" onclick="TemasUI.abrir('${t.id}')"><b>${esc(t.nombre)}</b><span>${t.total}${t.leidas ? ` · ${t.leidas} ${t.leidas === 1 ? 'leída' : 'leídas'}` : ''}</span></button>`).join('')}</div>`;
  }
  function abrir(id) { tema = id; showView('tema'); }

  const lecDe = id => lecs.find(l => l.id === id);
  const corto = t => String(t || '').split(': ')[0];        // sin subtítulo: en una lista basta el título
  const libroDe = l => libros.find(b => b.id === l.libro_id) || {};
  const filaLec = (l, comp) => `<li><button type="button" class="pap-lib" onclick="abrirFolioAtril('${l.id}')"><b>${esc(l.titulo)}</b><span>${esc(corto(libroDe(l).titulo))}${libroDe(l).autor ? ' · ' + esc(libroDe(l).autor) : ''}${comp.has(l.id) ? ' · leída' : ''}</span></button></li>`;
  async function renderTema() {
    const root = document.getElementById('tema-cont'); if (!root) return;
    try { await cargar(); } catch (e) { return fallo(root); }
    const t = d.temas.find(x => x.id === tema);
    if (!t) { root.innerHTML = '<p class="tu-nota">Ese tema no existe.</p>'; return; }
    const ls = Temas.lecciones(d, t.id, lecs), comp = completadasSet(), grupos = Temas.porLibro(ls);
    const ini = t.ini.map(lecDe).filter(Boolean), a = t.choque && lecDe(t.choque.a.id), b = t.choque && lecDe(t.choque.b.id);
    const lado = (l, x) => `<button type="button" class="tem-lado" onclick="abrirFolioAtril('${l.id}')"><b>${esc(libroDe(l).autor || '')}</b><span>${esc(x.t)}</span><em>${esc(corto(libroDe(l).titulo))}</em></button>`;
    root.innerHTML = `<h1 class="page-title">${esc(t.nombre)}</h1>
      <p class="page-sub">${ls.length} lecciones de ${grupos.length} libros</p>
      ${modoCarta() ? '' : `<button type="button" class="mz-btn ghost" onclick="TemasUI.escuchar()">Escuchar este tema</button>`}
      ${ini.length ? `<p class="sec-label pap-sec">Empieza por aquí</p><ol class="pap-lista tem-ini">${ini.map(l => filaLec(l, comp)).join('')}</ol>` : ''}
      ${a && b ? `<p class="sec-label pap-sec">No están de acuerdo</p><p class="tem-q">${esc(t.choque.q)}</p><div class="tem-choque">${lado(a, t.choque.a)}${lado(b, t.choque.b)}</div>` : ''}
      ${t.ensayo ? `<p class="sec-label pap-sec">Para ir más lejos</p><button type="button" class="tu-row" onclick="verEnsayo('${escAttr(t.ensayo.id)}')"><span class="tu-row-t">${esc(t.ensayo.titulo)}</span><span class="tu-row-s">Ensayo</span></button>` : ''}
      <p class="sec-label pap-sec">Todos los libros</p>
      ${grupos.map(g => `<details class="tem-lib"><summary><b>${esc(corto((libros.find(x => x.id === g.libro_id) || {}).titulo))}</b><span>${g.lecs.length}</span></summary><ul class="pap-lista">${g.lecs.map(l => filaLec(l, comp)).join('')}</ul></details>`).join('')}`;
  }
  function escuchar() {
    const ids = Temas.paraEscuchar(d, tema, lecs, completadasSet());
    if (!ids.length) return;
    EscuchaUI.meter(ids, '');
    EscuchaUI.reproducir(ids[0]);
  }
  /** Al pie de una lección: sus temas. Se pinta cuando llegan los datos. */
  async function enLeccion(id) {
    if (modoCarta()) return;
    try { await cargar(); } catch (e) { return; }
    const el = document.getElementById('lec-temas');
    if (el && lecActual && lecActual.id === id) el.innerHTML = Temas.deLeccion(d, id).map(t => `<button type="button" class="ie-chip" onclick="TemasUI.abrir('${t.id}')">${esc(t.nombre)}</button>`).join('');
  }
  return { actual: () => tema, renderIndice, abrir, renderTema, escuchar, enLeccion };
})();
