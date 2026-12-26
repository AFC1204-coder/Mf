/* ═══════════════════════════════════════════
   MARCAS DE LIBRO — «dejar este libro» y la estantería en papel (lo tengo · lo quiero · para regalar).
   Lógica pura y pruebas: lib/estanteria.js. Se sincroniza entre dispositivos con estado_lectura (app.js).
═══════════════════════════════════════════ */
let papelNotas = {};                       // datos/papel.json: { idLibro: { n: motivo, para, isbn } }
const marcasLibros = () => Estanteria.normalizar(LS.get(MARCAS_K, {}));
const librosDejados = () => Estanteria.dejados(marcasLibros());

function guardarMarcas(m) {
  LS.set(MARCAS_K, m);
  estadoMarcar('marcas'); estadoSubirPronto('marcas');
}

const EstanteriaUI = (() => {
  let idHoja = null;
  const tituloEs = b => (titulosEs && titulosEs[b.id]) || b.titulo;
  const nota = id => papelNotas[id] || null;

  async function cargarNotas() {
    try { const r = await fetch('datos/papel.json'); if (r.ok) papelNotas = await r.json(); } catch (e) { /* sin notas: la estantería funciona igual */ }
  }

  function hoja() {
    let p = document.getElementById('papel-panel');
    if (p) return p;
    p = document.createElement('div');
    p.id = 'papel-panel'; p.className = 'amb-panel'; p.hidden = true;
    p.innerHTML = '<div class="amb-fondo" data-cerrar></div><div class="amb-hoja" role="dialog" aria-label="Este libro en papel"></div>';
    p.addEventListener('click', e => {
      if (e.target.closest('[data-cerrar]')) { cerrar(); return; }
      const b = e.target.closest('[data-papel]');
      if (b) elegir(b.dataset.papel);
    });
    p.addEventListener('change', e => { if (e.target.id === 'papel-para') guardarPara(e.target.value); });
    document.body.appendChild(p);
    return p;
  }
  function pintar() {
    const b = libros.find(x => x.id === idHoja); if (!b) return;
    const x = marcasLibros()[b.id] || {}, n = nota(b.id);
    hoja().querySelector('.amb-hoja').innerHTML = `
      <p class="amb-k">En papel</p>
      <p class="pap-t">${esc(tituloEs(b))}</p>
      ${n ? `<p class="pap-nota"><b>¿Merece la pena en papel?</b> ${esc(n.n)}${n.para ? ` <span>Para: ${esc(n.para)}.</span>` : ''}</p>` : ''}
      <div class="amb-opts">${Object.keys(Estanteria.TIPOS).map(k => `<button type="button" class="amb-opt${x.p === k ? ' on' : ''}" data-papel="${k}" aria-pressed="${x.p === k}"><b>${x.p === k ? '✓ ' : ''}${Estanteria.TIPOS[k]}</b></button>`).join('')}</div>
      ${x.p === 'regalo' ? `<label class="pap-para">¿Para quién? <input type="text" id="papel-para" maxlength="${Estanteria.MAX_NOTA}" value="${escAttr(x.n || '')}" placeholder="Solo lo ves tú" autocomplete="off"></label>` : ''}
      <p class="pap-enl"><a href="${escAttr(Estanteria.enlace(b, n && n.isbn, tituloEs(b)))}" target="_blank" rel="noopener noreferrer">Buscarlo en librerías ↗</a></p>
      <div class="amb-acc"><button type="button" class="amb-apagar" onclick="EstanteriaUI.verLista()">Ver mi estantería</button><button type="button" class="amb-cerrar" data-cerrar>Listo</button></div>`;
  }
  function abrir(id) { idHoja = id; pintar(); hoja().hidden = false; }
  function cerrar() {
    const i = document.getElementById('papel-para'); if (i && idHoja) guardarPara(i.value);
    const p = document.getElementById('papel-panel'); if (p) p.hidden = true;
    idHoja = null;
    if (document.getElementById('view-papel')?.classList.contains('active')) render();
    else if (document.getElementById('view-lecciones')?.classList.contains('active') && libroActual) renderLibroHero();
  }
  function elegir(k) {
    const x = marcasLibros()[idHoja] || {}, quita = x.p === k;
    guardarMarcas(Estanteria.papel(marcasLibros(), idHoja, quita ? null : k));
    if (typeof track === 'function') track('papel', { accion: quita ? 'quitar' : k });
    pintar();
  }
  function guardarPara(v) {
    const x = marcasLibros()[idHoja] || {};
    if (x.p === 'regalo' && (x.n || '') !== v.trim()) guardarMarcas(Estanteria.papel(marcasLibros(), idHoja, 'regalo', v));
  }
  function verLista() { const p = document.getElementById('papel-panel'); if (p) p.hidden = true; idHoja = null; showView('papel'); }

  /* ── Vista ── */
  const TIT = { quiero: 'Los quiero en papel', regalo: 'Para regalar', tengo: 'Los tengo' };
  function render() {
    const root = document.getElementById('papel-cont'); if (!root) return;
    const e = Estanteria.estantes(marcasLibros(), libros);
    const fila = ({ libro: b, nota: para }) => {
      const n = nota(b.id);
      return `<li class="pap-fila"><button type="button" class="pap-lib" onclick="verLibro('${b.id}')"><b>${esc(tituloEs(b))}</b><span>${esc(b.autor)}${para ? ` · para ${esc(para)}` : ''}</span>${n ? `<em>${esc(n.n)}</em>` : ''}</button>
        <div class="pap-acc"><a href="${escAttr(Estanteria.enlace(b, n && n.isbn, tituloEs(b)))}" target="_blank" rel="noopener noreferrer">Librerías ↗</a><button type="button" onclick="EstanteriaUI.abrir('${b.id}')">Cambiar</button></div></li>`;
    };
    const sec = k => e[k].length ? `<p class="sec-label pap-sec">${TIT[k]} · ${e[k].length}</p><ul class="pap-lista">${e[k].map(fila).join('')}</ul>
      ${k === 'tengo' ? '' : `<div class="pap-comp"><button type="button" class="act-btn secondary" onclick="EstanteriaUI.compartir('${k}')">Compartir como imagen</button><button type="button" class="act-btn secondary" onclick="EstanteriaUI.copiar('${k}')">Copiar la lista</button></div>`}` : '';
    const marcados = marcasLibros(), sug = libros.filter(b => papelNotas[b.id] && !(marcados[b.id] || {}).p);
    root.innerHTML = (sec('quiero') + sec('regalo') + sec('tengo') || '<p class="tu-nota">Aún no has apuntado ninguno. En la página de cada libro, toca «En papel».</p>')
      + (sug.length ? `<p class="sec-label pap-sec">Merecen la pena en papel</p><ul class="pap-lista">${sug.map(b => fila({ libro: b })).join('')}</ul>` : '');
  }
  const itemsDe = k => Estanteria.estantes(marcasLibros(), libros)[k] || [];
  async function copiar(k) {
    const t = Estanteria.texto(itemsDe(k), titulosEs);
    try { await navigator.clipboard.writeText(t); toast('Lista copiada'); } catch (e) { toast('No se pudo copiar'); }
  }
  /** Imagen con títulos y autores: ni para quién son ni qué has leído. */
  async function compartir(k) {
    const items = itemsDe(k).slice(0, 24); if (!items.length) return;
    try { await document.fonts.load('600 40px "Playfair Display"'); } catch (e) {}
    const W = 1080, M = 90, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const est = getComputedStyle(document.documentElement), v = (n, d) => est.getPropertyValue(n).trim() || d;
    const fT = `600 40px ${v('--font-display', 'Georgia, serif')}`, fA = `28px ${v('--font-ui', 'sans-serif')}`;
    const partir = (t, max) => { const out = []; let l = ''; t.split(' ').forEach(p => { const c = l ? l + ' ' + p : p; if (l && ctx.measureText(c).width > max) { out.push(l); l = p; } else l = c; }); if (l) out.push(l); return out; };
    ctx.font = fT;
    const bloques = items.map(({ libro: b }) => ({ t: partir(tituloEs(b), W - 2 * M), a: b.autor }));
    cv.width = W; cv.height = 250 + bloques.reduce((s, b) => s + b.t.length * 50 + 72, 0) + 60;
    ctx.fillStyle = v('--bg', '#14110d'); ctx.fillRect(0, 0, W, cv.height);
    ctx.fillStyle = v('--accent', '#c9a84c'); ctx.font = `600 26px ${v('--font-ui', 'sans-serif')}`; ctx.fillText('MENTE FRÍA', M, 110);
    ctx.fillStyle = v('--text', '#f0e8d8'); ctx.font = `600 56px ${v('--font-display', 'Georgia, serif')}`;
    ctx.fillText(k === 'regalo' ? 'Libros para regalar' : 'Libros que quiero', M, 185);
    let y = 275;
    bloques.forEach(b => {
      ctx.font = fT; ctx.fillStyle = v('--text', '#f0e8d8'); b.t.forEach(l => { ctx.fillText(l, M, y); y += 50; });
      ctx.font = fA; ctx.fillStyle = v('--text2', '#b8ab94'); ctx.fillText(b.a, M, y - 4); y += 72;
    });
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) { toast('No se pudo crear la imagen'); return; }
    const file = new File([blob], 'mis-libros.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } }
    catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const botonTexto = id => { const x = marcasLibros()[id] || {}; return x.p ? '✓ ' + Estanteria.TIPOS[x.p] : 'En papel'; };

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && idHoja) cerrar(); });
  return { cargarNotas, abrir, cerrar, verLista, render, compartir, copiar, botonTexto };
})();
