/* ═══════════════════════════════════════════
   CARA A CARA — en Hoy, debajo del hilo. Dos enfoques en contraste y eliges con cuál te quedas.
   Lógica pura y pruebas: lib/duelo.js. Votos en este dispositivo (scs2_duelos).
═══════════════════════════════════════════ */
const DUELO_K = 'scs2_duelos';
let dueloDia = null, dueloActual = null;

const duelosVotos = () => { const v = LS.get(DUELO_K, {}); return v && typeof v === 'object' ? v : {}; };
const apellido = n => String(n || '').split(/\s+y\s+|,|&/)[0].trim().split(/\s+/).slice(-1)[0] || n;

function renderDuelo() {
  const root = document.getElementById('duelo');
  if (!root || typeof Duelo === 'undefined' || !lecs.length) return;
  if (typeof modoCarta === 'function' && modoCarta()) { root.hidden = true; return; }
  const dia = Dia.hoy();
  if (dueloDia !== dia || !dueloActual) {
    dueloDia = dia;
    const votos = duelosVotos();
    const vistos = new Set(Object.keys(votos).filter(k => votos[k] && votos[k].dia !== dia));
    try { dueloActual = Duelo.elegir({ lecs, libros, dia, vistos }); } catch (e) { dueloActual = null; }
  }
  const d = dueloActual;
  if (!d) { root.hidden = true; root.innerHTML = ''; return; }
  root.hidden = false;
  const voto = (duelosVotos()[d.a.lec.id] || {}).voto || '';
  const nA = apellido(d.a.libro.autor), nB = d.b.libro ? apellido(d.b.libro.autor) : d.b.autor;
  const opc = (k, txt) => `<button type="button" class="duelo-op${voto === k ? ' on' : ''}" ${voto ? 'disabled' : ''} onclick="dueloVotar('${k}')">${esc(txt)}</button>`;
  root.innerHTML = `<p class="sec-label">Cara a cara${d.tema ? ` · <span class="hilo-tema">${esc(d.tema)}</span>` : ''}</p>
    <div class="duelo-card">
      <div class="duelo-lado">
        <p class="duelo-quien">${esc(d.a.libro.autor)}<span class="hilo-libro"> · ${esc(d.a.libro.titulo)}</span></p>
        <p class="duelo-txt">${esc(Mazo.extracto(d.a.lec.idea_clave, 260))}</p>
      </div>
      <div class="duelo-vs" aria-hidden="true">frente a</div>
      <div class="duelo-lado">
        <p class="duelo-quien">${esc(d.b.libro ? d.b.libro.autor : d.b.autor)}${d.b.libro ? `<span class="hilo-libro"> · ${esc(d.b.libro.titulo)}</span>` : ''}</p>
        <p class="duelo-txt">${esc(d.b.frase)}</p>
      </div>
      <p class="duelo-preg">¿Qué enfoque te convence más?</p>
      <div class="duelo-ops">${opc('a', nA)}${opc('b', nB)}${opc('depende', 'Depende del caso')}</div>
      <div class="duelo-tras"${voto ? '' : ' hidden'}>
        ${d.a.lec.autocorreccion ? `<p class="mz-amp-k">El matiz de ${esc(nA)}</p><p class="mz-txt">${esc(Mazo.extracto(d.a.lec.autocorreccion, 600))}</p>` : ''}
        <div class="mz-acc">
          <button type="button" class="mz-btn ghost" onclick="dueloAbrir('${d.a.lec.id}','a')">Leer a ${esc(nA)}</button>
          ${d.b.lec ? `<button type="button" class="mz-btn ghost" onclick="dueloAbrir('${d.b.lec.id}','b')">Leer a ${esc(nB)}</button>`
            : d.b.libro ? `<button type="button" class="mz-btn ghost" onclick="dueloLibro('${d.b.libro.id}')">Ver el libro de ${esc(nB)}</button>` : ''}
        </div>
        <p class="hilo-nota">Mañana, otro cara a cara.</p>
      </div>
      <p class="hilo-nota">El contraste es una lectura de la biblioteca, no una polémica entre los autores.</p>
    </div>`;
}

function dueloVotar(k) {
  const d = dueloActual;
  if (!d) return;
  const v = duelosVotos();
  v[d.a.lec.id] = { voto: k, b: d.b.autor, dia: Dia.hoy(), ts: new Date().toISOString() };
  LS.set(DUELO_K, v);
  if (typeof track === 'function') track('cara_a_cara', { accion: 'voto', voto: k, a: d.a.lec.id, b: d.b.autor });
  renderDuelo();
}

function dueloLibro(id) {
  if (typeof track === 'function') track('cara_a_cara', { accion: 'libro' });
  verLibro(id);
}
function dueloAbrir(lecId, lado) {
  if (typeof track === 'function') track('cara_a_cara', { accion: 'leer', lado });
  abrirFolioAtril(lecId);
}
