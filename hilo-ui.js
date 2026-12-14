/* ═══════════════════════════════════════════
   EL HILO DE HOY — en Hoy, debajo del mazo. Un tema, tres autores de la biblioteca y cómo se cruzan.
   Lógica pura y pruebas: lib/hilo.js. Usa los globales de app.js (lecs, libros, esc, Dia, Mazo…).
═══════════════════════════════════════════ */
let hiloDia = null, hiloActual = null;

function renderHilo() {
  const root = document.getElementById('hilo');
  if (!root || typeof Hilo === 'undefined' || !lecs.length) return;
  if (typeof modoCarta === 'function' && modoCarta()) { root.hidden = true; return; }
  const dia = Dia.hoy();
  if (hiloDia !== dia || !hiloActual) {
    hiloDia = dia;
    const leidas = typeof completadasSet === 'function' ? completadasSet() : new Set();
    try { hiloActual = Hilo.elegir({ lecs, libros, dia, leidas }); } catch (e) { hiloActual = null; }
  }
  const h = hiloActual;
  if (!h) { root.hidden = true; root.innerHTML = ''; return; }
  root.hidden = false;
  const voz = (v, k) => `<button type="button" class="hilo-voz" onclick="hiloAbrir('${v.lec.id}',${k})">
      <span class="hilo-quien">${esc(v.libro.autor)}<span class="hilo-libro"> · ${esc(v.libro.titulo)}</span></span>
      <span class="hilo-idea">${esc(Mazo.extracto(v.lec.idea_clave, 260))}</span>
    </button>`;
  root.innerHTML = `<p class="sec-label hilo-k">El hilo de hoy${h.tema ? ` · <span class="hilo-tema">${esc(h.tema)}</span>` : ''}</p>
    <div class="hilo-card">
      ${voz(h.ancla, 0)}
      <div class="hilo-cruce">
        <p class="mz-amp-k">Cómo se cruzan</p>
        <p class="hilo-cruce-txt">${esc(Mazo.extracto(h.cruce, 700))}</p>
      </div>
      ${h.voces.map((v, k) => voz(v, k + 1)).join('')}
      <p class="hilo-nota">El cruce es una lectura de la biblioteca. Las otras voces son lecciones de esos autores sobre un tema cercano.</p>
    </div>`;
  if (typeof track === 'function') track('hilo', { accion: 'vista', ancla: h.ancla.lec.id });
}

function hiloAbrir(lecId, k) {
  if (typeof track === 'function') track('hilo', { accion: 'abrir', voz: k });
  abrirFolioAtril(lecId);
}
