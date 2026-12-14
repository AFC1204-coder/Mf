/* ═══════════════════════════════════════════
   MAZO — entrada rápida (cinco fichas finitas) y reanudación de la lectura.
   Usa los globales de app.js (libros, lecs, esc, LS, track, completadasSet, pickNocheLeccion,
   abrirFolioAtril, verLeccion, toast). Lógica pura y tests: lib/mazo.js
   Diseño: docs/rediseno-uso-diario.md §16
═══════════════════════════════════════════ */
const LECTURA_K = 'scs2_lectura';          // { lecId, y (fracción leída), ts, activa }
const MAZO_VISTAS_K = 'scs2_mazo_vistas';
let mazoFichas = null, mazoSemilla = Date.now(), mazoCerrado = false;
const MAZO_REP_K = 'scs2_mazo_repaso';      // { dia, n }: preguntas de repaso respondidas hoy desde el mazo
let mazoRepCola;                           // undefined: sin pedir · null: pidiendo · []: cola de preguntas vencidas

/* ── Repaso dentro del mazo: pocas preguntas vencidas de lo ya leído, donde ya miras cada día ── */
const mazoHoy = () => (typeof Dia !== 'undefined' ? Dia.hoy() : new Date().toISOString().slice(0, 10));
const mazoCabeRepaso = () => Mazo.cabeRepaso(LS.get(MAZO_REP_K, null), mazoHoy());
function mazoCargarRepaso() {
  if (mazoRepCola !== undefined || typeof srsRPC !== 'function' || (typeof modoCarta === 'function' && modoCarta())) return;
  mazoRepCola = null;
  srsRPC('obtener_cola_repaso', { p_usuario: SRS_USER, p_modo: 'quiz', p_limite: 10 })
    .then(r => {
      mazoRepCola = (r || []).filter(x => x && x.repaso_id && Array.isArray(x.opciones) && x.opciones.length >= 2);
      // Si aún estás en la primera ficha, se recompone con la misma semilla (la primera no cambia)
      const t = document.getElementById('mz-track');
      if (mazoRepCola.length && mazoFichas && !mazoFichas.some(f => f.tipo === 'repaso') && (!t || t.scrollLeft < 20)) {
        mazoFichas = null;
        const root = document.getElementById('mazo'); if (root) root.dataset.semilla = '';
        renderMazo();
      }
    })
    .catch(() => { mazoRepCola = []; });
}
const mazoSiguientePregunta = () => (mazoCabeRepaso() && Array.isArray(mazoRepCola) && mazoRepCola.length ? mazoRepCola[0] : null);

/* ── Lectura en curso: se guarda mientras lees y se recupera al volver ── */
const getLectura = () => LS.get(LECTURA_K, null);
function lecturaInicio(lecId) {
  const prev = getLectura();
  const y = prev && prev.lecId === lecId ? prev.y || 0 : 0;
  LS.set(LECTURA_K, { lecId, y, ts: Date.now(), activa: true });
}
function lecturaGuardarPosicion() {
  const v = document.getElementById('view-leccion');
  if (!v || !v.classList.contains('active') || !lecActual) return;
  const alto = document.documentElement.scrollHeight - window.innerHeight;
  const y = alto > 0 ? Math.min(1, Math.max(0, window.scrollY / alto)) : 0;
  LS.set(LECTURA_K, { lecId: lecActual.id, y, ts: Date.now(), activa: true });
}
function lecturaPausar() {                 // saliste de la lección dentro de la app
  const l = getLectura();
  if (l && l.activa) LS.set(LECTURA_K, Object.assign({}, l, { activa: false }));
}
function lecturaTerminada(lecId) {
  const l = getLectura();
  if (l && l.lecId === lecId) { try { localStorage.removeItem(LECTURA_K); } catch (e) {} }
}
let lecturaT = null;
window.addEventListener('scroll', () => {
  if (lecturaT) return;
  lecturaT = setTimeout(() => { lecturaT = null; lecturaGuardarPosicion(); }, 800);
}, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) lecturaGuardarPosicion(); });

/** Al abrir la app: si estabas leyendo hace poco, vuelve exactamente ahí. */
function reanudarAlAbrir() {
  const h = window.location.hash.slice(1);
  if (h && h !== 'home') return false;     // un enlace concreto manda
  const l = getLectura();
  if (Mazo.decidirReanudar(l, Date.now(), completadasSet()) !== 'abrir') return false;
  const lec = lecs.find(x => x.id === l.lecId);
  if (!lec) return false;
  libroActual = libros.find(b => b.id === lec.libro_id) || null;
  verLeccion(lec.id);
  const y = l.y || 0;
  setTimeout(() => {
    const alto = document.documentElement.scrollHeight - window.innerHeight;
    if (alto > 0 && y > 0.02) window.scrollTo(0, Math.round(y * alto));
    if (typeof toast === 'function') toast('Seguías aquí');
  }, 80);
  if (typeof track === 'function') track('lectura_reanudada', { y: Math.round(y * 100) });
  return true;
}

/* ── Mazo ── */
function mazoComponer() {
  const comp = completadasSet();
  const l = getLectura();
  let reanudar = null;
  if (Mazo.decidirReanudar(l, Date.now(), comp)) {
    const lec = lecs.find(x => x.id === l.lecId);
    if (lec) reanudar = { lec, restante: lec._parcial ? 0 : Mazo.minutosRestantes(Didactica.minutosLectura(lec), l.y) };
  }
  return Mazo.componer({
    lecs, completadas: comp, reanudar,
    siguiente: typeof pickNocheLeccion === 'function' ? pickNocheLeccion() : null,
    vistas: LS.get(MAZO_VISTAS_K, []), semilla: mazoSemilla,
    repaso: mazoSiguientePregunta(),
    conFigura: lec => typeof Diagrama !== 'undefined' && Diagrama.deLeccion(lec).length > 0
  });
}
const mazoLibro = lec => libros.find(b => b.id === lec.libro_id) || null;
const mazoFuente = lec => { const b = mazoLibro(lec); return b ? `<em>${esc(b.titulo)}</em> · ${esc(b.autor || '')}` : ''; };

function mazoFichaHtml(f, i, n) {
  const lec = f.lecId ? lecs.find(x => x.id === f.lecId) : null;
  const pie = `<div class="mz-n">${i + 1} / ${n}</div>` + (i < n - 1 ? `<button type="button" class="mz-pasar" onclick="mazoPasar(${i})" aria-label="Pasar a la siguiente ficha">Pasar</button>` : '');
  const leer = lec ? `<button type="button" class="mz-btn" onclick="mazoLeer('${lec.id}','${f.tipo}')">Leer${lec._parcial ? '' : ` · ${Didactica.minutosLectura(lec)} min`}</button>` : '';
  if (f.tipo === 'reanudar' && lec) return `<article class="mz-card mz-reanudar">
      <p class="mz-k">Seguías aquí${f.restante ? ` · quedan ${f.restante} min` : ''}</p>
      <h3 class="mz-t">${esc(lec.titulo)}</h3><p class="mz-src">${mazoFuente(lec)}</p>
      <div class="mz-acc"><button type="button" class="mz-btn" onclick="mazoLeer('${lec.id}','reanudar')">Seguir leyendo</button></div>${pie}</article>`;
  if (f.tipo === 'repaso' && f.rep) return `<article class="mz-card mz-repaso" id="mz-${i}">${mazoPreguntaHtml(f.rep, i)}${pie}</article>`;
  if (f.tipo === 'recuerda' && lec) return `<article class="mz-card mz-recuerda" id="mz-${i}">
      <p class="mz-k">¿Lo recuerdas?</p>
      <h3 class="mz-t">${esc(lec.titulo)}</h3><p class="mz-src">${mazoFuente(lec)}</p>
      <p class="mz-q">Piensa un momento cuál era la idea antes de verla.</p>
      <div class="mz-oculto"><p class="mz-txt">${esc(Mazo.extracto(lec.idea_clave, 320))}</p>
        <div class="mz-acc"><button type="button" class="mz-btn ghost" onclick="mazoRecuerdo(${i},true)">La tenía</button>
        <button type="button" class="mz-btn ghost" onclick="mazoRecuerdo(${i},false)">No del todo</button></div></div>
      <div class="mz-acc mz-ver"><button type="button" class="mz-btn" onclick="mazoVer(${i})">Ver la idea</button></div>${pie}</article>`;
  if (f.tipo === 'idea' && lec) {
    const fig = (typeof Diagrama !== 'undefined' ? Diagrama.deLeccion(lec) : []).slice(0, 1).map(Diagrama.render).join('');
    // Tres niveles: idea → matiz → lección completa; el ejemplo (aplicación práctica) se abre aparte con un toque
    const ej = lec.aplicacion_practica ? `<div class="mz-ej"><p class="mz-amp-k">Un ejemplo para aplicarlo</p><p class="mz-txt">${esc(Mazo.extracto(lec.aplicacion_practica, 800))}</p></div>` : '';
    const mat = lec.autocorreccion ? `<div class="mz-mat"><p class="mz-amp-k">El matiz</p><p class="mz-txt">${esc(Mazo.extracto(lec.autocorreccion, 800))}</p></div>` : '';
    const min = Didactica.minutosLectura(lec);
    const niveles = mat ? `<div class="mz-niv" aria-hidden="true"><span class="on">Idea</span><span>Matiz</span><span>Lección</span></div>` : '';
    const sigue = mat ? `<button type="button" class="mz-btn mz-prof" data-min="${min}" onclick="mazoProfundizar(${i},'${lec.id}')">Profundizar</button>` : leer;
    return `<article class="mz-card mz-idea" id="mz-${i}">
      <p class="mz-k">${f.siguiente ? 'Lo que toca leer' : 'Una idea'}</p>
      ${fig ? `<div class="mz-fig">${fig}</div>` : ''}
      ${!fig && mazoLibro(lec) && mazoLibro(lec).portada_url ? `<img class="mz-cover" src="${esc(mazoLibro(lec).portada_url)}" alt="" loading="lazy" onerror="this.remove()" onload="if(this.naturalWidth<=1)this.remove()">` : ''}
      <h3 class="mz-t">${esc(lec.titulo)}</h3><p class="mz-src">${mazoFuente(lec)}</p>
      ${niveles}
      <p class="mz-txt">${esc(Mazo.extracto(lec.idea_clave, fig ? 220 : 380))}</p>
      ${ej}${mat}
      <div class="mz-acc">${sigue}${ej ? `<button type="button" class="mz-btn ghost mz-ej-b" onclick="mazoEjemplo(${i})">Un ejemplo</button>` : ''}<button type="button" class="mz-btn ghost mz-guardar" onclick="mazoGuardar('${lec.id}',this)">Me quedo con esto</button><button type="button" class="mz-btn ghost" onclick="TarjetaUI.abrir('${lec.id}')">Compartir</button></div>${pie}</article>`;
  }
  if (f.tipo === 'matiz' && lec) return `<article class="mz-card mz-matiz">
      <p class="mz-k">El matiz</p><h3 class="mz-t">${esc(lec.titulo)}</h3><p class="mz-src">${mazoFuente(lec)}</p>
      <p class="mz-txt">${esc(Mazo.extracto(lec.autocorreccion, 420))}</p>
      <div class="mz-acc">${leer}</div>${pie}</article>`;
  if (f.tipo === 'cita' && lec) return `<article class="mz-card mz-cita">
      <p class="mz-k">Una idea</p><blockquote class="mz-quote">${esc(Mazo.extracto(lec.cita_memorable, 300))}</blockquote>
      <p class="mz-src">${mazoFuente(lec)}</p><div class="mz-acc">${leer}</div>${pie}</article>`;
  // Cierre: una sola oferta de subir, sin presión
  const min = lec ? Didactica.minutosLectura(lec) : 0;
  return `<article class="mz-card mz-cierre">
      <p class="mz-k">Has terminado por ahora</p>
      ${lec ? `<h3 class="mz-t">${lec._parcial ? '¿Tienes unos minutos?' : `¿Tienes ${min} minutos?`}</h3><p class="mz-txt">${esc(lec.titulo)} — ${mazoFuente(lec)}</p>
      <div class="mz-acc"><button type="button" class="mz-btn" onclick="mazoLeer('${lec.id}','cierre')">Leer ahora</button>
      <button type="button" class="mz-btn ghost" onclick="mazoCerrar()">Hasta luego</button></div>`
      : `<div class="mz-acc"><button type="button" class="mz-btn ghost" onclick="mazoCerrar()">Hasta luego</button></div>`}
      ${typeof abrirLlevaste === 'function' && !(typeof modoCarta === 'function' && modoCarta()) ? `<button type="button" class="mz-link mz-llevaste" onclick="abrirLlevaste()">Lo que te llevaste esta semana →</button>` : ''}${pie}</article>`;
}

function renderMazo() {
  const root = document.getElementById('mazo');
  if (!root || typeof Mazo === 'undefined' || !lecs.length) return;
  if (mazoCerrado) {
    root.dataset.semilla = '';
    root.innerHTML = `<div class="mz-hecho">Mazo visto. <button type="button" class="mz-link" onclick="mazoOtro()">Otro mazo</button></div>`;
    return;
  }
  if (mazoFichas && root.dataset.semilla === String(mazoSemilla) && root.querySelector('.mz-track')) return;   // no mover lo que ya estás mirando
  mazoCargarRepaso();
  if (!mazoFichas) mazoFichas = mazoComponer();
  root.dataset.semilla = String(mazoSemilla);
  const n = mazoFichas.length;
  root.innerHTML = `<div class="mz-track" id="mz-track">${mazoFichas.map((f, i) => mazoFichaHtml(f, i, n)).join('')}</div>
    <div class="mz-dots" aria-hidden="true">${mazoFichas.map((_, i) => `<span${i ? '' : ' class="on"'}></span>`).join('')}</div>`;
  const pista = document.getElementById('mz-track');
  const dots = root.querySelectorAll('.mz-dots span');
  const vistas = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(ents => ents.forEach(e => {
    if (!e.isIntersecting) return;
    const i = [...pista.children].indexOf(e.target);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (vistas.has(i)) return;
    vistas.add(i);
    const f = mazoFichas[i];
    if (f && f.lecId && f.tipo !== 'cierre') LS.set(MAZO_VISTAS_K, LS.get(MAZO_VISTAS_K, []).concat(f.lecId).slice(-40));
    if (typeof track === 'function') track('ficha', { tipo: f.tipo, i, accion: 'vista' });
  }), { root: pista, threshold: 0.6 }) : null;
  if (io) [...pista.children].forEach(c => io.observe(c));
  if (typeof renderInicio === 'function') renderInicio();   // los esquemas de abajo no repiten lo que ya sale en el mazo
}

/** Pasa a la siguiente ficha con un toque (además de deslizar). */
function mazoPasar(i) {
  const t = document.getElementById('mz-track');
  const c = t && t.children[i + 1];
  if (!c) return;
  if (typeof track === 'function') track('ficha', { tipo: (mazoFichas[i] || {}).tipo, i, accion: 'pasar' });
  t.scrollTo({ left: c.offsetLeft - t.offsetLeft, behavior: 'smooth' });
}
function mazoLeer(id, tipo) {
  if (typeof track === 'function') track('ficha', { tipo, accion: 'leer', peldano: 2 });
  abrirFolioAtril(id);
}
// Nivel 2 (el matiz) y, con el segundo toque, nivel 3 (la lección completa)
function mazoProfundizar(i, lecId) {
  const c = document.getElementById('mz-' + i);
  if (!c) return;
  if (c.classList.contains('n2')) return mazoLeer(lecId, 'idea');
  c.classList.add('n2');
  const niv = c.querySelectorAll('.mz-niv span'); if (niv[1]) niv[1].classList.add('on');
  const lec = lecs.find(x => x.id === lecId);
  const b = c.querySelector('.mz-prof'); if (b) b.textContent = lec && !lec._parcial ? `Lección completa · ${Didactica.minutosLectura(lec)} min` : 'Lección completa';
  if (typeof track === 'function') track('ficha', { tipo: 'idea', accion: 'matiz', peldano: 1 });
}
function mazoEjemplo(i) {
  const c = document.getElementById('mz-' + i);
  if (!c) return;
  const abierto = c.classList.toggle('ej');
  const b = c.querySelector('.mz-ej-b'); if (b) b.textContent = abierto ? 'Ocultar ejemplo' : 'Un ejemplo';
  if (abierto && typeof track === 'function') track('ficha', { tipo: 'idea', accion: 'ejemplo', peldano: 1 });
}
function mazoVer(i) {
  const c = document.getElementById('mz-' + i);
  if (c) c.classList.add('vista');
}
function mazoRecuerdo(i, ok) {
  if (typeof track === 'function') track('ficha', { tipo: 'recuerda', accion: ok ? 'la_tenia' : 'no_del_todo' });
  const c = document.getElementById('mz-' + i);
  if (c) { const a = c.querySelector('.mz-oculto .mz-acc'); if (a) a.innerHTML = `<span class="mz-ok">${ok ? 'Bien.' : 'Ahora ya está más cerca.'}</span>`; }
  const t = document.getElementById('mz-track');
  if (t && c && c.nextElementSibling) setTimeout(() => t.scrollTo({ left: c.nextElementSibling.offsetLeft - t.offsetLeft, behavior: 'smooth' }), 500);
}
function mazoCerrar() {
  if (typeof track === 'function') track('ficha', { tipo: 'cierre', accion: 'hasta_luego' });
  mazoCerrado = true; renderMazo();
}
function mazoOtro() {
  if (Array.isArray(mazoRepCola) && !mazoRepCola.length) mazoRepCola = undefined;   // por si vencieron más
  mazoCerrado = false; mazoSemilla = Date.now(); mazoFichas = null; renderMazo();
}

/* ── Pregunta de repaso en el mazo ── */
function mazoPreguntaHtml(r, i) {
  const fuente = [r.libro_titulo && `<em>${esc(r.libro_titulo)}</em>`, r.libro_autor && esc(r.libro_autor)].filter(Boolean).join(' · ');
  return `<p class="mz-k">Repaso · algo que ya leíste</p>
      ${r.leccion_titulo ? `<h3 class="mz-t">${esc(r.leccion_titulo)}</h3>` : ''}${fuente ? `<p class="mz-src">${fuente}</p>` : ''}
      <p class="mz-preg">${esc(r.pregunta_texto || '')}</p>
      <div class="mz-opts">${r.opciones.map((o, k) => `<button type="button" class="mz-opt" onclick="mazoResponder(${i},${k})">${esc(String(o))}</button>`).join('')}</div>
      <div class="mz-fb" hidden></div>`;
}
async function mazoResponder(i, k) {
  const c = document.getElementById('mz-' + i);
  const f = mazoFichas && mazoFichas[i];
  if (!c || !f || !f.rep || c.dataset.respondida) return;
  c.dataset.respondida = '1';
  const r = f.rep, ok = k === r.correcta;
  const btns = c.querySelectorAll('.mz-opt');
  btns.forEach(b => { b.disabled = true; });
  if (btns[k]) btns[k].classList.add(ok ? 'ok' : 'err');
  if (!ok && btns[r.correcta]) btns[r.correcta].classList.add('ok');
  LS.set(MAZO_REP_K, Mazo.contarRepaso(LS.get(MAZO_REP_K, null), mazoHoy()));
  if (Array.isArray(mazoRepCola)) mazoRepCola = mazoRepCola.filter(x => x.repaso_id !== r.repaso_id);
  const otra = mazoSiguientePregunta();
  const fb = c.querySelector('.mz-fb');
  if (fb) {
    fb.hidden = false;
    fb.innerHTML = `<p class="mz-fb-h ${ok ? 'ok' : 'err'}">${ok ? 'Bien: vuelve más adelante.' : 'No era esa: vuelve mañana.'}</p>
      ${r.explicacion ? `<p class="mz-txt">${esc(Mazo.extracto(r.explicacion, 320))}</p>` : ''}
      ${otra ? `<div class="mz-acc"><button type="button" class="mz-btn ghost" onclick="mazoOtraPregunta(${i})">Otra pregunta</button></div>` : ''}`;
  }
  if (typeof track === 'function') track('ficha', { tipo: 'repaso', accion: ok ? 'acierto' : 'fallo' });
  if (typeof semanaApuntarRespuesta === 'function') semanaApuntarRespuesta(r, ok);
  if (typeof srsContarDia === 'function') { try { srsContarDia(); } catch (e) {} }
  try { await srsRPC('registrar_repaso', { p_repaso_id: r.repaso_id, p_evaluacion: ok ? 'correcto' : 'fallo' }); }
  catch (e) { if (typeof toast === 'function') toast('No se pudo guardar la respuesta'); }
}
function mazoOtraPregunta(i) {
  const c = document.getElementById('mz-' + i);
  const r = mazoSiguientePregunta();
  if (!c || !r || !mazoFichas || !mazoFichas[i]) return;
  mazoFichas[i] = { tipo: 'repaso', lecId: null, rep: r };
  delete c.dataset.respondida;
  const pie = c.querySelector('.mz-n') ? c.querySelector('.mz-n').outerHTML + (c.querySelector('.mz-pasar') ? c.querySelector('.mz-pasar').outerHTML : '') : '';
  c.innerHTML = mazoPreguntaHtml(r, i) + pie;
}

/* ── «Me quedo con esto»: un toque y la idea entra en el repaso (sin escribir nada) ── */
async function mazoGuardar(lecId, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
  try {
    const n = await tarjetasDeLecciones([lecId], 0);
    if (typeof semanaApuntar === 'function') semanaApuntar({ t: 'guardada', lec: lecId });
    if (btn) btn.textContent = n ? 'Guardada' : 'Ya estaba';
    if (typeof toast === 'function') toast(n ? 'Guardada: te la preguntaré mañana' : 'Ya estaba en tu repaso');
    if (typeof track === 'function') track('ficha', { tipo: 'idea', accion: 'me_quedo', peldano: 1 });
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Me quedo con esto'; }
    if (typeof toast === 'function') toast('No se pudo guardar');
  }
}
