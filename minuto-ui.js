/* ═══════════════════════════════════════════
   REPASO DE UN MINUTO — una sola pregunta de algo ya leído, donde ya miras: en Hoy y al empezar otra lección
   del mismo libro. Un toque para responder o pasar. Cada respuesta va al repaso espaciado (registrar_repaso).
   Límite por día y contador: lib/mazo.js (cabeRepaso, contarRepaso).
═══════════════════════════════════════════ */
const MinutoUI = (() => {
  const CUENTA_K = 'scs2_mazo_repaso', REPARTO_K = 'scs2_reparto_dia', LIBRO_K = 'scs2_minuto_libros';
  let cola, actual = null, pasada = false;     // cola: undefined sin pedir · null pidiendo · [] preguntas vencidas
  const hoy = () => Dia.hoy();
  const cabe = () => Mazo.cabeRepaso(LS.get(CUENTA_K, null), hoy());
  const valida = x => x && x.repaso_id && Array.isArray(x.opciones) && x.opciones.length >= 2 && x.opciones[x.correcta] != null;
  const pedir = (extra) => srsRPC('obtener_cola_repaso', Object.assign({ p_usuario: SRS_USER, p_modo: 'quiz', p_limite: 10 }, extra)).then(r => (r || []).filter(valida));

  /** Lo vencido no se amontona: una vez al día se deja lo más antiguo para hoy y el resto se reparte en tres semanas. */
  async function repartir() {
    if (LS.get(REPARTO_K, '') === hoy()) return;
    try { await srsRPC('repartir_vencidas', { p_usuario: SRS_USER }); LS.set(REPARTO_K, hoy()); }
    catch (e) { console.warn('Repaso: no se pudo repartir lo vencido:', e.message || e); }
  }
  async function cargar() {
    if (cola !== undefined || modoCarta()) return;
    cola = null;
    try { await repartir(); cola = await pedir(); } catch (e) { cola = []; }
    renderHoy();
  }

  function html(r, quien) {
    const f = [r.libro_titulo && `<em>${esc(r.libro_titulo)}</em>`, r.libro_autor && esc(r.libro_autor)].filter(Boolean).join(' · ');
    return `<div class="min-card" data-quien="${quien}"><p class="mz-k">Un minuto · algo que ya leíste</p>${f ? `<p class="mz-src">${f}</p>` : ''}
      <p class="mz-preg">${esc(r.pregunta_texto || '')}</p>
      <div class="mz-opts">${r.opciones.map((o, k) => `<button type="button" class="mz-opt" onclick="MinutoUI.responder(this,${k})">${esc(String(o))}</button>`).join('')}</div>
      <div class="mz-fb" hidden></div>
      <button type="button" class="mz-link min-pasar" onclick="MinutoUI.pasar(this)">Pasar</button></div>`;
  }
  const abiertas = new Map();                  // 'hoy' | 'lec' → pregunta en pantalla

  function renderHoy() {
    const root = document.getElementById('minuto'); if (!root) return;
    if (modoCarta()) { root.hidden = true; return; }
    cargar();
    if (root.querySelector('.min-card.hecha')) return;      // deja leer la explicación
    actual = !pasada && cabe() && Array.isArray(cola) && cola.length ? cola[0] : null;
    root.hidden = !actual;
    if (!actual) { root.innerHTML = ''; return; }
    if (abiertas.get('hoy') === actual && root.innerHTML) return;
    abiertas.set('hoy', actual);
    root.innerHTML = html(actual, 'hoy');
  }
  /** Al abrir una lección sin leer de un libro empezado: una pregunta de lo anterior, plegada. Una vez por libro y día. */
  async function enLeccion(lec) {
    if (modoCarta() || !lec || ttsLeccionId || !cabe()) return;
    const comp = completadasSet(), v = LS.get(LIBRO_K, {});
    if (comp.has(lec.id) || (v.dia === hoy() && (v.ids || []).includes(lec.libro_id)) || !lecs.some(l => l.libro_id === lec.libro_id && comp.has(l.id))) return;
    let r;
    try { r = (await pedir({ p_libro_id: lec.libro_id, p_limite: 1 }))[0]; } catch (e) { return; }
    const ancla = document.getElementById('tts-player');
    if (!r || !lecActual || lecActual.id !== lec.id || !ancla || document.getElementById('minuto-lec')) return;
    LS.set(LIBRO_K, { dia: hoy(), ids: (v.dia === hoy() ? v.ids || [] : []).concat(lec.libro_id) });
    abiertas.set('lec', r);
    ancla.insertAdjacentHTML('afterend', `<details class="min-lec" id="minuto-lec"><summary>Antes de seguir: una pregunta de lo que ya leíste</summary>${html(r, 'lec')}</details>`);
  }

  async function responder(btn, k) {
    const c = btn.closest('.min-card'), r = c && abiertas.get(c.dataset.quien);
    if (!r || c.classList.contains('hecha')) return;
    c.classList.add('hecha');
    const ok = k === r.correcta, btns = c.querySelectorAll('.mz-opt');
    btns.forEach(b => { b.disabled = true; });
    btns[k].classList.add(ok ? 'ok' : 'err');
    if (!ok && btns[r.correcta]) btns[r.correcta].classList.add('ok');
    LS.set(CUENTA_K, Mazo.contarRepaso(LS.get(CUENTA_K, null), hoy()));
    if (Array.isArray(cola)) cola = cola.filter(x => x.repaso_id !== r.repaso_id);
    const otra = c.dataset.quien === 'hoy' && cabe() && Array.isArray(cola) && cola.length;
    const fb = c.querySelector('.mz-fb'); fb.hidden = false;
    fb.innerHTML = `<p class="mz-fb-h ${ok ? 'ok' : 'err'}">${ok ? 'Bien: vuelve más adelante.' : 'No era esa: vuelve mañana.'}</p>
      ${r.explicacion ? `<p class="mz-txt">${esc(Mazo.extracto(r.explicacion, 400))}</p>` : ''}
      ${otra ? '<div class="mz-acc"><button type="button" class="mz-btn ghost" onclick="MinutoUI.otra(this)">Otra pregunta</button></div>' : ''}`;
    c.querySelector('.min-pasar')?.remove();
    if (typeof track === 'function') track('minuto', { donde: c.dataset.quien, accion: ok ? 'acierto' : 'fallo' });
    if (typeof semanaApuntarRespuesta === 'function') semanaApuntarRespuesta(r, ok);
    try { srsContarDia(); } catch (e) {}
    try { await srsRPC('registrar_repaso', { p_repaso_id: r.repaso_id, p_evaluacion: ok ? 'correcto' : 'fallo' }); }
    catch (e) { toast('No se pudo guardar la respuesta'); }
  }
  function otra(btn) { btn.closest('.min-card').classList.remove('hecha'); abiertas.delete('hoy'); renderHoy(); }
  function pasar(btn) {
    const c = btn.closest('.min-card'), donde = c.dataset.quien;
    if (typeof track === 'function') track('minuto', { donde, accion: 'pasar' });
    if (donde === 'hoy') { pasada = true; renderHoy(); } else document.getElementById('minuto-lec')?.remove();
  }
  return { renderHoy, enLeccion, responder, otra, pasar, recargar: () => { cola = undefined; } };
})();
