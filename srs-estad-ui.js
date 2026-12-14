/* ═══════════════════════════════════════════
   REPASO → ESTADÍSTICAS
   Racha de estudio, lo que toca hoy, vencimientos de los próximos 7 días y retención por eje,
   con los datos SRS que ya existen (tabla repaso). Cálculo en lib/srs-estad.js.
═══════════════════════════════════════════ */
(function () {
  const LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  let cache = null, pidiendo = null; // cache: { t, filas }

  function ejeDeFila(r) {
    const libroId = (r.leccion && r.leccion.libro_id) || (r.pregunta && r.pregunta.libro_id)
      || (r.leccion_id && (lecs.find(l => l.id === r.leccion_id) || {}).libro_id)
      || (r.pregunta_id && (preg.find(p => p.id === r.pregunta_id) || {}).libro_id);
    const libro = libroId && libros.find(l => l.id === libroId);
    return libro ? getEjePrincipal(libro) : null;
  }

  function html(e) {
    const racha = typeof calcStreak === 'function' ? calcStreak() : 0;
    const max = Math.max(1, ...e.proximos.map(p => p.n));
    const barras = e.proximos.map((p, i) => {
      const dd = +p.dia.slice(8, 10), ds = LETRA[SrsEstad.diaSemana(p.dia)];
      return `<div class="se-dia" role="listitem" aria-label="${i === 0 ? 'Mañana' : 'Día ' + dd}: ${p.n} ${p.n === 1 ? 'tarjeta' : 'tarjetas'}">
        <span class="se-n">${p.n}</span>
        <span class="se-barra"><i style="height:${Math.round(p.n / max * 100)}%"></i></span>
        <span class="se-lbl">${ds}<small>${dd}</small></span>
      </div>`;
    }).join('');
    const ret = e.retencion.length
      ? e.retencion.map(x => `<div class="se-ret-row">
          <span class="se-ret-eje">${typeof ejeIcon === 'function' && x.eje !== 'Sin eje' ? ejeIcon(x.eje) + ' ' : ''}${esc(x.eje)}</span>
          <span class="se-ret-bar" aria-hidden="true"><i style="width:${x.pct}%"></i></span>
          <span class="se-ret-pct">${x.pct} %<small>${x.respuestas} ${x.respuestas === 1 ? 'respuesta' : 'respuestas'}</small></span>
        </div>`).join('')
      : '<p class="tu-nota" style="margin:0">Aún no hay respuestas de repaso: aparecerá cuando aciertes o falles tarjetas.</p>';
    return `
      <p class="sec-label" style="margin-bottom:0.8rem">Estadísticas</p>
      <div class="se-cifras">
        <div class="se-cifra"><b>${racha}</b><span>${racha === 1 ? 'día de racha' : 'días de racha'}</span></div>
        <div class="se-cifra"><b>${e.hoy}</b><span>tocan hoy${e.atrasadas ? ` · ${e.atrasadas} atrasadas` : ''}</span></div>
        <div class="se-cifra"><b>${e.totalProximos}</b><span>en los próximos 7 días</span></div>
        <div class="se-cifra"><b>${e.total.pct == null ? '—' : e.total.pct + ' %'}</b><span>retención global</span></div>
      </div>
      <p class="se-sub">Vencimientos por día</p>
      <div class="se-dias" role="list">${barras}</div>
      <p class="se-sub">Retención por eje <small>(aciertos entre aciertos y fallos)</small></p>
      <div class="se-ret">${ret}</div>
      <p class="tu-nota" style="margin-top:0.8rem">La racha cuenta los días seguidos leyendo o repasando (el día acaba a las 04:00). Cada sesión toma como mucho 20 tarjetas.</p>`;
  }

  async function cargar() {
    const el = document.getElementById('srs-estad');
    if (!el || (typeof modoCarta === 'function' && modoCarta())) return;
    try {
      if (!cache || Date.now() - cache.t > 60e3) {
        pidiendo = pidiendo || sbAll(`repaso?select=modo,leccion_id,pregunta_id,estado,proxima_revision,veces_correcta,veces_incorrecta,leccion:lecciones(libro_id),pregunta:preguntas(libro_id)&usuario_id=eq.${encodeURIComponent(SRS_USER)}`)
          .then(filas => { cache = { t: Date.now(), filas: filas || [] }; }).finally(() => { pidiendo = null; });
        await pidiendo;
      }
      const e = SrsEstad.calcular({ items: cache.filas, hoy: Dia.hoy(), logico: f => Dia.logico(f), ejeDe: ejeDeFila, dias: 7 });
      const destino = document.getElementById('srs-estad');
      if (destino) destino.innerHTML = html(e);
    } catch (err) {
      console.warn('Estadísticas de repaso:', err);
      const destino = document.getElementById('srs-estad');
      if (destino) destino.innerHTML = '';
    }
  }

  /** Tras repasar, los datos cambian: la próxima vez se vuelven a leer. */
  function invalidar() { cache = null; }

  window.SrsEstadUI = { cargar, invalidar };
})();
