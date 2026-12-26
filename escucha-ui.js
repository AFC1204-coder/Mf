/* ═══════════════════════════════════════════
   MODO ESCUCHA — cola de lecciones de cualquier libro, temporizador, seguir donde se quedó y lo escuchado.
   Lógica pura y pruebas: lib/escucha.js. El sonido lo lleva el reproductor de la lección (tts* en app.js),
   que reutiliza el mismo elemento de audio: así la cola sigue sonando con la pantalla bloqueada.
═══════════════════════════════════════════ */
const EscuchaUI = (() => {
  const POS_K = 'scs2_audio_pos', OIDAS_K = 'scs2_audio_oidas', MAX_POS = 10;
  let enMarcha = false, fin = null, tAnt = null, idAnt = null, ultimoGuardado = 0, sinGuardar = null;

  const cola = () => Escucha.normalizar(LS.get(COLA_K, []));
  const lecDe = id => lecs.find(l => l.id === id) || null;
  const visibles = () => cola().map(lecDe).filter(Boolean);
  function guardarCola(ids) { LS.set(COLA_K, Escucha.normalizar(ids)); estadoMarcar('cola'); estadoSubirPronto('cola'); }
  const segundos = l => { const g = ttsGrabado(l); return g ? Number(g.s) || 0 : Didactica.minutosLectura(l) * 60; };
  const minutos = ls => Math.max(1, Math.round(ls.reduce((s, l) => s + segundos(l), 0) / 60));

  /* ── Lo que pregunta el reproductor ── */
  const activa = () => enMarcha && !!lecActual && cola().includes(lecActual.id);
  const siguiente = id => { let s = id; do { s = Escucha.siguiente(cola(), s); } while (s && !lecDe(s)); return s ? lecDe(s) : null; };
  function parar() { enMarcha = false; }

  function reanudar(id, a) {
    const p = LS.get(POS_K, {})[id], s = p ? Escucha.reanudar({ id, s: p.s }, id, a.duration) : 0;
    tAnt = null; idAnt = id;
    if (s) { try { a.currentTime = s; toast('Sigues donde lo dejaste'); } catch (e) {} }
  }
  function tiempo(id, a) {
    if (!id) return;
    const t = a.currentTime, d = idAnt === id && tAnt != null ? Escucha.sonado(tAnt, t, a.playbackRate) : 0;
    tAnt = t; idAnt = id;
    if (!sinGuardar || sinGuardar.id !== id) { const p = LS.get(POS_K, {})[id]; sinGuardar = { id, s: t, o: (p && p.o) || 0 }; }
    sinGuardar.s = t; sinGuardar.o += d;
    if (d) TiempoUI.oir(id, d);
    if (Date.now() - ultimoGuardado > 5000) guardar();
    if (Escucha.apagar(fin, Date.now(), false)) { fin = null; a.pause(); pintarReloj(); toast('Temporizador: audio en pausa'); }
  }
  function guardar() {
    if (!sinGuardar) return;
    ultimoGuardado = Date.now();
    const p = LS.get(POS_K, {}); p[sinGuardar.id] = { s: Math.round(sinGuardar.s), o: Math.round(sinGuardar.o), ts: ultimoGuardado };
    Object.keys(p).sort((a, b) => p[b].ts - p[a].ts).slice(MAX_POS).forEach(k => { delete p[k]; });
    LS.set(POS_K, p);
  }
  /** Acabó una lección. Devuelve false si el temporizador pide parar aquí. */
  function finLeccion(id, duracion) {
    if (id) {
      const oido = sinGuardar && sinGuardar.id === id ? sinGuardar.o : 0;
      const p = LS.get(POS_K, {}); delete p[id]; LS.set(POS_K, p); sinGuardar = null; tAnt = null;
      TiempoUI.guardar();
      if (Escucha.oida(oido, duracion)) {
        if (typeof track === 'function') track('audio_oido', { lec: id, s: Math.round(oido) });
        if (!completadasSet().has(id)) LS.set(OIDAS_K, Escucha.anadir(LS.get(OIDAS_K, []), [id]));
      }
      if (enMarcha && cola().includes(id)) { const sig = siguiente(id); if (sig) setTimeout(() => guardarCola(Escucha.quitar(cola(), id)), 1500); else guardarCola(Escucha.quitar(cola(), id)); }
    }
    if (Escucha.apagar(fin, Date.now(), true)) { fin = null; pintarReloj(); return false; }
    if (!ttsSeguir() && !document.hidden) document.querySelector('#leccion-contenido .check')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }

  /* ── En la lección ── */
  const reloj = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>';
  const mas = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h13M3 12h9M3 18h9M18 12v8M14 16h8"/></svg>';
  function botonesHtml(id) {
    const en = cola().includes(id);
    return `<button class="tts-btn${en ? ' active' : ''}" id="esc-cola-btn" onclick="EscuchaUI.alternar('${id}')" title="${en ? 'Quitar de la cola' : 'Añadir a la cola de escucha'}" aria-pressed="${en}">${mas}</button>
    <button class="tts-btn${fin ? ' active' : ''}" id="esc-reloj-btn" onclick="EscuchaUI.temporizador()" title="Temporizador de apagado">${reloj}</button>`;
  }
  function alternar(id) {
    const en = cola().includes(id);
    guardarCola(en ? Escucha.quitar(cola(), id) : Escucha.anadir(cola(), [id]));
    const b = document.getElementById('esc-cola-btn'); if (b) { b.classList.toggle('active', !en); b.setAttribute('aria-pressed', String(!en)); }
    toast(en ? 'Fuera de la cola' : `En la cola · ${visibles().length} ${visibles().length === 1 ? 'lección' : 'lecciones'}`);
  }
  const PASOS = [null, 15, 30, 45, 'leccion'];
  let paso = 0;
  function temporizador(v) {
    if (v === undefined) { paso = fin ? (paso + 1) % PASOS.length : 1; v = PASOS[paso]; } else paso = Math.max(0, PASOS.indexOf(v));
    fin = v === 'leccion' ? 'leccion' : v ? Date.now() + v * 60000 : null;
    pintarReloj();
    toast(!fin ? 'Temporizador apagado' : fin === 'leccion' ? 'Se parará al acabar esta lección' : `Se parará en ${v} minutos`);
    if (document.getElementById('view-escucha')?.classList.contains('active')) render();
  }
  function pintarReloj() { const b = document.getElementById('esc-reloj-btn'); if (b) b.classList.toggle('active', !!fin); if (!fin) paso = 0; }

  /* ── Escuchar la cola ── */
  function reproducir(id) {
    const l = lecDe(id) || visibles()[0];
    if (!l) { toast('La cola está vacía'); return; }
    enMarcha = true;
    libroActual = libros.find(b => b.id === l.libro_id) || null;
    if (typeof track === 'function') track('escucha', { accion: 'empezar', n: visibles().length });
    verLeccion(l.id);
    ttsTogglePlay();                          // dentro del toque: el móvil exige que el primer sonido salga de un gesto
  }
  function meter(ids, vacio) {
    const antes = cola().length;
    guardarCola(Escucha.anadir(cola(), ids));
    const n = cola().length - antes;
    toast(n ? `${n} ${n === 1 ? 'lección añadida' : 'lecciones añadidas'}` : (ids.length ? 'Ya estaban en la cola' : vacio));
    if (document.getElementById('view-escucha')?.classList.contains('active')) render();
  }
  const leidasRecientes = () => prog.filter(p => p.tipo === 'leccion' && p.resultado === 'correcta').sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || ''))).map(p => p.item_id);
  function meterMedias() { meter(Escucha.aMedias({ lecs, leidas: leidasRecientes(), dejados: librosDejados(), conAudio: l => !!ttsGrabado(l) }), 'No tienes libros a medias con audio'); }
  function meterHilo() { if (!hiloActual) { renderHilo(); } meter(hiloActual ? [hiloActual.ancla.lec.id].concat(hiloActual.voces.map(v => v.lec.id)) : [], 'Hoy no hay hilo'); }
  function meterLista(id) {
    const l = ListasUI.cargar().find(x => x.id === id); if (!l) return;
    const orden = b => lecs.filter(x => x.libro_id === b).sort((a, c) => (a.orden || 0) - (c.orden || 0)).map(x => x.id);
    meter(l.items.flatMap(i => i.tipo === 'libro' ? orden(i.id) : [i.id]), 'Esa lista está vacía');
  }
  const mover = (id, d) => { guardarCola(Escucha.mover(cola(), id, d)); render(); };
  const quitar = id => { guardarCola(Escucha.quitar(cola(), id)); render(); };
  const vaciar = () => { guardarCola([]); parar(); render(); };

  /* ── Lo escuchado: se ofrece marcarlo, nunca se marca solo ── */
  const oidas = () => { const c = completadasSet(); return Escucha.normalizar(LS.get(OIDAS_K, [])).filter(id => !c.has(id) && lecDe(id)); };
  async function marcar(id) {
    await marcarCompletada(id, { sinNavegar: true });
    if (!completadasSet().has(id)) return;
    LS.set(OIDAS_K, Escucha.quitar(LS.get(OIDAS_K, []), id));
    render();
    const l = lecDe(id), q = l && Didactica.preguntasParaLeccion(l, preg, 1)[0], hueco = document.getElementById('esc-pregunta');
    if (q && hueco) { hueco.innerHTML = `<p class="tu-nota">De «${esc(l.titulo)}»:</p>` + preguntaHtml(q); hueco.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
  const olvidar = id => { LS.set(OIDAS_K, Escucha.quitar(LS.get(OIDAS_K, []), id)); render(); };

  const fuente = l => { const b = libros.find(x => x.id === l.libro_id); return b ? esc(b.titulo.split(': ')[0]) : ''; };
  function render() {
    const root = document.getElementById('escucha-cont'); if (!root) return;
    const c = visibles(), o = oidas(), ls = ListasUI.cargar().filter(l => l.items.length);
    root.innerHTML = `
      ${c.length ? `<div class="esc-cab"><p>${c.length} ${c.length === 1 ? 'lección' : 'lecciones'} · ${minutos(c)} min</p><button type="button" class="mz-btn" onclick="EscuchaUI.reproducir()">Escuchar</button></div>
      <ol class="esc-lista">${c.map((l, i) => `<li><button type="button" class="pap-lib" onclick="EscuchaUI.reproducir('${l.id}')"><b>${esc(l.titulo)}</b><span>${fuente(l)} · ${Math.max(1, Math.round(segundos(l) / 60))} min${ttsGrabado(l) ? '' : ' · voz del dispositivo'}</span></button>
        <span class="esc-acc"><button type="button" onclick="EscuchaUI.mover('${l.id}',-1)" aria-label="Subir"${i ? '' : ' disabled'}>↑</button><button type="button" onclick="EscuchaUI.mover('${l.id}',1)" aria-label="Bajar"${i < c.length - 1 ? '' : ' disabled'}>↓</button><button type="button" onclick="EscuchaUI.quitar('${l.id}')" aria-label="Quitar">✕</button></span></li>`).join('')}</ol>
      <div class="esc-reloj"><span>Parar:</span>${[[null, 'Al final'], [15, '15 min'], [30, '30 min'], [45, '45 min'], ['leccion', 'Tras una lección']].map(([v, t]) => `<button type="button" class="ie-chip${(v === null ? !fin : PASOS[paso] === v && fin) ? ' on' : ''}" onclick="EscuchaUI.temporizador(${v === 'leccion' ? "'leccion'" : v})">${t}</button>`).join('')}</div>`
      : '<p class="tu-nota">La cola está vacía. Llénala con un toque, o usa el botón de la cola en el reproductor de cualquier lección.</p>'}
      <p class="sec-label pap-sec">Añadir</p>
      <div class="esc-mas"><button type="button" class="act-btn secondary" onclick="EscuchaUI.meterMedias()">Lo que tengo a medias</button><button type="button" class="act-btn secondary" onclick="EscuchaUI.meterHilo()">El hilo de hoy</button>${ls.map(l => `<button type="button" class="act-btn secondary" onclick="EscuchaUI.meterLista('${escAttr(l.id)}')">Lista: ${esc(l.nombre)}</button>`).join('')}${c.length ? '<button type="button" class="act-btn secondary" onclick="EscuchaUI.vaciar()">Vaciar la cola</button>' : ''}</div>
      ${o.length ? `<p class="sec-label pap-sec">Escuchadas, sin marcar como leídas</p><ul class="pap-lista">${o.map(id => { const l = lecDe(id); return `<li class="pap-fila"><button type="button" class="pap-lib" onclick="verLeccion('${id}')"><b>${esc(l.titulo)}</b><span>${fuente(l)}</span></button><div class="pap-acc"><button type="button" onclick="EscuchaUI.marcar('${id}')">Marcar leída</button><button type="button" onclick="EscuchaUI.olvidar('${id}')">Quitar</button></div></li>`; }).join('')}</ul>` : ''}
      <div id="esc-pregunta"></div>`;
  }
  /** En Hoy: la cola preparada, lo escuchado sin marcar o la entrada al modo escucha. */
  function hoyHtml() {
    if (modoCarta() || !lecs.length) return '';
    const c = visibles(), o = oidas();
    const sub = c.length ? `${c.length} ${c.length === 1 ? 'lección' : 'lecciones'} en cola · ${minutos(c)} min` : 'Prepara una cola para ir andando o conduciendo';
    return `<div class="ih-fila"><div class="ih-txt"><p class="ih-k">Escuchar</p><p class="ih-pasos-txt">${sub}${o.length ? ` · ${o.length} por marcar` : ''}</p></div>
      <div class="ih-acc">${c.length ? '<button type="button" class="ih-ghost" onclick="showView(\'escucha\')">Ver cola</button><button type="button" class="ih-go" onclick="EscuchaUI.reproducir()">Escuchar</button>' : '<button type="button" class="ih-ghost" onclick="showView(\'escucha\')">Preparar</button>'}</div></div>`;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); });

  return { activa, siguiente, parar, reanudar, tiempo, guardar, fin: finLeccion, botonesHtml, alternar, temporizador, reproducir, meter, meterMedias, meterHilo, meterLista, mover, quitar, vaciar, marcar, olvidar, render, hoyHtml };
})();
