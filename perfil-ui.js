/* ═══════════════════════════════════════════
   PERFIL — onboarding de 3 preguntas, ruta activa, constancia semanal,
   «Tú» (resumen de la semana y mapa de dominios).
   Usa los globales de app.js. Lógica pura: lib/perfil.js, lib/dia.js, lib/didactica.js
   Diseño: docs/rediseno-uso-diario.md §5, §7, §8
═══════════════════════════════════════════ */
const PERFIL_K = 'scs2_perfil';
const DIAS_LBL = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const getPerfil = () => LS.get(PERFIL_K, null);
const perfilActivo = () => { const p = getPerfil(); return Perfil.completo(p) ? p : null; };

/* ── Ruta activa ── */
function rutaActivaItems() {
  const p = perfilActivo();
  if (!p || !p.ruta) return null;
  return Didactica.rutasDisponibles(libros, lecs, completadasSet()).find(r => r.id === p.ruta) || null;
}
function rutaSiguienteLeccion() {
  const r = rutaActivaItems();
  if (!r) return null;
  const comp = completadasSet();
  for (const it of r.items) {
    const l = Didactica.siguienteLeccion(it.libro, lecs, comp);
    if (l) return l;
  }
  return null;
}
/** ¿Esta lección pertenece a un tomo de la ruta activa (o no hay ruta)? */
function lecEnRuta(lec) {
  const r = rutaActivaItems();
  if (!r) return true;
  return !!lec && r.items.some(i => i.libro.id === lec.libro_id);
}
function hiloValido(hilo) {
  if (!hilo) return false;
  return lecEnRuta(lecs.find(l => l.id === hilo.nextId));
}

/* ── Constancia semanal ── */
function estadoSemana() {
  const f = fechasActividad();
  if (isNocheCerrada()) f.push(new Date().toISOString());
  const n = Dia.semana(f).size;
  const p = perfilActivo();
  const meta = p ? p.dias : null;
  return {
    n, meta, cumplida: meta ? n >= meta : false,
    texto: meta ? `${n} de ${meta} esta semana` : `${n} ${n === 1 ? 'día' : 'días'} esta semana`
  };
}

/* ── Tarjeta en Hoy ── */
function perfilCardHtml() {
  if (getPerfil()) return '';
  return `<div class="perfil-card">
    <p class="ses-card-k">Tu ruta</p>
    <p class="perfil-card-t">Tres preguntas y la sesión de cada día sigue una ruta pensada para ti.</p>
    <div class="atril-actions">
      <button type="button" class="atril-open" onclick="perfilEmpezar()">Elegir mi ruta</button>
      <button type="button" class="atril-ghost" onclick="perfilAhoraNo()">Ahora no</button>
    </div>
  </div>`;
}
function perfilAhoraNo() {
  LS.set(PERFIL_K, { omitido: true, ts: new Date().toISOString() });
  if (typeof track === 'function') track('onboarding_omitido');
  renderAtril();
}

/* ── Onboarding ── */
let ob = null;

function perfilEmpezar() {
  const p = perfilActivo();
  ob = { paso: 0, objetivo: p ? p.objetivo : null, minutos: p ? p.minutos : null, dias: p ? p.dias : null };
  if (typeof track === 'function') track('onboarding_inicio');
  showView('onboarding');
  obRender();
}

function obSalir() { ob = null; showView('home'); }

function obRender() {
  const root = document.getElementById('onboarding-root');
  if (!root || !ob) return;
  const barra = `<div class="ses-bar">
    <button type="button" class="back-btn" onclick="obSalir()">Salir</button>
    <div class="ses-seg">${[0, 1, 2].map(i => `<i class="${i < ob.paso ? 'hecho' : i === ob.paso ? 'on' : ''}"></i>`).join('')}</div>
    <span class="ses-cuenta">${Math.min(ob.paso + 1, 3)}/3</span>
  </div>`;
  let cuerpo = '';
  if (ob.paso === 0) {
    cuerpo = `<p class="ses-kicker">Tu ruta</p><h2 class="ses-title">¿Qué quieres entrenar?</h2>
      <div class="ob-lista">${Perfil.OBJETIVOS.map(o => `<button type="button" class="ob-op${ob.objetivo === o.id ? ' on' : ''}" onclick="obElegir('objetivo','${o.id}')">${esc(o.etiqueta)}</button>`).join('')}</div>`;
  } else if (ob.paso === 1) {
    cuerpo = `<p class="ses-kicker">Tu ruta</p><h2 class="ses-title">¿Cuánto tiempo al día?</h2>
      <div class="ob-lista">${Perfil.TIEMPOS.map(t => `<button type="button" class="ob-op${ob.minutos === t.min ? ' on' : ''}" onclick="obElegir('minutos',${t.min})">${esc(t.etiqueta)}<small>${esc(t.sub)}</small></button>`).join('')}</div>`;
  } else if (ob.paso === 2) {
    cuerpo = `<p class="ses-kicker">Tu ruta</p><h2 class="ses-title">¿Cuántos días a la semana?</h2>
      <p class="ses-meta">Es un objetivo, no una obligación: perder un día no borra nada.</p>
      <div class="ob-lista">${Perfil.DIAS.map(d => `<button type="button" class="ob-op${ob.dias === d.dias ? ' on' : ''}" onclick="obElegir('dias',${d.dias})">${esc(d.etiqueta)}<small>${esc(d.sub)}</small></button>`).join('')}</div>`;
  } else {
    const disp = Didactica.rutasDisponibles(libros, lecs, completadasSet());
    const p = Perfil.crear(ob, disp.map(r => r.id));
    const ruta = disp.find(r => r.id === p.ruta);
    const modo = p.modo === 'completa' ? 'lectura completa' : 'lectura de 2 minutos';
    cuerpo = `<p class="ses-kicker">Tu ruta</p>
      <h2 class="ses-title">${ruta ? esc(ruta.titulo) : 'Sin ruta fija'}</h2>
      <p class="ses-meta">${ruta
        ? `${ruta.items.length} tomos · ${ruta.total} lecciones. ${esc(ruta.sub)}`
        : 'La sesión de cada día seguirá donde lo dejaste.'}</p>
      <ul class="ob-resumen">
        <li><b>${p.minutos} min</b> al día · ${modo}</li>
        <li><b>${p.dias === 7 ? 'Todos los días' : p.dias + ' días'}</b> por semana como objetivo</li>
      </ul>
      <div class="ses-pie"><button type="button" class="atril-open" onclick="obGuardar()">Empezar</button>
        <button type="button" class="atril-ghost" onclick="ob.paso=0;obRender()">Cambiar</button></div>`;
  }
  root.innerHTML = barra + `<div class="ses-body">${cuerpo}</div>`;
  window.scrollTo(0, 0);
}

function obElegir(k, v) {
  ob[k] = v;
  ob.paso++;
  obRender();
}

function obGuardar() {
  const disp = Didactica.rutasDisponibles(libros, lecs, completadasSet()).map(r => r.id);
  const p = Perfil.crear(Object.assign({}, ob, { ts: new Date().toISOString() }), disp);
  LS.set(PERFIL_K, p);
  LS.set(SES_MODO_K, p.modo);
  perfilSubir(p);
  if (typeof track === 'function') track('onboarding', { objetivo: p.objetivo, minutos: p.minutos, dias: p.dias, ruta: p.ruta });
  ob = null;
  showView('home');
  toast('Ruta guardada');
}

/* ── Tú: constancia, resumen semanal, dominios ── */
let tuAsentadas = new Set();

function tuSemanaHtml() {
  const ini = Dia.inicioSemana(Dia.hoy());
  const f = fechasActividad();
  if (isNocheCerrada()) f.push(new Date().toISOString());
  const activos = Dia.semana(f);
  const puntos = DIAS_LBL.map((l, i) => {
    const d = new Date(ini + 'T12:00:00'); d.setDate(d.getDate() + i);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return `<span class="tu-dia${activos.has(k) ? ' on' : ''}${k === Dia.hoy() ? ' hoy' : ''}"><i></i>${l}</span>`;
  }).join('');
  const sem = estadoSemana();
  const p = perfilActivo();
  const seguidas = p ? Dia.semanasCumplidas(f, p.dias) : 0;
  return `<div class="tu-semana">${puntos}</div>
    <p class="tu-linea"><b>${esc(sem.texto)}</b>${p && seguidas ? ` · ${seguidas} semana${seguidas === 1 ? '' : 's'} seguida${seguidas === 1 ? '' : 's'} con tu objetivo` : ''}</p>`;
}

function tuResumenHtml() {
  const ini = Dia.inicioSemana(Dia.hoy());
  const enSemana = f => f && Dia.inicioSemana(Dia.logico(f)) === ini;
  const leidas = new Set(prog.filter(p => p.tipo === 'leccion' && enSemana(p.fecha)).map(p => p.item_id)).size;
  const tarjetas = revisiones.filter(enSemana).length;
  return `<div class="srs-stats-grid">
    <div class="srs-stat"><div class="srs-stat-num">${leidas}</div><div class="srs-stat-lbl">Lecciones</div></div>
    <div class="srs-stat"><div class="srs-stat-num">${tarjetas}</div><div class="srs-stat-lbl">Tarjetas</div></div>
    <div class="srs-stat"><div class="srs-stat-num" id="tu-acciones">–</div><div class="srs-stat-lbl">Acciones</div></div>
  </div>`;
}

function tuDominiosHtml() {
  const d = Didactica.dominios(libros, lecs, completadasSet(), tuAsentadas);
  if (!d.length) return '';
  return d.map(e => `<details class="dom-eje">
    <summary>
      <span class="dom-nombre">${esc(e.eje)}</span>
      <span class="dom-cifra">${e.hechas}/${e.total}${e.asentadas ? ` · ${e.asentadas} asentada${e.asentadas === 1 ? '' : 's'}` : ''}</span>
      <span class="dom-barra"><i style="width:${e.pct}%"></i></span>
    </summary>
    ${e.subs.map(s => `<div class="dom-sub">
      <span class="dom-nombre">${esc(s.sub)}</span>
      <span class="dom-cifra">${s.hechas}/${s.total}</span>
      <span class="dom-barra"><i style="width:${s.pct}%"></i></span>
    </div>`).join('')}
  </details>`).join('');
}

function renderTu() {
  const root = document.getElementById('tu-cont');
  if (!root) return;
  const p = perfilActivo();
  const ruta = rutaActivaItems();
  const fila = (t, sub, fn) => `<button type="button" class="tu-row" onclick="${fn}"><span class="tu-row-t">${t}</span><span class="tu-row-s">${sub}</span></button>`;
  root.innerHTML = `
    <div class="tu-col tu-col-a">
    <p class="sec-label">Esta semana</p>
    ${tuSemanaHtml()}
    ${tuResumenHtml()}
    ${typeof abrirLlevaste === 'function' ? `<button type="button" class="tu-row ll-entrar" onclick="abrirLlevaste()"><span class="tu-row-t">Lo que te llevaste</span><span class="tu-row-s">Las ideas de tu semana, lo que guardaste y lo que fallaste</span></button>` : ''}
    <p class="tu-nota">Cuenta leer y repasar. El día acaba a las 04:00.</p>
    </div>
    <div class="tu-col tu-col-b">
    <p class="sec-label tu-sec-dom">Mapa de dominios</p>
    <p class="tu-nota" style="margin-top:0">Lecciones leídas por eje; «asentadas» son las que ya recuerdas con firmeza.</p>
    <div id="tu-dominios" class="dom-lista">${tuDominiosHtml()}</div>
    </div>
    <div class="tu-list" style="margin-top:2rem">
      ${fila('Tu ruta', p ? (ruta ? esc(ruta.titulo) + ` · ${ruta.pct}%` : 'Sin ruta fija') + ` · ${p.minutos} min · ${p.dias === 7 ? 'cada día' : p.dias + ' días'}` : 'Elige objetivo, tiempo y días', 'perfilEmpezar()')}
      ${fila('Tu estudio', 'Constancia, variedad, retención y retos', 'tuEstudio()')}
      ${fila('Listas', `${typeof ListasUI !== 'undefined' ? ListasUI.cargar().length : 0} listas · para ordenar o compartir`, "showView('listas')")}
      ${modoCarta() ? '' : fila('Estantería en papel', 'Lo que tienes, lo que quieres y lo que regalarías', "showView('papel')") + fila('Escuchar', 'Cola de lecciones, temporizador y lo ya escuchado', "showView('escucha')")}
      ${fila('Guardados', `${favLecs().length} lecciones · ${favLibros().length} libros`, "showView('favoritos')")}
      ${typeof Cuenta !== 'undefined' ? fila('Cuenta', Cuenta.activa() ? esc(Cuenta.email()) + ' · Cerrar sesión' : 'Inicia sesión para tener lo mismo en todos tus dispositivos', 'Cuenta.abrir()') : ''}
      ${typeof RespaldoUI !== 'undefined' && !(typeof modoCarta === 'function' && modoCarta()) ? fila('Copia de seguridad', 'Exporta o importa tu progreso en un archivo', "document.getElementById('respaldo-panel').hidden=!document.getElementById('respaldo-panel').hidden") + `<div id="respaldo-panel" class="respaldo-panel" hidden>
        <p>Un archivo JSON con tus lecciones leídas, el repaso espaciado, favoritos, ideas guardadas, notas y listas. Importarlo combina con lo que ya tienes: no borra nada y te pide confirmación antes de sobrescribir.</p>
        <div class="respaldo-btns"><button type="button" class="respaldo-btn" onclick="RespaldoUI.exportar(this)">Exportar</button><button type="button" class="respaldo-btn" onclick="RespaldoUI.elegir()">Importar…</button></div>
      </div>` : ''}
      ${fila('Avisos', 'Recordatorio diario y ajustes', 'toggleNotifPanel()')}
      ${fila('Mapa de conexiones', 'Autores y tesis cruzadas', "location.href='mapa.html'")}
    </div>`;
  tuCargarAsentadas();
  tuCargarAcciones();
}

/* Lecciones con su reflexión en nivel firme (≥4: 16 días o más). Si falla, solo se omite. */
async function tuCargarAsentadas() {
  try {
    const r = await sbAll(`repaso?select=leccion_id&modo=eq.reflexion&estado=eq.activa&nivel=gte.4&usuario_id=eq.${SRS_USER}`);
    tuAsentadas = new Set((r || []).map(x => x.leccion_id).filter(Boolean));
    const el = document.getElementById('tu-dominios');
    if (el) el.innerHTML = tuDominiosHtml();
  } catch (e) {}
}

async function tuCargarAcciones() {
  try {
    const ini = Dia.inicioSemana(Dia.hoy());
    const r = await sb(`compromisos?select=id&usuario_id=eq.${SRS_USER}&created_at=gte.${ini}T00:00:00`);
    const el = document.getElementById('tu-acciones');
    if (el) el.textContent = String((r || []).length);
  } catch (e) {}
}


/* ── Perfil en la base (tabla perfil_usuario) ──
   El navegador sigue siendo la fuente inmediata; la base evita perder la ruta y el objetivo si se
   borran los datos del navegador o se cambia de dispositivo. Si la tabla no existe, no pasa nada. */
let perfilOff = false;
async function perfilSubir(p) {
  if (perfilOff || !Perfil.completo(p)) return;
  try {
    await sb('perfil_usuario?on_conflict=usuario_id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(Perfil.aFila(p, SRS_USER))
    });
  } catch (e) { if (/PGRST205|42P01|does not exist|Could not find|not find the table/i.test(String(e.message))) perfilOff = true; }
}
async function perfilSincronizar() {
  if (perfilOff) return;
  let fila = null;
  try {
    const r = await sb(`perfil_usuario?select=*&usuario_id=eq.${SRS_USER}&limit=1`);
    fila = (r && r[0]) || null;
  } catch (e) {
    if (/PGRST205|42P01|does not exist|Could not find|not find the table/i.test(String(e.message))) perfilOff = true;
    return;
  }
  const dec = Perfil.reconciliar(getPerfil(), Perfil.desdeFila(fila));
  if (dec.accion === 'subir') perfilSubir(dec.perfil);
  else if (dec.accion === 'bajar') {
    const disp = Didactica.rutasDisponibles(libros, lecs, completadasSet()).map(r => r.id);
    const p = Perfil.crear(Object.assign({}, dec.perfil), disp);
    p.ts = dec.perfil.ts;
    LS.set(PERFIL_K, p);
    LS.set(SES_MODO_K, p.modo);
    if (typeof renderAtril === 'function') renderAtril();
  }
}


/* ── Tu estudio: cómo usas la herramienta (lógica y pruebas en lib/estudio.js; diseño en docs/estudio-uso.md) ── */
const DIAS_CORTO = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
async function tuEstudio() {
  const root = document.getElementById('tu-cont'); if (!root) return;
  root.innerHTML = '<button class="back-btn" onclick="renderTu()">← Tú</button><p class="tu-nota">Calculando…</p>';
  let repaso = [], revReto = [], intentos = [];
  try { repaso = await sbAll(`repaso?select=leccion_id,pregunta_id,nivel,estado,veces_correcta,veces_incorrecta&estado=eq.activa&usuario_id=eq.${SRS_USER}`); } catch (e) {}
  try { revReto = await sbAll(`revisiones_reto?select=veredicto&usuario_id=eq.${USUARIO_ID}`); } catch (e) {}
  try { intentos = await sbAll(`repaso_intentos?select=evaluacion,dias_desde_ultima&usuario_id=eq.${SRS_USER}`); } catch (e) {}
  const rd = typeof RetosUI !== 'undefined' ? RetosUI.datos() : { respuestas: [], activos: 0 };
  const e = Estudio.analizar({
    prog, revisiones, repaso, libros, lecs, preg, respuestas: rd.respuestas, revisionesReto: revReto,
    retosActivos: rd.activos, tiempo: typeof TiempoUI !== 'undefined' ? TiempoUI.datos() : [], escuchado: typeof TiempoUI !== 'undefined' ? TiempoUI.escuchado() : [], intentos, dejados: librosDejados(), minutos: Didactica.minutosLectura, diaDe: f => Dia.logico(f), hoy: Dia.hoy()
  });
  root.innerHTML = '<button class="back-btn" onclick="renderTu()">← Tú</button>' + estudioHtml(e);
}
const estBarra = (txt, valor, max, cifra) => `<div class="est-fila"><span class="est-t">${esc(txt)}</span><span class="est-barra"><i style="width:${max ? Math.round(valor / max * 100) : 0}%"></i></span><span class="est-c">${cifra}</span></div>`;
const estMin = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim() : `${m} min`;
const estCifra = (n, l) => `<div class="srs-stat"><div class="srs-stat-num">${n == null ? '–' : n}</div><div class="srs-stat-lbl">${l}</div></div>`;
function estudioHtml(e) {
  const c = e.constancia, v = e.variedad, r = e.retencion, t = e.retos, pr = t.predicciones;
  const maxSem = Math.max(1, ...c.semanas.map(s => s.lecciones));
  const maxDia = Math.max(1, ...c.porDia);
  const obs = e.observaciones.length
    ? `<ul class="est-obs">${e.observaciones.map(o => `<li>${esc(o)}</li>`).join('')}</ul>`
    : '<p class="tu-nota">Todavía hay pocos datos para decir nada fiable. Se irán sumando con el uso.</p>';
  return `<h1 class="page-title" style="margin-bottom:0.3rem">Tu estudio</h1>
    <p class="page-sub" style="margin-bottom:1.2rem">Cómo usas la herramienta. Son cifras tuyas, sin comparar con nadie.</p>
    <p class="sec-label">Lo que se ve</p>${obs}

    <p class="sec-label est-sec">Constancia</p>
    <div class="srs-stats-grid">${estCifra(c.dias30, 'Días activos (30 d)')}${estCifra(c.actual, 'Racha actual')}${estCifra(c.mejor, 'Mejor racha')}</div>
    <p class="est-sub">Lecciones distintas por semana (últimas 8)</p>
    ${c.semanas.map((s, i) => estBarra(i === 7 ? 'Esta semana' : 'Hace ' + (7 - i) + ' sem.', s.lecciones, maxSem, s.lecciones)).join('')}
    <p class="est-sub">Por día de la semana (${c.nLecturas} lecturas en total)</p>
    ${c.porDia.map((n, i) => estBarra(DIAS_CORTO[i], n, maxDia, n)).join('')}
    <p class="est-sub">Franja del día: ${['madrugada', 'mañana', 'tarde', 'noche'].map(k => `${k} ${c.franjas[k]}`).join(' · ')}</p>
    <p class="tu-nota">Días activos cuenta leer, repasar y contestar retos. Total desde el principio: ${c.diasTotal} días.</p>

    <p class="sec-label est-sec">Variedad</p>
    <div class="srs-stats-grid">${estCifra(v.librosTocados, 'Libros tocados')}${estCifra(v.libros30, 'En 30 días')}${estCifra(v.terminados, 'Terminados')}</div>
    ${v.ejes.map(x => estBarra(x.eje, x.lecciones, v.ejes[0].lecciones, `${x.lecciones} · ${x.pct} %`)).join('') || '<p class="tu-nota">Aún no has leído ninguna lección.</p>'}
    ${v.tiempoReal.segundos ? `<p class="est-sub">Tiempo real con la lección en pantalla</p>
    ${v.tiempoReal.libros.map(x => estBarra(x.titulo, x.segundos, v.tiempoReal.libros[0].segundos, Tiempo.texto(x.segundos))).join('')}
    <p class="tu-nota">Total medido: ${Tiempo.texto(v.tiempoReal.segundos)} en ${v.tiempoReal.dias} día${v.tiempoReal.dias === 1 ? '' : 's'} (desde el ${esc(v.tiempoReal.desde)}), unos ${Tiempo.texto(v.tiempoReal.mediaPorDia)} por día de uso. «${esc(v.tiempoReal.libroMas.titulo)}» es el libro con más tiempo (${v.tiempoReal.libroMas.pct} %). Solo cuenta con la lección en pantalla, la pestaña visible y toques o desplazamientos en los últimos 90 segundos.</p>`
      : '<p class="tu-nota">El tiempo real se empieza a medir desde hoy: aparecerá aquí cuando lo hayas acumulado.</p>'}
    ${e.escucha.segundos ? `<p class="tu-nota">Escuchado: ${Tiempo.texto(e.escucha.segundos)} de audio en ${e.escucha.lecciones} ${e.escucha.lecciones === 1 ? 'lección' : 'lecciones'}, ${Tiempo.texto(e.escucha.semana)} en los últimos 7 días. Se cuenta aparte del tiempo en pantalla.</p>` : ''}
    ${v.libroMasTiempo ? `<p class="est-sub">Libros a los que más tiempo has dedicado (estimado, contando relecturas)</p>
    ${v.tiempoLibros.map(x => estBarra(x.titulo, x.minutos, v.tiempoLibros[0].minutos, estMin(x.minutos) + (x.relecturas ? ` · ${x.relecturas} rel.` : ''))).join('')}
    <p class="tu-nota">«${esc(v.libroMasTiempo.titulo)}»: ${estMin(v.libroMasTiempo.minutos)} (${v.libroMasTiempo.pct} % de ${estMin(v.minutosTotal)}). Es una estimación: minutos de lectura de cada lección × las veces que la has leído, no el tiempo real en pantalla.
      ${v.libroMasReleido ? `Libro que más relees: «${esc(v.libroMasReleido.titulo)}» (${v.libroMasReleido.relecturas} relectura${v.libroMasReleido.relecturas === 1 ? '' : 's'} en ${v.libroMasReleido.releidas} lección${v.libroMasReleido.releidas === 1 ? '' : 'es'}).` : 'Aún no hay relecturas registradas.'}
      Las relecturas se cuentan desde hoy: antes la app no las guardaba.</p>` : ''}
    ${v.libroMasLeido ? `<p class="tu-nota">Libro más leído por número de lecciones: «${esc(v.libroMasLeido.titulo)}» (${v.libroMasLeido.lecciones} lecciones, ${v.libroMasLeido.pct} % de todo). Empezados sin terminar: ${v.empezadosSinTerminar}.</p>` : ''}
    ${v.ejesSinTocar.length ? `<p class="tu-nota">Ejes que aún no has tocado: ${v.ejesSinTocar.map(esc).join(', ')}.</p>` : ''}

    <p class="sec-label est-sec">Retención</p>
    <div class="srs-stats-grid">${estCifra(r.acierto == null ? null : r.acierto + ' %', 'Aciertos en repaso')}${estCifra(r.leccionesEnRepaso, 'Lecciones en repaso')}${estCifra(r.asentadas, 'Asentadas')}</div>
    <p class="tu-nota">${r.intentos} respuestas en el repaso espaciado${r.intentos < Estudio.MIN.retencion ? ' (aún pocas: no lo tomes como una medida firme)' : ''}.</p>
    ${e.olvido ? `<p class="est-sub">Aciertos según los días desde la última vez</p>${e.olvido.map(x => estBarra(x.tramo, x.acierto, 100, `${x.acierto} % · ${x.n}`)).join('')}` : ''}
    ${r.porEje.filter(x => x.intentos).map(x => estBarra(x.eje, x.acierto || 0, 100, `${x.acierto} % · ${x.intentos}`)).join('')}
    ${r.fragiles.length ? `<p class="est-sub">Lo que más se te escapa</p>${r.fragiles.map(g => `<div class="est-frag"><b>${esc(g.titulo)}</b> <span>${esc(g.libro)} · ${g.acierto} % en ${g.intentos}</span></div>`).join('')}` : ''}

    <p class="sec-label est-sec">Retos de pensamiento</p>
    <div class="srs-stats-grid">${estCifra(t.contestados, 'Contestados')}${estCifra(t.explicalo, 'Explícalo')}${estCifra(t.revisiones, 'Revisiones')}</div>
    ${t.revisiones ? `<p class="tu-nota">Al revisar: lo mismo ${t.igual} · con matices ${t.matizo} · has cambiado ${t.cambio}.</p>` : ''}
    <p class="tu-nota">Predicciones: ${pr.total} · acertadas ${pr.acerto}, falladas ${pr.fallo}, a medias ${pr.a_medias}, pendientes ${pr.pendientes}${pr.comprobadas >= Estudio.MIN.predicciones ? ` · acierto ${pr.aciertoPct} %` : ''}.</p>`;
}
