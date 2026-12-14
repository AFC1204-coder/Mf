/* ═══════════════════════════════════════════
   «LO QUE TE LLEVASTE» — resumen semanal de contenido, dentro de «Tú».
   Lógica pura y pruebas: lib/semana.js. Usa los globales de app.js (prog, lecs, libros, LS, esc, Dia…).
═══════════════════════════════════════════ */
const SEMANA_LOG_K = 'scs2_semana_log';
let llevasteAtras = 0;   // 0 = esta semana, 1 = la anterior

/** Apunta algo que pasa en este dispositivo: «Me quedo con esto» o una respuesta de repaso. Nunca rompe nada. */
function semanaApuntar(e) {
  try { LS.set(SEMANA_LOG_K, Semana.apuntar(LS.get(SEMANA_LOG_K, []), e)); } catch (err) {}
}
/** Respuesta de una tarjeta de repaso tipo test (mismo formato en el mazo, Repaso y la sesión). */
function semanaApuntarRespuesta(r, ok) {
  if (!r) return;
  const ops = Array.isArray(r.opciones) ? r.opciones : [];
  semanaApuntar({ t: 'respuesta', ok: !!ok, preg: r.pregunta_texto || '', resp: ops[r.correcta] != null ? String(ops[r.correcta]) : '',
    expl: r.explicacion || '', lec_titulo: r.leccion_titulo || '', libro: r.libro_titulo || '' });
}

function abrirLlevaste(atras) {
  llevasteAtras = atras ? 1 : 0;
  if (typeof showView === 'function') showView('tu');
  renderLlevaste();
}

function llevasteFila(l) {
  const lib = l.libro ? esc(l.libro.titulo) : '';
  return `<button type="button" class="ll-fila" onclick="abrirFolioAtril('${l.id}')">
    <span class="ll-fila-t">${esc(l.titulo)}</span>
    ${l.idea_clave ? `<span class="ll-fila-i">${esc(Mazo.extracto(l.idea_clave, 160))}</span>` : ''}
    ${lib ? `<span class="ll-fila-s">${lib}</span>` : ''}
  </button>`;
}

function renderLlevaste() {
  const root = document.getElementById('tu-cont');
  if (!root || typeof Semana === 'undefined') return;
  const ini = Semana.mover(Dia.inicioSemana(Dia.hoy()), -7 * llevasteAtras);
  const r = Semana.resumir({ prog, log: LS.get(SEMANA_LOG_K, []), lecs, libros, ini, diaDe: f => Dia.logico(f) });
  const cambiar = llevasteAtras
    ? `<button type="button" class="mz-link" onclick="llevasteAtras=0;renderLlevaste()">Esta semana</button>`
    : `<button type="button" class="mz-link" onclick="llevasteAtras=1;renderLlevaste()">Semana anterior</button>`;
  const cab = `<button class="back-btn" onclick="renderTu()">← Tú</button>
    <h2 class="ll-h">Lo que te llevaste</h2>
    <p class="ll-rango">${llevasteAtras ? 'La semana pasada' : 'Esta semana'} · ${Semana.rango(r.ini)} · ${cambiar}</p>`;

  if (r.vacia) {
    root.innerHTML = cab + `<p class="tu-nota">${llevasteAtras ? 'Esa semana no leíste ni repasaste nada.' : 'Aún no hay nada esta semana. El mazo de Hoy es el camino más corto: cinco fichas y una pregunta.'}</p>`;
    return;
  }

  const i = r.idea;
  const idea = i ? `<section class="ll-idea">
      <p class="mz-k">La idea de la semana</p>
      <h3 class="mz-t">${esc(i.titulo)}</h3>
      <p class="mz-src">${i.libro ? `<em>${esc(i.libro.titulo)}</em>${i.libro.autor ? ' · ' + esc(i.libro.autor) : ''}` : ''}</p>
      <p class="ll-idea-txt">${esc(Mazo.extracto(i.idea_clave, 420))}</p>
      ${i.aplicacion_practica ? `<div class="ll-ej" hidden><p class="mz-amp-k">Un ejemplo para aplicarlo</p><p class="mz-txt">${esc(Mazo.extracto(i.aplicacion_practica, 800))}</p></div>` : ''}
      <div class="mz-acc">
        <button type="button" class="mz-btn" onclick="abrirFolioAtril('${i.id}')">Releer</button>
        ${i.aplicacion_practica ? `<button type="button" class="mz-btn ghost" onclick="const e=this.closest('.ll-idea').querySelector('.ll-ej');e.hidden=!e.hidden;this.textContent=e.hidden?'Un ejemplo':'Ocultar ejemplo'">Un ejemplo</button>` : ''}
        <button type="button" class="mz-btn ghost" onclick="TarjetaUI.abrir('${i.id}')">Compartir</button>
      </div>
    </section>` : '';

  const otras = l => l.filter(x => !i || x.id !== i.id);
  const guardadas = otras(r.guardadas);
  const leidas = otras(r.leidas).filter(x => !r.guardadas.some(g => g.id === x.id));
  const bloque = (titulo, nota, items) => items.length
    ? `<p class="sec-label ll-sec">${titulo}</p>${nota ? `<p class="tu-nota ll-nota">${nota}</p>` : ''}<div class="ll-lista">${items.map(llevasteFila).join('')}</div>` : '';

  const nResp = r.aciertos + r.nFallos;
  const repaso = nResp ? `<p class="sec-label ll-sec">En el repaso</p>
    <p class="ll-cifras"><b>${r.aciertos}</b> acertada${r.aciertos === 1 ? '' : 's'} · <b>${r.nFallos}</b> fallada${r.nFallos === 1 ? '' : 's'}</p>
    ${r.fallos.length ? `<p class="tu-nota ll-nota">Lo que se te escapó, con la respuesta. Volverá a salir en el repaso.</p>
    <div class="ll-lista">${r.fallos.map(f => `<div class="ll-fallo">
      <p class="ll-fallo-p">${esc(f.preg)}</p>
      ${f.resp ? `<p class="ll-fallo-r">${esc(f.resp)}</p>` : ''}
      ${f.expl ? `<p class="ll-fallo-e">${esc(Mazo.extracto(f.expl, 260))}</p>` : ''}
      ${f.lec_titulo || f.libro ? `<p class="ll-fila-s">${esc([f.lec_titulo, f.libro].filter(Boolean).join(' · '))}</p>` : ''}
    </div>`).join('')}</div>` : ''}` : '';

  root.innerHTML = cab + idea
    + bloque('Te quedaste con', '', guardadas)
    + bloque('Leíste', '', leidas)
    + repaso
    + `<p class="tu-nota ll-pie">Lo leído viene de tu cuenta; lo que guardas con «Me quedo con esto» y tus respuestas se anotan en este dispositivo.</p>`;
  if (typeof track === 'function') track('llevaste', { atras: llevasteAtras, leidas: r.leidas.length, guardadas: r.guardadas.length, respuestas: nResp });
}
