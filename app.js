/* ═══════════════════════════════════════════
   CONFIG
═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   IMAGE ERROR HANDLERS (Evita Syntax Errors de SVG en atributos)
═══════════════════════════════════════════ */
window.handleCoverError = function(imgEl, ejeStr) {
  if (imgEl && imgEl.parentElement) {
    imgEl.parentElement.innerHTML = makePlaceholder(ejeIcon(ejeStr), ejeStr || '');
  }
};
window.handleUltimosError = function(imgEl, ejeStr) {
  if (imgEl) {
    imgEl.outerHTML = '<span>' + ejeIcon(ejeStr) + '</span>';
  }
};

const esc=s=>(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const SB_URL = 'https://aduizdiiacrvpoavjmab.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkdWl6ZGlpYWNydnBvYXZqbWFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1OTg5MDEsImV4cCI6MjA4NzE3NDkwMX0.US2sEhlSBJbcwg93txuL-9AdPKo2LLmdVX5dur7i5GQ';

/** Token del usuario si hay sesión (se renueva solo); si no, la clave pública. Ver cuenta-ui.js. */
async function authBearer(){
  try { return (typeof Cuenta !== 'undefined' && await Cuenta.token()) || SB_KEY; } catch(e) { return SB_KEY; }
}
async function authHdr(extra){ return { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + await authBearer(), ...extra }; }

async function sb(path, opts={}) {
  // Modo invitado (enlace compartido): solo lectura y sin datos del dueño. Ver lib/invitado.js
  const dec = Invitado.decidir(path, opts.method, modoCarta());
  if (dec === 'vacio') return [];
  if (dec === 'descartar') return null;
  // Las cabeceras del llamador (p. ej. Prefer) se SUMAN a las de la clave: `...opts` va primero y `headers` después.
  // Antes `...opts` iba detrás y las sustituía enteras, así que esas peticiones salían sin apikey y Supabase las rechazaba.
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...opts,
    headers:{'apikey':SB_KEY,'Authorization':`Bearer ${await authBearer()}`,'Content-Type':'application/json','Prefer':'return=representation',...opts.headers}
  });
  if (!r.ok) { const e = await r.text(); throw new Error(e); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function sbAll(path, opts={}) {
  if (Invitado.decidir(path, 'GET', modoCarta()) === 'vacio') return [];
  // Primera página con el total (Content-Range) y el resto en paralelo.
  const PAGE=1000;
  const ruta=Corpus.ordenEstable(path);
  const sep=ruta.includes('?')?'&':'?';
  const bearer=await authBearer();
  const pedir=async (offset, contar)=>{
    const r=await fetch(`${SB_URL}/rest/v1/${ruta}${sep}limit=${PAGE}&offset=${offset}`,{
      ...opts,
      headers:{'apikey':SB_KEY,'Authorization':`Bearer ${bearer}`,'Content-Type':'application/json',
        'Prefer':contar?'count=exact':'return=representation',...opts.headers}
    });
    if(!r.ok){const e=await r.text();throw new Error(e);}
    const t=await r.text();
    return { filas: t?JSON.parse(t):[], total: contar?Corpus.totalDeRango(r.headers.get('content-range')):null };
  };
  const primera=await pedir(0,true);
  if(primera.filas.length<PAGE) return primera.filas;
  if(primera.total==null){            // sin total: como antes, página a página
    let all=primera.filas, offset=PAGE;
    while(true){ const p=await pedir(offset,false); all=all.concat(p.filas); if(p.filas.length<PAGE)break; offset+=PAGE; }
    return all;
  }
  const resto=await Promise.all(Corpus.desplazamientos(primera.total,PAGE).map(o=>pedir(o,false)));
  return primera.filas.concat(...resto.map(p=>p.filas));
}

/* ═══════════════════════════════════════════
   LOADER
═══════════════════════════════════════════ */
const MSGS = ['cargando biblioteca...','preparando el corpus...','organizando el conocimiento...','sincronizando datos...','casi listo...'];
let msgI = 0;
const msgTimer = setInterval(() => {
  const el = document.getElementById('loader-msg');
  if (el) el.textContent = MSGS[msgI++ % MSGS.length];
}, 950);

/* ═══════════════════════════════════════════
   STATE
═══════════════════════════════════════════ */
let libros=[], lecs=[], preg=[], prog=[], revisiones=[];
let audiosIdx=null;   // datos/audios.json: qué lecciones tienen el audio grabado (lib/audio.js)
let titulosEs={};      // datos/titulos-es.json: título publicado en español de los libros guardados en inglés (lib/buscador.js)
let videosIdx=null;   // datos/videos.json: qué lección y qué libro tienen vídeo (lib/video.js)
let libroActual=null, lecActual=null;
let ejeActivo=null, subEjeActivo=null, searchQ='', lecFilter='all';
let testPregs=[], testIdx=0, testResp=[], testCorr=0, testErr=0;
let repasoLecs=[], repasoIdx=0;
const PAGE_SIZE=24;
let paginaActual=1;

/* ═══════════════════════════════════════════
   ADMIN MODE
═══════════════════════════════════════════ */
let adminMode = false;
let adminClickCount = 0;
let adminClickTimer = null;
const ADMIN_HASH = '3759a11a266d5d0c0230f063336a42145660df50837a885d2d7e6df034383a28';
async function checkAdminPwd(pwd) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pwd));
  const hex = [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
  return hex === ADMIN_HASH;
}

function initAdminTrigger() {
  const el = document.getElementById('admin-trigger');
  if (!el) return;
  el.addEventListener('click', async function(e) {
    e.stopPropagation();
    adminClickCount++;
    clearTimeout(adminClickTimer);
    adminClickTimer = setTimeout(() => { adminClickCount = 0; }, 600);
    if (adminClickCount >= 3) {
      adminClickCount = 0;
      clearTimeout(adminClickTimer);
      if (adminMode) {
        adminMode = false;
        el.style.background = '';
        reloadLibros();
        toast('Modo admin desactivado');
      } else {
        const pwd = prompt('');
        if (pwd && await checkAdminPwd(pwd)) {
          adminMode = true;
          el.style.background = 'var(--accent2)';
          reloadLibros();
          toast('\u2605 Modo admin activado');
        }
      }
    }
  });
}

async function reloadLibros() {
  try {
    const query = adminMode
      ? 'libros?select=*&order=fecha_creacion.asc'
      : 'libros?select=*&publico=eq.true&order=fecha_creacion.asc';
    libros = await sb(query);
    libros = libros.map(l => ({...l, eje: normalizeEje(l.eje)}));
    renderStats(); renderEjes(); renderLibros(); renderContinua(); renderUltimosLibros();
  } catch(e) { toast('Error recargando: ' + e.message); }
}

/* ═══════════════════════════════════════════
   LOCAL STORAGE (legacy fallback)
═══════════════════════════════════════════ */
const LS = {
  get:(k,def)=>{ try{return JSON.parse(localStorage.getItem(k))??def;}catch{return def;} },
  set:(k,v)=>localStorage.setItem(k,JSON.stringify(v)),
};
const FAV_LIB='scs2_fav_lib', FAV_LEC='scs2_fav_lec', FAV_QUO='scs2_fav_quo';
const NOTAS_K='scs2_notas', ULTIMA_K='scs2_ultima_lec';

/* ═══════════════════════════════════════════
   FAVORITOS — Supabase-backed
═══════════════════════════════════════════ */
let favCache = { libro: [], leccion: [], cita: [] };
let notasCache = {};
/** Dueño de los datos personales: 'default' para el dueño de siempre; para otros miembros, su identificador (lo fija cuenta-ui.js). */
let USUARIO_ID = (typeof Cuenta !== 'undefined' && Cuenta.usuarioGuardado) ? Cuenta.usuarioGuardado() : 'default';

async function loadFavoritosFromDB() {
  try {
    const rows = await sb(`favoritos_usuario?select=tipo,item_id&usuario_id=eq.${USUARIO_ID}`);
    favCache = { libro: [], leccion: [], cita: [] };
    (rows||[]).forEach(r => {
      if (favCache[r.tipo]) favCache[r.tipo].push(r.item_id);
    });
  } catch(e) {
    console.warn('Fallback to localStorage for favs:', e.message);
    favCache.libro = LS.get(FAV_LIB, []);
    favCache.leccion = LS.get(FAV_LEC, []);
    favCache.cita = LS.get(FAV_QUO, []);
  }
}

async function loadNotasFromDB() {
  try {
    const rows = await sb(`notas?select=leccion_id,texto&usuario_id=eq.${USUARIO_ID}`);
    notasCache = {};
    (rows||[]).forEach(r => { notasCache[r.leccion_id] = r.texto; });
  } catch(e) {
    console.warn('Fallback to localStorage for notas:', e.message);
    notasCache = LS.get(NOTAS_K, {});
  }
}

const favLibros  = () => favCache.libro;
const favLecs    = () => favCache.leccion;
const favQuotes  = () => favCache.cita;
const getNotas   = id => notasCache[id] || '';

async function saveNota(id, txt) {
  notasCache[id] = txt;
  // Also persist to localStorage as backup
  const n = LS.get(NOTAS_K, {}); n[id] = txt; LS.set(NOTAS_K, n);
  try {
    await sb('notas', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation,resolution=merge-duplicates' },
      body: JSON.stringify({ usuario_id: USUARIO_ID, leccion_id: id, texto: txt, updated_at: new Date().toISOString() })
    });
  } catch(e) { console.warn('Nota save to DB failed:', e.message); }
}

async function toggleFavDB(tipo, itemId) {
  const arr = favCache[tipo];
  const on = arr.includes(itemId);
  if (on) {
    favCache[tipo] = arr.filter(x => x !== itemId);
    try { await sb(`favoritos_usuario?usuario_id=eq.${USUARIO_ID}&tipo=eq.${tipo}&item_id=eq.${itemId}`, { method: 'DELETE' }); } catch(e) { console.warn(e); }
  } else {
    favCache[tipo].push(itemId);
    try { await sb('favoritos_usuario', { method: 'POST', body: JSON.stringify({ usuario_id: USUARIO_ID, tipo, item_id: itemId }) }); } catch(e) { console.warn(e); }
  }
  // Sync to localStorage backup
  LS.set(FAV_LIB, favCache.libro);
  LS.set(FAV_LEC, favCache.leccion);
  LS.set(FAV_QUO, favCache.cita);
  return !on;
}

function toggleFavLib(id, btn) {
  toggleFavDB('libro', id).then(on => {
    btn.textContent = on ? '★' : '☆';
    btn.classList.toggle('on', on);
    toast(on ? '★ Guardado en favoritos' : 'Eliminado de favoritos');
  });
}
function toggleFavLec(id, btn) {
  toggleFavDB('leccion', id).then(on => {
    btn.textContent = on ? '★' : '☆';
    btn.classList.toggle('on', on);
    toast(on ? '★ Lección guardada' : 'Lección eliminada');
  });
}
function toggleFavQuote(key, btn) {
  toggleFavDB('cita', key).then(on => {
    btn.textContent = on ? '★' : '☆';
    btn.classList.toggle('on', on);
  });
}

async function migrateLocalStorageToDB() {
  // One-time migration: move localStorage favorites/notas to Supabase
  const migrated = LS.get('scs2_migrated_v1', false);
  if (migrated) return;
  try {
    // Migrate favoritos
    const oldLibs = LS.get(FAV_LIB, []);
    const oldLecs = LS.get(FAV_LEC, []);
    const oldQuo = LS.get(FAV_QUO, []);
    const favRows = [];
    oldLibs.forEach(id => favRows.push({ usuario_id: USUARIO_ID, tipo: 'libro', item_id: id }));
    oldLecs.forEach(id => favRows.push({ usuario_id: USUARIO_ID, tipo: 'leccion', item_id: id }));
    oldQuo.forEach(id => favRows.push({ usuario_id: USUARIO_ID, tipo: 'cita', item_id: id }));
    if (favRows.length) {
      await sb('favoritos_usuario', {
        method: 'POST',
        headers: { 'Prefer': 'return=representation,resolution=ignore-duplicates' },
        body: JSON.stringify(favRows)
      });
    }
    // Migrate notas
    const oldNotas = LS.get(NOTAS_K, {});
    const notaRows = Object.entries(oldNotas).filter(([,v]) => v).map(([id, texto]) => ({
      usuario_id: USUARIO_ID, leccion_id: id, texto, updated_at: new Date().toISOString()
    }));
    if (notaRows.length) {
      for (const row of notaRows) {
        try {
          await sb('notas', {
            method: 'POST',
            headers: { 'Prefer': 'return=representation,resolution=merge-duplicates' },
            body: JSON.stringify(row)
          });
        } catch(e) { console.warn('Nota migration failed for', row.leccion_id, e); }
      }
    }
    LS.set('scs2_migrated_v1', true);
    console.log('Migration complete:', favRows.length, 'favs,', notaRows.length, 'notas');
  } catch(e) { console.warn('Migration failed, will retry next load:', e.message); }
}

const setUltima  = (lecId,libId) => { LS.set(ULTIMA_K,{lecId,libId,ts:Date.now()}); estadoSubirPronto('ultima'); };
const getUltima  = () => LS.get(ULTIMA_K,null);

/* ═══════════════════════════════════════════
   LO RECIENTE ENTRE DISPOSITIVOS (lib/estado.js)
   Última lección, últimos libros e hilo se guardan también en Supabase (estado_lectura).
   Cada campo lleva su marca de tiempo; al sincronizar gana el más reciente.
═══════════════════════════════════════════ */
const ESTADO_META_K = 'scs2_estado_ts';
const MARCAS_K = 'scs2_marcas', COLA_K = 'scs2_cola';
let estadoCampos = Estado.CAMPOS;       // sin las columnas nuevas en la base, se queda en los de siempre y lo demás vive en el dispositivo
const ESTADO_BASE = ['ultima', 'ultimos', 'hilo'];
let estadoPend = new Set(), estadoTimer = null, estadoUltimaSync = 0;
const estadoMeta = () => LS.get(ESTADO_META_K, {});
function estadoMarcar(campo){ const m = estadoMeta(); m[campo] = Date.now(); LS.set(ESTADO_META_K, m); }
function estadoLocal(){
  const m = estadoMeta(), ul = LS.get(ULTIMOS_K, []), h = LS.get(HILO_K, null);
  const mk = LS.get(MARCAS_K, {}), co = LS.get(COLA_K, []);
  return {
    marcas: { libros: mk, ts: m.marcas || Estado.marcaInicial(Object.keys(mk).length > 0) },
    cola: { ids: co, ts: m.cola || Estado.marcaInicial(co.length > 0) },
    ultima: getUltima(),
    ultimos: { ids: ul, ts: m.ultimos || Estado.marcaInicial(ul.length > 0) },
    hilo: { datos: h, ts: m.hilo || Estado.marcaInicial(!!h) },
  };
}
function estadoAplicar(campo, v){
  const m = estadoMeta();
  if (campo === 'ultima') LS.set(ULTIMA_K, v);
  else if (campo === 'ultimos') { LS.set(ULTIMOS_K, Estado.normalizarUltimos(v.ids)); m.ultimos = v.ts; }
  else if (campo === 'hilo') { if (v.datos) LS.set(HILO_K, v.datos); else localStorage.removeItem(HILO_K); m.hilo = v.ts; }
  else if (campo === 'marcas') { LS.set(MARCAS_K, Estanteria.normalizar(v.libros)); m.marcas = v.ts; }
  else if (campo === 'cola') { LS.set(COLA_K, Escucha.normalizar(v.ids)); m.cola = v.ts; }
  LS.set(ESTADO_META_K, m);
}
async function estadoSubir(campos){
  campos = campos.filter(c => estadoCampos.includes(c));
  if (modoCarta() || !campos.length) return;
  const loc = estadoLocal();
  const body = { usuario_id: USUARIO_ID, actualizado_at: new Date().toISOString() };
  campos.forEach(c => { body[c] = loc[c]; });      // solo los campos que cambiaron: no pisa los demás
  await sb('estado_lectura?on_conflict=usuario_id', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(body)
  });
}
/** Agrupa los cambios seguidos y los sube de golpe. */
function estadoSubirPronto(campo){
  if (campo) estadoPend.add(campo);
  clearTimeout(estadoTimer);
  estadoTimer = setTimeout(async () => {
    const campos = [...estadoPend]; estadoPend = new Set();
    try { await estadoSubir(campos); } catch(e) { console.warn('Estado: no se pudo subir:', e.message || e); campos.forEach(c => estadoPend.add(c)); }
  }, 1200);
}
/** Baja lo más nuevo del servidor y sube lo más nuevo de este dispositivo. Devuelve true si cambió algo local. */
async function estadoSync(){
  if (modoCarta()) return false;
  try {
    const leer = () => sb(`estado_lectura?select=${estadoCampos.join(',')}&usuario_id=eq.${USUARIO_ID}&limit=1`);
    let filas;
    try { filas = await leer(); }
    catch(e) { if (estadoCampos === ESTADO_BASE || !/42703|does not exist|400/.test(String(e.message || e))) throw e; estadoCampos = ESTADO_BASE; filas = await leer(); }
    const rem = (filas && filas[0]) || {};
    const { bajar, subir } = Estado.comparar(estadoLocal(), rem);
    bajar.forEach(c => estadoAplicar(c, rem[c]));
    if (subir.length) await estadoSubir(subir);
    estadoUltimaSync = Date.now();
    return bajar.length > 0;
  } catch(e) { console.warn('Estado: no se pudo sincronizar:', e.message || e); return false; }
}
function estadoRepintar(){ renderAtril(); renderUltimosLibros(); }
/** Tras iniciar sesión: trae ya todo lo del usuario sin esperar a los 20 s. */
function forzarSincronizacion(){ estadoUltimaSync = 0; return sincronizarAlVolver(); }
/** Al volver a la pestaña o a la app (p. ej. tras leer en el otro dispositivo): trae lo nuevo sin recargar. */
async function sincronizarAlVolver(){
  if (document.hidden || modoCarta() || Date.now() - estadoUltimaSync < 20000) return;
  estadoUltimaSync = Date.now();
  try {
    const antes = Corpus.huella({ libros, lecs, preg, prog, revisiones });
    const [u, cambio] = await Promise.all([descargarUsuario(), estadoSync(), loadFavoritosFromDB(), loadNotasFromDB()]).then(r => [r[0], r[1]]);
    aplicarUsuario(u);
    await Corpus.guardar('usuario', usuarioParaGuardar(u));
    if ((cambio || Corpus.huella({ libros, lecs, preg, prog, revisiones }) !== antes) && !document.body.classList.contains('en-sesion')) pintarTodo();
  } catch(e) { console.warn('Sincronizar al volver:', e.message || e); }
}

/* ═══════════════════════════════════════════
   RACHA
═══════════════════════════════════════════ */
function fechasActividad(){
  return prog.map(p=>p.fecha).concat(revisiones);
}
function calcStreak() {
  return Dia.racha(fechasActividad());
}
function marcarDiaEstudiado(){
  try { localStorage.setItem('scs_last_study_date', Dia.hoy()); } catch(e) {}
}

/* ═══════════════════════════════════════════
   PORTADAS
═══════════════════════════════════════════ */
const coverCache = {};
/* Portadas que no están en la base de datos: se buscan solo cuando la tarjeta va a verse (IntersectionObserver),
   como mucho 3 a la vez, y lo que no existe se recuerda 14 días para no repetir búsquedas en cada visita. */
const PORTADA_NO_K = 'scs2_portada_no', PORTADA_NO_TTL = 14 * 864e5;
function portadaSinResultado(key){
  const no = LS.get(PORTADA_NO_K, {}) || {};
  return !!(no[key] && Date.now() - no[key] < PORTADA_NO_TTL);
}
function anotarPortadaSinResultado(key){
  const no = LS.get(PORTADA_NO_K, {}) || {};
  no[key] = Date.now();
  const claves = Object.keys(no);
  if (claves.length > 800) claves.sort((a, b) => no[a] - no[b]).slice(0, claves.length - 800).forEach(k => delete no[k]);
  try { LS.set(PORTADA_NO_K, no); } catch(e) {}
}
const PortadasDiferidas = (() => {
  const cola = []; let activos = 0, io = null;
  const MAX = 3;
  function siguiente(){
    while (activos < MAX && cola.length) {
      const t = cola.shift(); activos++;
      getCover(t.libro.autor, t.libro.titulo, t.libro.id).then(url => { if (url) t.listo(url); }).catch(() => {}).finally(() => { activos--; siguiente(); });
    }
  }
  /** Pide la portada de `libro` cuando `el` se acerque a la pantalla. */
  function observar(el, libro, listo){
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { cola.push({ libro, listo }); siguiente(); return; }
    if (!io) io = new IntersectionObserver(ents => ents.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const t = e.target.__portada; e.target.__portada = null;
      if (t) { cola.push(t); siguiente(); }
    }), { rootMargin: '300px 0px' });
    el.__portada = { libro, listo };
    io.observe(el);
  }
  return { observar };
})();

async function getCover(autor, titulo, libroId) {
  const key = `${autor}___${titulo}`;
  if (coverCache[key] !== undefined) return coverCache[key];
  if (portadaSinResultado(key)) { coverCache[key] = null; return null; }

  let url = null;

  // 1. Intentar OpenLibrary
  try {
    const q = encodeURIComponent(`${titulo} ${autor}`);
    const r = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=1&fields=cover_i`);
    const d = await r.json();
    const coverId = d?.docs?.[0]?.cover_i;
    if (coverId) url = `https://covers.openlibrary.org/b/id/${coverId}-L.jpg?default=false`;
  } catch {}

  // 2. Fallback: Google Books
  if (!url) {
    try {
      const q = encodeURIComponent(`${titulo} ${autor}`);
      const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=1&fields=items(volumeInfo/imageLinks)`);
      const d = await r.json();
      const thumb = d?.items?.[0]?.volumeInfo?.imageLinks;
      if (thumb) url = (thumb.thumbnail || thumb.smallThumbnail || '').replace('http://', 'https://');
      if (url) url = url.replace('&edge=curl', '').replace('zoom=1', 'zoom=2');
    } catch {}
  }

  coverCache[key] = url;
  if (!url) anotarPortadaSinResultado(key);

  // 3. Persistir en Supabase para no volver a buscar
  if (url && libroId) {
    try {
      await sb('rpc/set_portada', {
        method: 'POST',
        body: JSON.stringify({ p_id: libroId, p_url: url })
      });
    } catch {}
  }

  return url;
}

/* ═══════════════════════════════════════════
   FORMAT TEXT — markdown mejorado
═══════════════════════════════════════════ */
function fmt(raw) {
  if (!raw) return '';
  if (/<table[\s>]/i.test(raw)) {
    const tables = [];
    const masked = raw.replace(/<table[\s\S]*?<\/table>/gi, m => {
      tables.push(m
        .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, ''));
      return `\n\n@@TBL${tables.length - 1}@@\n\n`;
    });
    let html = fmt(masked);
    tables.forEach((t, i) => {
      html = html.replace(new RegExp(`<p>\\s*@@TBL${i}@@\\s*</p>`), t)
                 .replace(`@@TBL${i}@@`, t);
    });
    return html;
  }
  const esc  = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const inline = s => s
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/`(.+?)`/g,'<code>$1</code>');
  const lines = raw.split('\n');
  const out=[]; let inUl=false,inOl=false,para=[],inTable=false,tableRows=[];
  const flushP=()=>{ if(!para.length)return; const j=para.join(' ').trim(); if(j)out.push(`<p>${inline(esc(j))}</p>`); para=[]; };
  const closeL=()=>{ if(inUl){out.push('</ul>');inUl=false;} if(inOl){out.push('</ol>');inOl=false;} };
  const flushTable=()=>{
    if(!tableRows.length)return;
    const header=tableRows[0]; const dataRows=tableRows.filter(r=>r!==null).slice(1);
    let html='<table><thead><tr>';
    header.forEach(c=>{html+=`<th>${inline(esc(c.trim()))}</th>`;});
    html+='</tr></thead><tbody>';
    dataRows.forEach(row=>{html+='<tr>';row.forEach(c=>{html+=`<td>${inline(esc(c.trim()))}</td>`;});html+='</tr>';});
    html+='</tbody></table>'; out.push(html); tableRows=[]; inTable=false;
  };
  for(const raw_line of lines) {
    const line=raw_line.trimEnd(); const t=line.trim();
    if(t.startsWith('|')&&t.endsWith('|')){
      flushP();closeL();
      const cells=t.slice(1,-1).split('|');
      const isSep=cells.every(c=>/^[-:| ]+$/.test(c));
      if(isSep&&inTable){tableRows.push(null);continue;}
      if(!inTable)inTable=true;
      tableRows.push(cells); continue;
    } else if(inTable){tableRows=tableRows.filter(r=>r!==null);flushTable();}
    if(!t){flushP();closeL();continue;}
    if(/^[-*_]{3,}$/.test(t)){flushP();closeL();out.push('<hr>');continue;}
    const h4m=t.match(/^####\s+(.+)/); if(h4m){flushP();closeL();out.push(`<h4>${inline(esc(h4m[1]))}</h4>`);continue;}
    const h3m=t.match(/^###\s+(.+)/);  if(h3m){flushP();closeL();out.push(`<h3>${inline(esc(h3m[1]))}</h3>`);continue;}
    const h2m=t.match(/^##\s+(.+)/);   if(h2m){flushP();closeL();out.push(`<h2>${inline(esc(h2m[1]))}</h2>`);continue;}
    const bqm=t.match(/^>\s*(.*)/);    if(bqm){flushP();closeL();out.push(`<blockquote>${inline(esc(bqm[1]))}</blockquote>`);continue;}
    const olm=t.match(/^(\d+)[.)]\s+(.+)/); if(olm){flushP();if(!inOl){closeL();out.push('<ol>');inOl=true;}out.push(`<li>${inline(esc(olm[2]))}</li>`);continue;}
    const ulm=t.match(/^[-*•]\s+(.+)/); if(ulm){flushP();if(!inUl){closeL();out.push('<ul>');inUl=true;}out.push(`<li>${inline(esc(ulm[1]))}</li>`);continue;}
    closeL(); para.push(t);
  }
  if(inTable){tableRows=tableRows.filter(r=>r!==null);flushTable();}
  flushP();closeL();
  return out.join('\n');
}

/* ═══════════════════════════════════════════
   EJE CONFIG
═══════════════════════════════════════════ */
const EJES_CONFIG={
  'Neurociencia y Biología':{icon:'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v13.5l-4 5.5h12l-4-5.5V3"/><path d="M6 18h12"/></svg>',color:'#1abc9c',sub:{'Neurociencia':null,'Biología y Longevidad':null,'Neurológico-Biológico':null}},
  'Psicología y Conducta':{icon:'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>',color:'#b08fd6',sub:{'Cognitiva':null,'Social':null,'Interpersonal':null,'Influencia':null,'Psicología Cognitiva':null,'Psicología Interpersonal':null,'Psicología Relacional':null,'Psicología Social':null,'Influencia y Relaciones':null}},
  'Pensamiento y Civilización':{icon:'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M3 7h18"/><path d="m3 7 3 9a4 4 0 0 0 8 0V7"/><path d="m21 7-3 9a4 4 0 0 1-8 0V7"/></svg>',color:'#5dade2',sub:{'Epistemología':null,'Filosofía':null,'Historia':null,'Civilizacional':null,'Epistemológico':null,'Historia y Civilización':null}},
  'Economía y Mercados':{icon:'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',color:'#c9a84c',sub:{'Economía':null}},
  'Desarrollo Humano':{icon:'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>',color:'#e67e22',sub:{'Mentalidad':null,'Crecimiento Personal':null,'Individual':null}}
};
function ejeIcon(e){
  if(!e)return'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
  for(const[p,cfg]of Object.entries(EJES_CONFIG)){if(e===p)return cfg.icon;if(cfg.sub && cfg.sub[e] !== undefined)return cfg.sub[e] || cfg.icon;}
  return'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
}
function ejeColor(e){
  if(!e)return'#918a7e';
  for(const[p,cfg]of Object.entries(EJES_CONFIG)){if(e===p||(cfg.sub && cfg.sub[e] !== undefined))return cfg.color;}
  return'#918a7e';
}
function ejeClass(e){return'eje-'+(e||'').replace(/[^a-zA-Z0-9]/g,'_');}
function getEjePrincipal(l){return l.eje_principal||l.eje||'';}
function getSubEje(l){return l.sub_eje||l.eje||'';}
function normalizeEje(e){
  if(!e)return e;
  const map={'economico':'Economía','económico':'Economía','economía':'Economía','economia':'Economía',
    'económico y empresarial':'Economía','psicologia':'Psicología','psicología':'Psicología',
    'filosofia':'Filosofía','filosofía':'Filosofía','neurociencia':'Neurociencia',
    'desarrollo personal':'Desarrollo Personal','individual':'Individual','civilizacional':'Civilizacional',
    'epistemológico':'Epistemológico','epistemologico':'Epistemológico',
    'neurológico-biológico':'Neurológico-Biológico','financiero':'Financiero',
    'historia':'Historia','ciencias':'Ciencias'};
  return map[e.toLowerCase()]||e;
}

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
/* ── Arranque: corpus guardado en el dispositivo + actualización en segundo plano (lib/corpus.js) ── */
const leerJSON=async u=>{ try{ const r=await fetch(u,{cache:'no-cache'}); return r.ok?await r.json():null; }catch(e){ return null; } };

/** Contenido: libros, lecciones (sin índice de búsqueda ni SVG antiguos), preguntas, diagramas y mapas. */
async function descargarCorpus(){
  const [lb, ls, pr, conUrl, conSvg, dg, mp, vd, au] = await Promise.all([
    sb('libros?select=*&publico=eq.true&order=fecha_creacion.asc'),
    sbAll(`lecciones?select=${Corpus.COLUMNAS_LECCION}&activa=eq.true&order=orden.asc`),
    sbAll('preguntas?select=*&activa=eq.true'),
    sbAll('lecciones?select=id,imagen_principal&activa=eq.true&imagen_principal=not.like.data:*'),
    sbAll('lecciones?select=id&activa=eq.true&imagen_principal=like.data:*'),
    leerJSON('datos/diagramas.json'),
    leerJSON('datos/mapas.json'),
    leerJSON('datos/videos.json'),
    leerJSON('datos/audios.json')
  ]);
  Corpus.fusionarImagenes(ls, conUrl, conSvg);
  return { v: Corpus.VERSION, ts: Date.now(), libros: lb, lecs: ls, preg: pr, dg, mp, vd, au };
}
/* ── Primera visita en dos fases (lib/corpus.js): primero lo que pinta Hoy y la biblioteca, luego el resto ── */
let corpusCompleto = null;   // promesa mientras faltan el texto completo y las preguntas; null cuando ya está todo
async function descargarBase(){
  const [lb, ls, dg, mp, vd, au] = await Promise.all([
    sb('libros?select=*&publico=eq.true&order=fecha_creacion.asc'),
    sbAll(`lecciones?select=${Corpus.COLUMNAS_LECCION_BASE}&activa=eq.true&order=orden.asc`),
    leerJSON('datos/diagramas.json'),
    leerJSON('datos/mapas.json'),
    leerJSON('datos/videos.json'),
    leerJSON('datos/audios.json')
  ]);
  return { lb, ls, dg, mp, vd, au };
}
async function descargarResto(){
  const [ps, pr, conUrl, conSvg] = await Promise.all([
    sbAll(`lecciones?select=${Corpus.COLUMNAS_LECCION_RESTO}&activa=eq.true`),
    sbAll('preguntas?select=*&activa=eq.true'),
    sbAll('lecciones?select=id,imagen_principal&activa=eq.true&imagen_principal=not.like.data:*'),
    sbAll('lecciones?select=id&activa=eq.true&imagen_principal=like.data:*')
  ]);
  return { ps, pr, conUrl, conSvg };
}
/** ¿Se puede arrancar con la base? No en los enlaces compartidos ni si la dirección abre ya una lección o un test. */
function cargaPorFases(){
  if (modoCarta()) return false;
  return !/^#(leccion|cuaderno|test|resultados|repaso|sesion)\b/.test(location.hash || '');
}
/** Mientras llega el resto, las entradas que necesitan el texto completo o las preguntas esperan a tenerlo. */
const NECESITAN_CORPUS = ['verLeccion','abrirCuaderno','iniciarTest','iniciarSesionSRS','comenzarRepasoRapido','sesionEmpezar',
  'consultaEnviar','consultaEjemplo','consultaTema','onSpotlightSearch','buscarEnLecciones','abrirLlevaste','dueloAbrir',
  'hiloAbrir','mazoLeer','verRuta','verLibro','renderTu','reanudarAlAbrir','sesPrecargar','despertarLeidasUnaVez'];
function esperarCorpusEn(nombres){
  nombres.forEach(n => {
    const orig = window[n];
    if (typeof orig !== 'function' || orig.__esperaCorpus) return;
    const envuelta = function(...a){
      if (!corpusCompleto) return orig.apply(this, a);
      document.body.classList.add('corpus-cargando');
      return corpusCompleto.then(() => orig.apply(this, a));
    };
    envuelta.__esperaCorpus = true;
    window[n] = envuelta;
  });
}
/** Datos del usuario (pequeños): se piden en cada apertura. */
async function descargarUsuario(){
  const [pg, rv] = await Promise.all([
    sbAll('progreso?select=*&order=fecha.asc'),
    sbAll(`repaso?select=ultima_revision&ultima_revision=not.is.null&usuario_id=eq.${SRS_USER}`).catch(()=>[])
  ]);
  return { prog: pg, revisiones: rv.map(r=>r.ultima_revision) };
}
function aplicarCorpus(c){
  libros = c.libros.map(l=>({...l, eje:normalizeEje(l.eje)}));
  lecs = c.lecs; preg = c.preg || [];
  videosIdx = c.vd || null;
  audiosIdx = c.au || null;
  try{
    if(typeof Visuales!=='undefined'){
      Visuales.fusionarDiagramas(lecs, c.dg, Diagrama);
      Visuales.fusionarMapas(libros, c.mp, Mapa);
    }
  }catch(e){ console.warn('Datos visuales:',e); }
}
function aplicarUsuario(u){
  prog = (u && u.prog) || []; revisiones = (u && u.revisiones) || [];
  if (u && u.fav) favCache = u.fav;          // favoritos y notas guardados: visibles desde el primer instante
  if (u && u.notas) notasCache = u.notas;
}
const usuarioParaGuardar = u => ({ ...u, fav: favCache, notas: notasCache });
function pintarTodo(){
  renderStats(); renderEjes(); renderLibros(); renderAtril(); renderUltimosLibros(); renderRutas(); renderEsquemas();
  if (typeof renderMazo==='function') renderMazo();
  if (typeof renderHilo==='function') renderHilo();
  if (typeof renderDuelo==='function') renderDuelo();
  MinutoUI.renderHoy();
}
function quitarLoader(){
  clearInterval(msgTimer);
  const ld=document.getElementById('loader-screen');
  ld.classList.add('hidden');
  setTimeout(()=>ld.style.display='none',350);
}
function arrancarUI(){
  quitarLoader();
  EstanteriaUI.cargarNotas();
  leerJSON('datos/titulos-es.json').then(t=>{ if(t&&typeof t==='object') titulosEs=t; }).catch(()=>{});
  pintarTodo(); initAdminTrigger();
  // Restaurar estado desde URL hash (para enlaces compartidos y marcadores)
  restoreFromURL();
  if (typeof reanudarAlAbrir==='function') reanudarAlAbrir();
  despertarLeidasUnaVez();
  if (typeof track==='function') track('app_abierta',{sesion_hecha:isNocheCerrada()});
  if (typeof sesPrecargar==='function') sesPrecargar();
  if (typeof perfilSincronizar==='function') perfilSincronizar();
  if (typeof Cuenta!=='undefined') Cuenta.alArrancar();       // pide iniciar sesión si no la hay (cuenta-ui.js)
}

/** Pide lo nuevo sin bloquear: el contenido solo si caducó; el usuario siempre. Repinta si algo cambió. */
async function refrescarEnSegundoPlano(cache){
  try{
    const antes = Corpus.huella({ libros, lecs, preg, prog, revisiones });
    const [c, u] = await Promise.all([
      Corpus.caducado(cache, Date.now()) ? descargarCorpus() : Promise.resolve(null),
      descargarUsuario()
    ]);
    if(c){ await Corpus.guardar('corpus', c); aplicarCorpus(c); }
    else await refrescarIndicesMedios();
    aplicarUsuario(u);
    const [, , cambioEstado] = await Promise.all([loadFavoritosFromDB(), loadNotasFromDB(), estadoSync()]);
    await Corpus.guardar('usuario', usuarioParaGuardar(u));
    if((cambioEstado || Corpus.huella({ libros, lecs, preg, prog, revisiones }) !== antes) && !document.body.classList.contains('en-sesion')) pintarTodo();
  }catch(e){ console.warn('Actualización en segundo plano:', e.message||e); }
}

/** Los índices de audio y vídeo cambian sin que cambie el texto (p. ej. una voz nueva): se piden en cada apertura,
 *  no cada 6 horas con el resto del contenido; si no, se oiría la grabación antigua hasta que caducase la copia local. */
async function refrescarIndicesMedios(){
  const [au, vd] = await Promise.all([leerJSON('datos/audios.json'), leerJSON('datos/videos.json')]);
  const cambia = (nuevo, viejo) => nuevo && JSON.stringify(nuevo) !== JSON.stringify(viejo || null);
  const cAu = cambia(au, audiosIdx), cVd = cambia(vd, videosIdx);
  if(!cAu && !cVd) return;
  if(cAu) audiosIdx = au;
  if(cVd) videosIdx = vd;
  const guardado = await Corpus.leer('corpus');          // copia limpia (sin los diagramas ya fusionados)
  if(Corpus.utilizable(guardado)){
    if(cAu) guardado.au = au;
    if(cVd) guardado.vd = vd;
    await Corpus.guardar('corpus', guardado);
  }
}

/** Primera visita: pinta con la base (≈ 1/6 de los datos) y completa en segundo plano. */
async function arrancarPorFases(){
  const t0 = performance.now();
  const [b, u] = await Promise.all([descargarBase(), descargarUsuario()]);
  aplicarCorpus({ libros: b.lb, lecs: b.ls.map(l => ({ ...l, _parcial: true })), preg: [], dg: b.dg, mp: b.mp, vd: b.vd, au: b.au });
  aplicarUsuario(u);
  let resolver; corpusCompleto = new Promise(r => { resolver = r; });
  esperarCorpusEn(NECESITAN_CORPUS);
  await Promise.all([loadFavoritosFromDB(), loadNotasFromDB(), estadoSync()]);
  arrancarUI();
  try { performance.mark('mf-ui'); console.info(`Mente fría: interfaz en ${Math.round(performance.now() - t0)} ms (carga por fases)`); } catch(e) {}
  migrateLocalStorageToDB();
  let intentos = 0;
  const completar = async () => {
    try {
      const r = await descargarResto();
      const completas = Corpus.completarLecciones(b.ls, r.ps);
      Corpus.fusionarImagenes(completas, r.conUrl, r.conSvg);
      await Corpus.guardar('corpus', { v: Corpus.VERSION, ts: Date.now(), libros: b.lb, lecs: completas, preg: r.pr, dg: b.dg, mp: b.mp, vd: b.vd, au: b.au });
      Corpus.hidratar(lecs, completas);
      preg = r.pr;
      await Corpus.guardar('usuario', usuarioParaGuardar(u));
      corpusCompleto = null;
      document.body.classList.remove('corpus-cargando');
      resolver();
      repintarTrasCompletar();
      try { console.info(`Mente fría: biblioteca completa en ${Math.round(performance.now() - t0)} ms`); } catch(e) {}
    } catch(e) {
      console.warn('Carga del resto de la biblioteca:', e.message || e);
      if (++intentos < 4) setTimeout(completar, 2000 * intentos);
    }
  };
  completar();
}
/** Tras completar: repinta lo que enseña minutos o preguntas sin mover al usuario de donde está. */
function repintarTrasCompletar(){
  if (document.body.classList.contains('en-sesion')) return;
  renderStats(); renderAtril(); renderRutas();
  if (document.getElementById('view-biblioteca')?.classList.contains('active')) renderLibros();
  const t = document.querySelector('#mazo .mz-track');
  if (typeof renderMazo === 'function' && (!t || t.scrollLeft < 20)) renderMazo();
  if (typeof renderHilo === 'function') renderHilo();
  if (typeof renderDuelo === 'function') renderDuelo();
}

async function init() {
  try {
    const cache = await Corpus.leer('corpus');
    if (Corpus.utilizable(cache)) {
      // Arranque instantáneo con lo guardado; lo nuevo llega detrás.
      aplicarCorpus(cache);
      aplicarUsuario(await Corpus.leer('usuario'));
      arrancarUI();
      refrescarEnSegundoPlano(cache);
      migrateLocalStorageToDB();
      return;
    }
    // Primera vez (o versión nueva del formato).
    if (cargaPorFases()) { await arrancarPorFases(); return; }
    const [c, u] = await Promise.all([descargarCorpus(), descargarUsuario()]);
    await Corpus.guardar('corpus', c);     // se guarda antes de fusionar los diagramas (IndexedDB copia al guardar)
    aplicarCorpus(c); aplicarUsuario(u);
    await Promise.all([loadFavoritosFromDB(), loadNotasFromDB(), estadoSync()]);
    await Corpus.guardar('usuario', usuarioParaGuardar(u));
    migrateLocalStorageToDB();
    arrancarUI();
  } catch(e) {
    clearInterval(msgTimer);
    document.getElementById('loader-msg').textContent = 'Error al cargar: '+(e.message||'desconocido');
  }
}

/* ═══════════════════════════════════════════
   STATS
═══════════════════════════════════════════ */
function completadasSet(){
  return new Set(prog.filter(p=>p.tipo==='leccion'&&p.resultado==='correcta').map(p=>p.item_id));
}
function renderStats(){
  const sub=document.getElementById('home-sub');
  if (sub) sub.textContent = libros.length ? `${libros.length} tomos` : '';
  const n=document.getElementById('s-libros');
  if (n) {
    const comp=completadasSet();
    const pct=lecs.length?Math.round(comp.size/lecs.length*100):0;
    animStat('s-libros',libros.length);
    animStat('s-comp',comp.size);
    animStat('s-pct',pct+'%');
    animStat('s-racha',calcStreak());
  }
}
function animStat(id,val){
  const el=document.getElementById(id);
  if (!el) return;
  const str=String(val);
  if(el.textContent!=='—'&&el.textContent!==str){
    el.style.animation='none';el.offsetHeight;
    el.style.animation='numPulse 0.4s ease';
  }
  el.textContent=str;
}

const ULTIMOS_K='scs2_ultimos';
function addUltimo(libroId){
  LS.set(ULTIMOS_K, Estado.empujarUltimo(LS.get(ULTIMOS_K,[]), libroId));
  estadoMarcar('ultimos'); estadoSubirPronto('ultimos');
}
function renderUltimosLibros(){
  const arr=LS.get(ULTIMOS_K,[]);
  const sec=document.getElementById('ultimos-libros-section');
  const cont=document.getElementById('ultimos-libros-cont');
  const validos=arr.map(id=>libros.find(l=>l.id===id)).filter(Boolean);
  if(!validos.length){sec.style.display='none';return;}
  sec.style.display='block';
  const comp=completadasSet();
  cont.innerHTML=validos.map(l=>{
    const lecsL=lecs.filter(x=>x.libro_id===l.id);
    const done=lecsL.filter(x=>comp.has(x.id)).length;
    const pct=lecsL.length?Math.round(done/lecsL.length*100):0;
    const isDone = pct === 100 && lecsL.length > 0;
    
    // We let CSS style the span as a beautiful dark placeholder if no image exists
    const subE = getEjePrincipal(l) || '';
    const coverEl=l.portada_url
      ?`<img src="${l.portada_url}" alt="${esc(l.titulo)}" data-eje="${esc(subE)}" onload="if(this.naturalWidth<=1) handleUltimosError(this, this.dataset.eje)" onerror="handleUltimosError(this, this.dataset.eje)">`
      :`<span>${ejeIcon(subE)}</span>`;
      
    // Netflix-style horizontal poster
    return `<div class="rec-poster" onclick="verLibro('${l.id}')">
      <div class="rec-cover-wrap" id="ultcover-${l.id}">
        ${coverEl}
        <div class="rec-prog-container">
          <div class="rec-prog-fill" style="width:${pct}%; background:${isDone ? 'var(--success)' : 'var(--accent)'}; box-shadow: 0 0 8px ${isDone ? 'var(--success)' : 'var(--accent)'}"></div>
        </div>
      </div>
      <div class="rec-title">${esc(l.titulo)}</div>
    </div>`;
  }).join('');
  // Buscar portadas en OpenLibrary para los que no tienen
  validos.filter(l=>!l.portada_url).forEach(l=>{
    getCover(l.autor,l.titulo,l.id).then(url=>{
      if(!url)return;
      l.portada_url=url;
      const wrap=document.getElementById(`ultcover-${l.id}`);
      if(!wrap)return;
      const subE=getEjePrincipal(l)||'';
      const prog=wrap.querySelector('.rec-prog-container');
      const progHTML=prog?prog.outerHTML:'';
      wrap.innerHTML=`<img src="${url}" alt="${esc(l.titulo)}" data-eje="${esc(subE)}" onload="if(this.naturalWidth<=1) handleUltimosError(this, this.dataset.eje)" onerror="handleUltimosError(this, this.dataset.eje)">${progHTML}`;
    });
  });
}

/* ═══════════════════════════════════════════
   ATRIL — sesión de noche
═══════════════════════════════════════════ */
const NOCHE_K = 'scs2_noche';
const HILO_K = 'scs2_hilo';
let srsLimiteSesion = 20;
let srsSkipDash = false;
let srsLibroFiltro = null;

const Ambiente = (() => {
  const K = 'scs2_ambiente', K_TIPO = 'scs2_ambiente_tipo', K_VOL = 'scs2_ambiente_vol';
  const DSP = AmbienteDSP;
  let ctx = null, master = null, timer = null, on = false, actual = null;
  const buffers = {};
  const IGUALAR = { marron: 1, lluvia: 1.9, sala: 0.65 };   // medido: los tres suenan a un volumen parecido

  const tipo = () => DSP.tipoValido(LS.get(K_TIPO, DSP.POR_DEFECTO));
  const volumen = () => DSP.volumenValido(LS.get(K_VOL, DSP.VOLUMEN_POR_DEFECTO));
  const nivel = () => DSP.curvaVolumen(volumen());           // ganancia del volumen elegido

  function persist(v){
    try {
      if (typeof modoCarta === 'function' && modoCarta()) LS.set('scs2_carta_amb', v);
      else LS.set(K, v);
    } catch(e) { LS.set(K, v); }
  }
  function wanted(){
    try {
      if (typeof modoCarta === 'function' && modoCarta()) return LS.get('scs2_carta_amb', true) !== false;
    } catch(e) {}
    return LS.get(K, false) === true;
  }

  function ensure(){
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.03; comp.release.value = 0.3;
    master.connect(comp); comp.connect(ctx.destination);
  }

  function filtro(tipoF, f, q){
    const n = ctx.createBiquadFilter(); n.type = tipoF; n.frequency.value = f; if (q) n.Q.value = q; return n;
  }
  function bucle(clave, dur, hacer){
    if (!buffers[clave]) {
      const n = Math.floor(ctx.sampleRate * dur);
      const [L, R] = hacer(n);
      DSP.empalmar([L, R], Math.floor(ctx.sampleRate * 0.2));
      const buf = ctx.createBuffer(2, n, ctx.sampleRate);
      buf.copyToChannel(L, 0); buf.copyToChannel(R, 1);
      buffers[clave] = buf;
    }
    const src = ctx.createBufferSource(); src.buffer = buffers[clave]; src.loop = true; src.start();
    return src;
  }

  /** Construye un sonido y devuelve { bus, parar() }. Todo por encima de ~70 Hz: se oye por el altavoz del móvil. */
  function construir(id){
    const bus = ctx.createGain(); bus.gain.value = 0; bus.connect(master);
    const fuentes = [];
    if (id === 'lluvia') {
      const s = bucle('lluvia', 14, n => DSP.ruidoLluvia(n, ctx.sampleRate, Math.random));
      const hp = filtro('highpass', 260), lp = filtro('lowpass', 9000), g = ctx.createGain(); g.gain.value = 0.55;
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(bus); fuentes.push(s);
    } else if (id === 'sala') {
      const room = bucle('sala-aire', 10, n => DSP.ruidoMarron(n, Math.random, 0.09));
      const hp = filtro('highpass', 120), lp = filtro('lowpass', 900), g = ctx.createGain(); g.gain.value = 0.10;
      room.connect(hp); hp.connect(lp); lp.connect(g); g.connect(bus); fuentes.push(room);
      DSP.SALA.forEach((nota, i) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = nota.f;
        const og = ctx.createGain(); og.gain.value = nota.g;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.03 + i * 0.011;   // vaivén lentísimo, sin melodía
        const lg = ctx.createGain(); lg.gain.value = nota.g * 0.35;
        lfo.connect(lg); lg.connect(og.gain);
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.021 + i * 0.007;
        const l2 = ctx.createGain(); l2.gain.value = 2.5; lfo2.connect(l2); l2.connect(o.detune);
        o.connect(og); og.connect(bus); o.start(); lfo.start(); lfo2.start();
        fuentes.push(o, lfo, lfo2);
      });
    } else {                                                    // marrón
      const s = bucle('marron', 12, n => DSP.ruidoMarron(n, Math.random, 0.06));
      const hp = filtro('highpass', 70), lp = filtro('lowpass', 1500), g = ctx.createGain(); g.gain.value = 0.5;
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(bus); fuentes.push(s);
    }
    return { id, bus, parar(){ fuentes.forEach(f => { try { f.stop(); } catch(e) {} }); try { bus.disconnect(); } catch(e) {} } };
  }

  /** Pone el sonido elegido, con fundido cruzado si ya sonaba otro. */
  function sonar(id){
    const t = ctx.currentTime;
    if (actual && actual.id === id) return;
    const viejo = actual;
    actual = construir(id);
    actual.bus.gain.setValueAtTime(0.0001, t);
    actual.bus.gain.linearRampToValueAtTime(IGUALAR[id] || 1, t + (viejo ? 1.6 : 0.1));
    if (viejo) {
      viejo.bus.gain.cancelScheduledValues(t);
      viejo.bus.gain.setValueAtTime(viejo.bus.gain.value, t);
      viejo.bus.gain.linearRampToValueAtTime(0.0001, t + 1.6);
      setTimeout(() => viejo.parar(), 1900);
    }
  }

  function etiqueta(){
    const s = DSP.SONIDOS.find(x => x.id === tipo());
    return on ? 'Ambiente · ' + (s ? s.corto : 'on') : 'Ambiente';
  }
  function syncBtn(){
    document.querySelectorAll('.atril-sound').forEach(b => {
      b.classList.toggle('on', on);
      b.textContent = etiqueta();
    });
    document.querySelectorAll('.ip-sound').forEach(b => { b.classList.toggle('on', on); b.title = etiqueta(); });
    syncPanel();
  }

  function start(){
    ensure();
    if (!ctx) return;
    ctx.resume();
    on = true;
    sonar(tipo());
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(nivel(), t + 2.8);
    persist(true);
    syncBtn();
  }

  function stop(){
    on = false;
    if (ctx && master) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 1.4);
      const viejo = actual; actual = null;
      if (viejo) setTimeout(() => viejo.parar(), 1600);
    }
    persist(false);
    syncBtn();
  }

  /** Botón «Ambiente»: sin sonido, enciende; sonando, abre el panel para cambiarlo o apagarlo. */
  function toggle(){ on ? abrirPanel() : start(); }

  function elegir(id){
    LS.set(K_TIPO, DSP.tipoValido(id));
    if (!on) { start(); return; }
    sonar(tipo());
    syncBtn();
  }
  function fijarVolumen(v){
    LS.set(K_VOL, DSP.volumenValido(v));
    if (ctx && master && on) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(nivel(), t + 0.12);
    }
  }

  /* ── Panel: sonido y volumen ── */
  function panel(){
    let p = document.getElementById('amb-panel');
    if (p) return p;
    p = document.createElement('div');
    p.id = 'amb-panel'; p.className = 'amb-panel'; p.hidden = true;
    p.innerHTML = `<div class="amb-fondo" onclick="Ambiente.cerrarPanel()"></div>
      <div class="amb-hoja" role="dialog" aria-label="Ambiente sonoro">
        <p class="amb-k">Ambiente sonoro</p>
        <div class="amb-opts">${DSP.SONIDOS.map(s => `<button type="button" class="amb-opt" data-id="${s.id}" onclick="Ambiente.elegir('${s.id}')"><b>${s.etiqueta}</b><span>${s.sub}</span></button>`).join('')}</div>
        <label class="amb-vol">Volumen<input type="range" id="amb-vol" min="0" max="100" step="1" oninput="Ambiente.fijarVolumen(this.value/100)"></label>
        <div class="amb-acc"><button type="button" class="amb-apagar" onclick="Ambiente.stop();Ambiente.cerrarPanel()">Apagar</button>
        <button type="button" class="amb-cerrar" onclick="Ambiente.cerrarPanel()">Listo</button></div>
      </div>`;
    document.body.appendChild(p);
    return p;
  }
  function syncPanel(){
    const p = document.getElementById('amb-panel');
    if (!p) return;
    p.querySelectorAll('.amb-opt').forEach(b => b.classList.toggle('on', on && b.dataset.id === tipo()));
    const r = document.getElementById('amb-vol'); if (r) r.value = Math.round(volumen() * 100);
  }
  function abrirPanel(){ const p = panel(); syncPanel(); p.hidden = false; }
  function cerrarPanel(){ const p = document.getElementById('amb-panel'); if (p) p.hidden = true; }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (on) ctx.resume();
  });

  function duck(ms){
    if (!ctx || !master || !on) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(nivel() * 0.25, t + 0.12);
    master.gain.linearRampToValueAtTime(nivel(), t + (ms || 400) / 1000);
  }
  function bed(level){
    if (!ctx || !master || !on) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(level >= 0.99 ? nivel() : level * nivel(), t + 0.45);
  }

  return { toggle, start, stop, wanted, syncBtn, duck, bed, elegir, fijarVolumen, abrirPanel, cerrarPanel, get on(){ return on; } };
})();

const Lectura = (() => {
  const K = 'scs2_ereader';
  const TK = 'scs2_tipo';
  const STEPS = [0.92, 1, 1.14, 1.32, 1.52];
  // Tema único (oscuro y dorado, como Hoy): el papel del modo Kindle es una opción que se elige, no lo de serie.
  function on(){ return LS.get(K, false) === true; }
  function tipoIdx(){
    const n = Number(LS.get(TK, 2));
    return Number.isFinite(n) ? Math.max(0, Math.min(STEPS.length-1, n)) : 2;
  }
  function applyTipo(){
    document.documentElement.style.setProperty('--tipo', String(STEPS[tipoIdx()]));
  }
  function tipo(dir){
    const i = Math.max(0, Math.min(STEPS.length-1, tipoIdx()+dir));
    LS.set(TK, i);
    applyTipo();
  }
  function syncBtn(){
    document.querySelectorAll('.lec-kindle').forEach(b => {
      b.classList.toggle('on', on());
      b.textContent = on() ? 'Kindle · on' : 'Kindle';
    });
  }
  function apply(view){
    const reading = view
      ? (view === 'leccion' || view === 'cuaderno')
      : !!(document.getElementById('view-leccion')?.classList.contains('active')
        || document.getElementById('view-cuaderno')?.classList.contains('active'));
    document.body.classList.toggle('kindle', on() && reading);
    const paper = on() && reading;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper ? '#efe6d0' : '#080808');
    document.documentElement.style.colorScheme = paper ? 'light' : 'dark';
    applyTipo();
    syncBtn();
  }
  function toggle(){
    LS.set(K, !on());
    const view = document.getElementById('view-cuaderno')?.classList.contains('active') ? 'cuaderno'
      : document.getElementById('view-leccion')?.classList.contains('active') ? 'leccion' : null;
    apply(view);
  }
  applyTipo();
  return { on, apply, toggle, syncBtn, tipo };
})();

function modoCarta(){
  try {
    if (new URLSearchParams(location.search).get('carta') === '1') {
      sessionStorage.setItem('scs2_carta', '1');
      return true;
    }
    return sessionStorage.getItem('scs2_carta') === '1';
  } catch(e) { return false; }
}
function cartaLibroId(){
  try { return sessionStorage.getItem('scs2_carta_libro'); } catch(e) { return null; }
}
function fijarCartaLibro(id){
  if (!id) return;
  try { sessionStorage.setItem('scs2_carta_libro', id); } catch(e) {}
}
function aplicarCarta(){
  const on = modoCarta();
  document.body.classList.toggle('carta', on);
  if (on) {
    document.body.classList.add('kindle');
    const go = () => { if (Ambiente.wanted()) Ambiente.start(); };
    go();
    if (!window.__cartaAmb) {
      window.__cartaAmb = true;
      document.addEventListener('pointerdown', go, { once: true });
    }
  }
}

function hoyISO(){ return Dia.hoy(); }
function lecsDeLibro(libId){
  return lecs.filter(l=>l.libro_id===libId).sort((a,b)=>(a.orden||0)-(b.orden||0));
}
function isNocheCerrada(){
  const n = LS.get(NOCHE_K, null);
  return !!(n && n.date === hoyISO() && n.closed);
}
function setNocheCerrada(lecId){
  LS.set(NOCHE_K, { date: hoyISO(), lecId: lecId || null, closed: true });
  if (typeof actualizarInsigniaApp === 'function') actualizarInsigniaApp();
  if (typeof pushSincronizar === 'function') setTimeout(pushSincronizar, 1500);
}
function pickNocheLeccion(){
  const comp = completadasSet();
  const dejados = new Set(librosDejados());
  let ultima = getUltima();
  if (ultima && dejados.has((lecs.find(l=>l.id===ultima.lecId)||{}).libro_id)) ultima = null;
  // Con ruta activa: si lo último que abriste no es de la ruta, la sesión sigue la ruta
  if (typeof rutaActivaItems === 'function' && rutaActivaItems()) {
    const ul = ultima && lecs.find(l=>l.id===ultima.lecId);
    if (!ul || !lecEnRuta(ul)) { const rl = rutaSiguienteLeccion(); if (rl) return rl; }
  }
  if (ultima) {
    const lec = lecs.find(l=>l.id===ultima.lecId);
    if (lec && !comp.has(lec.id)) return lec;
    if (lec) {
      const next = lecsDeLibro(lec.libro_id).find(l => !comp.has(l.id));
      if (next) return next;
    }
  }
  const ordered = [...lecs].sort((a,b)=>(a.orden||0)-(b.orden||0));
  return ordered.find(l=>!comp.has(l.id) && !dejados.has(l.libro_id)) || null;
}
function excerptNoche(cuerpo){
  const t = (cuerpo||'').replace(/<[^>]+>/g,' ').replace(/[#>*_`]/g,'').replace(/\s+/g,' ').trim();
  if (!t) return { text: 'Esta noche cabe una lección. El resto espera.', more: false };
  const parts = t.match(/[^.!?…]+[.!?…]+(?:\s+|$)|[^.!?…]+$/g);
  const sents = (parts && parts.length) ? parts.map(s => s.trim()).filter(Boolean) : [t];
  if (sents.length <= 2 && t.length < 520) return { text: t, more: false };
  return { text: sents.slice(0, 2).join(' '), more: true };
}
function abrirFolioAtril(id){
  pasarPagina(() => {
    const lec = lecs.find(l=>l.id===id);
    if (!lec) return;
    libroActual = libros.find(l=>l.id===lec.libro_id) || null;
    verLeccion(id);
  });
}
function expandirAtril(id){
  const lec = lecs.find(l=>l.id===id);
  const el = document.querySelector('#atril .atril-excerpt');
  if (!lec || !el) { abrirFolioAtril(id); return; }
  el.classList.remove('has-more');
  el.removeAttribute('onclick');
  el.removeAttribute('role');
  el.innerHTML = `<div class="fmt">${fmt(lec.cuerpo)}</div>`;
  document.querySelectorAll('#atril .atril-seguir, #atril .atril-expand').forEach(n => n.remove());
  const after = document.querySelector('#atril .atril-after');
  if (after) after.insertAdjacentHTML('beforebegin',
    `<button type="button" class="atril-seguir" onclick="abrirFolioAtril('${id}')">Abrir el folio</button>`);
}
function pasarPagina(fn){
  if (Ambiente.wanted()) Ambiente.start();
  if (Ambiente.duck) Ambiente.duck(520);
  document.body.classList.add('page-out');
  setTimeout(() => {
    fn();
    document.body.classList.remove('page-out');
    const v = document.querySelector('.view.active');
    if (v) {
      v.classList.add('page-in');
      setTimeout(() => v.classList.remove('page-in'), 620);
    }
  }, 320);
}
function nochesEsteMes(){
  const fechas = fechasActividad();
  if (isNocheCerrada()) fechas.push(new Date().toISOString());
  return Dia.diasDelMes(fechas);
}
function lampsHtml(n){
  const lit = Math.min(7, Math.max(0, n));
  let h = '';
  for (let i=0;i<7;i++) h += `<i class="${i<lit?'on':''}"></i>`;
  return h;
}
function ultimaFrase(raw){
  const t = (raw||'').replace(/[#>*_`]/g,'').replace(/\s+/g,' ').trim();
  if (!t) return '';
  const parts = t.split(/(?<=[.!?…])\s+/).filter(s => s.replace(/["«»""]/g,'').trim().length > 24);
  const s = (parts.pop() || t).trim();
  return s.length > 280 ? s.slice(0, 277).replace(/\s+\S*$/, '') + '…' : s;
}
function guardarHilo(fromLec, nextLec){
  if (!fromLec) return;
  const libro = libros.find(l => l.id === fromLec.libro_id);
  const frase = ultimaFrase(fromLec.autocorreccion || fromLec.cuerpo);
  if (!frase) return;
  LS.set(HILO_K, {
    frase,
    fromId: fromLec.id,
    nextId: (nextLec && nextLec.id) || fromLec.id,
    titulo: fromLec.titulo,
    libro: libro ? libro.titulo : '',
    autor: libro ? libro.autor : '',
  });
  estadoMarcar('hilo'); estadoSubirPronto('hilo');
}
function getHilo(){ return LS.get(HILO_K, null); }
function clearHilo(){
  try {
    if (localStorage.getItem(HILO_K) === null) return;
    localStorage.removeItem(HILO_K);
    estadoMarcar('hilo'); estadoSubirPronto('hilo');     // el borrado también viaja: si no, el otro dispositivo lo resucitaría
  } catch(e) {}
}

/** Saludo y constancia, discretos: lo único que acompaña a la primera ficha del mazo. */
function saludoDeLaHora(){
  const h=new Date().getHours();
  return h<6?'Buenas noches':h<13?'Buenos días':h<20?'Buenas tardes':'Buenas noches';
}
function pintarPulso(sem, nNoches){
  const el=document.getElementById('inicio-pulso');
  if(!el) return;
  const n=sem?sem.n:nNoches;
  const txt=sem?sem.texto:(nNoches+' noche'+(nNoches===1?'':'s'));
  el.innerHTML=`<span>${saludoDeLaHora()}</span><span class="ip-der"><span class="ip-lamps" title="${esc(txt)}" aria-label="${esc(txt)}">${lampsHtml(n)}</span><button type="button" class="ip-sound${Ambiente.on?' on':''}" onclick="Ambiente.toggle()" aria-label="Sonido ambiente" title="${esc(Ambiente.on?'Ambiente · activado':'Ambiente sonoro')}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg></button></span>`;
}
/** El resto de Inicio (atril, sesión, cuaderno, ambiente, rutas) se despliega con un toque; en el móvil empieza plegado. */
function alternarInicioMas(forzar){
  const c=document.getElementById('inicio-mas'), b=document.getElementById('inicio-mas-btn');
  if(!c||!b) return;
  const abrir=typeof forzar==='boolean'?forzar:!c.classList.contains('abierto');
  c.classList.toggle('abierto',abrir);
  b.setAttribute('aria-expanded',abrir?'true':'false');
}
function renderAtril(){
  const sem = (typeof estadoSemana === 'function') ? estadoSemana() : null;
  const nNoches = sem ? sem.n : nochesEsteMes();
  pintarPulso(sem, nNoches);
  if (typeof renderInicio === 'function') renderInicio();
  const root = document.getElementById('atril');
  if (!root) return;     // Inicio ya no tiene atril: ahora son «Hoy», temas y esquemas (inicio-ui.js)
  const top = `<div class="atril-top"><div>Mente fría · <strong>Noche</strong></div>
    <div class="atril-nights">${lampsHtml(nNoches)}<span>${sem ? esc(sem.texto) : nNoches+' noche'+(nNoches===1?'':'s')}</span>
      <button type="button" class="atril-sound${Ambiente.on?' on':''}" onclick="event.preventDefault();Ambiente.toggle()">${Ambiente.on?'Ambiente · on':'Ambiente'}</button>
    </div></div>`;

  if (isNocheCerrada()) {
    const n = LS.get(NOCHE_K, {});
    const done = lecs.find(l=>l.id===n.lecId);
    const hilo = getHilo();
    const tomorrow = hilo?.frase
      ? esc(hilo.frase)
      : (pickNocheLeccion() ? esc(pickNocheLeccion().titulo) : 'El corpus está al día.');
    root.innerHTML = `${top}
      <p class="atril-kicker">La lámpara sigue encendida</p>
      <h2 class="atril-title closed">Hasta mañana.</h2>
      <p class="atril-meta">${(typeof sesionResumenHoy==='function' && sesionResumenHoy()?.texto) ? esc(sesionResumenHoy().texto) : (done ? 'Marcado · '+esc(done.titulo) : 'Sesión de esta noche completa.')}</p>
      <p class="atril-excerpt">El marcador queda en una frase. Mañana abre aquí.</p>
      <p class="atril-tomorrow"><em>${tomorrow}</em></p>
      <div class="atril-stamp">Ex libris · ${hoyISO().slice(8)} ${['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][+hoyISO().slice(5,7)-1]}</div>`;
    return;
  }

  const hilo = getHilo();
  const hoyCard = (typeof sesionCardHtml === 'function') ? sesionCardHtml() : '';
  const intro = '';   // el perfil ya no se pide en Inicio: la ruta y el tiempo se eligen en «Tú» si se quiere
  const hiloOk = hilo && hilo.frase && (typeof hiloValido !== 'function' || hiloValido(hilo));
  if (hiloOk) {
    root.innerHTML = `${top}${intro}
      <p class="atril-kicker">Anoche te quedaste aquí</p>
      <h2 class="atril-title hilo">${esc(hilo.frase)}</h2>
      <p class="atril-meta">${esc(hilo.libro)}${hilo.autor?' — '+esc(hilo.autor):''}${hilo.titulo?' · '+esc(hilo.titulo):''}</p>
      ${hoyCard}
      <div class="atril-actions">
        ${hoyCard ? '' : '<button class="atril-open" onclick="continuarHilo()">Continúa</button>'}
        ${hoyCard ? '<button class="atril-ghost" onclick="continuarHilo()">Abrir el cuaderno</button>' : ''}
        <button class="atril-ghost" onclick="otroVolumenAtril()">Otro volumen</button>
      </div>`;
    return;
  }

  const lec = pickNocheLeccion();
  if (!lec) {
    root.innerHTML = `${top}${intro}
      <p class="atril-kicker">Nada pendiente</p>
      <h2 class="atril-title closed">El atril está vacío.</h2>
      <p class="atril-meta">Todas las lecciones están marcadas.</p>
      ${hoyCard}`;
    return;
  }
  const libro = libros.find(l=>l.id===lec.libro_id);
  const ex = excerptNoche(lec.cuerpo);
  const drop = esc(ex.text.charAt(0));
  const rest = esc(ex.text.slice(1));
  const ord = lec.orden ? `Lección ${lec.orden}` : 'Lección';
  const nLib = lecsDeLibro(lec.libro_id).length;
  root.innerHTML = `${top}${intro}
    <p class="atril-kicker">El atril está puesto${lec._parcial ? '' : ` · ${Didactica.minutosLectura(lec)} min`}</p>
    <h2 class="atril-title">${esc(lec.titulo)}</h2>
    <p class="atril-meta">${ord}${nLib?` de ${nLib}`:''} · <em>${esc(libro?libro.titulo:'')}</em>${libro?' — '+esc(libro.autor):''}</p>
    <p class="atril-excerpt${ex.more?' has-more':''}"><span class="drop">${drop}</span>${rest}</p>
    ${ex.more?`<div class="atril-mas">
      <button type="button" class="atril-expand" onclick="expandirAtril('${lec.id}')">Mostrar el resto</button>
      <button type="button" class="atril-seguir" onclick="abrirFolioAtril('${lec.id}')">Seguir en el folio</button>
    </div>`:''}
    ${hoyCard}
    <div class="atril-actions">
      <button class="${hoyCard ? 'atril-ghost' : 'atril-open'}" onclick="abrirAtril()">${hoyCard ? 'Abrir el cuaderno' : 'Abrir el libro'}</button>
      <button class="atril-ghost" onclick="otroVolumenAtril()">Otro volumen</button>
    </div>`;
}
function renderContinua(){ renderAtril(); }

function abrirAtril(){
  if (Ambiente.wanted()) Ambiente.start();
  const hilo = getHilo();
  if (hilo && hilo.nextId && lecs.find(l=>l.id===hilo.nextId)) {
    abrirCuaderno(hilo.nextId);
    return;
  }
  const lec = pickNocheLeccion();
  if (!lec) return;
  libroActual = libros.find(l=>l.id===lec.libro_id) || null;
  abrirCuaderno(lec.id);
}
function continuarHilo(){
  const hilo = getHilo();
  const id = hilo?.nextId;
  if (!id || !lecs.find(l=>l.id===id)) { clearHilo(); abrirAtril(); return; }
  if (Ambiente.wanted()) Ambiente.start();
  abrirCuaderno(id);
}
function otroVolumenAtril(){
  clearHilo();
  const cur = pickNocheLeccion();
  const comp = completadasSet();
  const pool = lecs.filter(l => !comp.has(l.id) && (!cur || l.libro_id !== cur.libro_id));
  const src = pool.length ? pool : lecs.filter(l => !comp.has(l.id));
  if (!src.length) { toast('Sin otro volumen pendiente'); return; }
  const l = src[Math.floor(Math.random()*src.length)];
  setUltima(l.id, l.libro_id);
  renderAtril();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function cincoTarjetasNoche(){
  const hilo = getHilo();
  const lec = (hilo && lecs.find(l=>l.id===hilo.fromId)) || pickNocheLeccion();
  srsLibroFiltro = lec ? lec.libro_id : null;
  srsLimiteSesion = 5;
  srsSkipDash = true;
  showView('repaso-srs');
  iniciarSesionSRS();
}

/* ═══════════════════════════════════════════
   CUADERNO NOCHE — snap de 3 actos, un libro
═══════════════════════════════════════════ */
function cuadPlain(s, max){
  const t = (s||'').replace(/<[^>]+>/g,' ').replace(/[#>*_`]/g,'').replace(/\s+/g,' ').trim();
  if (!t) return '';
  if (!max || t.length <= max) return t;
  const slice = t.slice(0, max);
  const parts = slice.match(/[^.!?…]+[.!?…]+(?:\s+|$)/g);
  if (parts && parts.join('').trim().length > 80) return parts.join(' ').trim();
  return slice.replace(/\s+\S*$/, '');
}
function siguienteLeccionMismoLibro(id){
  const lec = lecs.find(l=>l.id===id);
  if (!lec) return null;
  const comp = completadasSet();
  const list = lecsDeLibro(lec.libro_id);
  const idx = list.findIndex(l=>l.id===id);
  return list.slice(idx+1).find(l=>!comp.has(l.id)) || list.find(l=>!comp.has(l.id) && l.id!==id) || null;
}
function primeraLecDeLibro(libroId){
  const comp = completadasSet();
  const list = lecsDeLibro(libroId);
  return list.find(l=>!comp.has(l.id)) || list[0] || null;
}
function vecinoLibro(dir){
  if (!libroActual || !libros.length) return null;
  const i = libros.findIndex(l=>l.id===libroActual.id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= libros.length) return null;
  return libros[j];
}
let cuadernoSwipeLock = false;
function irTomo(dir){
  if (modoCarta()) return;
  if (cuadernoSwipeLock) return;
  const b = vecinoLibro(dir);
  if (!b) { toast(dir>0 ? 'Último tomo de la estantería' : 'Primer tomo'); return; }
  const lec = primeraLecDeLibro(b.id);
  if (!lec) { toast('Ese tomo no tiene lecciones'); return; }
  cuadernoSwipeLock = true;
  const root = document.getElementById('cuaderno-root');
  if (root) root.classList.add(dir>0?'tomo-out-left':'tomo-out-right');
  setTimeout(()=>{
    abrirCuaderno(lec.id, false, true);
    const n = document.getElementById('cuaderno-root');
    if (n) n.classList.add(dir>0?'tomo-in-right':'tomo-in-left');
    cuadernoSwipeLock = false;
  }, 280);
}
function bindCuadernoGestos(root){
  let x0=0, y0=0;
  root.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    x0 = t.clientX; y0 = t.clientY;
  }, {passive:true});
  root.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    irTomo(dx < 0 ? 1 : -1);
  }, {passive:true});
  let acc = 0;
  root.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 10) { acc = 0; return; }
    e.preventDefault();
    acc += e.deltaX;
    if (Math.abs(acc) > 90) { irTomo(acc > 0 ? 1 : -1); acc = 0; }
  }, {passive:false});
}
function onCuadernoKeys(e){
  if (!document.body.classList.contains('noche')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); irTomo(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); irTomo(-1); }
}
document.addEventListener('keydown', onCuadernoKeys);
function abrirCuaderno(id, skipPush=false, replace=false){
  lecActual = lecs.find(l=>l.id===id);
  if (!lecActual) return;
  libroActual = libros.find(l=>l.id===lecActual.libro_id) || libroActual;
  setUltima(id, lecActual.libro_id);
  if (Ambiente.wanted()) Ambiente.start();
  renderCuaderno();
  showView('cuaderno', skipPush, replace);
  const root = document.getElementById('cuaderno-root');
  if (root) root.scrollTop = 0;
}
function salirCuaderno(){
  if (lecActual) guardarHilo(lecActual, lecActual);
  showView('home');
}
function folioDesdeCuaderno(){
  if (lecActual) verLeccion(lecActual.id);
}
function otraDelTomo(){
  const n = siguienteLeccionMismoLibro(lecActual?.id);
  if (!n) { toast('No hay otra pendiente en este tomo'); return; }
  abrirCuaderno(n.id);
}
async function cerrarNocheCuaderno(){
  if (lecActual) {
    const nxt = siguienteLeccionMismoLibro(lecActual.id);
    guardarHilo(lecActual, nxt);
    await marcarCompletada(lecActual.id);
  }
  showView('home');
}
function renderCuaderno(){
  const root = document.getElementById('cuaderno-root');
  if (!root || !lecActual) return;
  const libro = libros.find(l=>l.id===lecActual.libro_id);
  const meta = `${libro?esc(libro.titulo):''}${libro?' — '+esc(libro.autor):''}${lecActual.orden?' · Lección '+lecActual.orden:''}`;
  const tesis = cuadPlain(lecActual.cuerpo, 1100);
  const manana = lecActual.aplicacion_practica || lecActual.conexion_cruzada || '';
  const giro = lecActual.autocorreccion || '';
  const nxt = siguienteLeccionMismoLibro(lecActual.id);
  let n = 1;
  const acts = [];

  acts.push(`<section class="cuad-act tesis" data-i="${n++}">
    <p class="cuad-kicker">Acto I · el marco</p>
    <h2 class="cuad-title">${esc(lecActual.titulo)}</h2>
    <p class="cuad-meta">${meta}</p>
    ${tesis ? `<div class="cuad-body"><span class="drop">${esc(tesis.charAt(0))}</span>${esc(tesis.slice(1))}</div>` : ''}
    <p class="cuad-hint">↑ actos de esta lección · ← → otro tomo</p>
  </section>`);

  if (manana && manana.trim()) {
    acts.push(`<section class="cuad-act manana" data-i="${n++}">
      <p class="cuad-kicker">Acto II · mañana</p>
      <h2 class="cuad-title">Qué haces con esto</h2>
      <p class="cuad-meta">Una acción. No el libro entero.</p>
      <div class="cuad-body fmt">${fmt(manana)}</div>
      <p class="cuad-hint">Sigue · el giro</p>
    </section>`);
  }

  if (giro && giro.trim()) {
    acts.push(`<section class="cuad-act giro" data-i="${n++}">
      <p class="cuad-kicker">Acto III · el giro</p>
      <h2 class="cuad-title">Dónde se rompe el marco</h2>
      <p class="cuad-meta">La duda que el propio texto se hace.</p>
      <div class="cuad-body fmt">${fmt(giro)}</div>
      <p class="cuad-hint">Última página</p>
    </section>`);
  }

  acts.push(`<section class="cuad-act cierre" data-i="${n++}">
    <p class="cuad-kicker">La lámpara sigue encendida</p>
    <h2 class="cuad-title closed atril-title">Hasta mañana.</h2>
    <p class="cuad-meta">Esta sentada basta. El marcador queda aquí.</p>
    <div class="cuad-stamp">Ex libris · ${hoyISO().slice(8)} ${['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][+hoyISO().slice(5,7)-1]}</div>
    <div class="cuad-actions">
      <button class="atril-open" onclick="cerrarNocheCuaderno()">Cerrar por hoy</button>
      ${nxt?`<button class="atril-ghost" onclick="otraDelTomo()">Otra de este tomo</button>`:''}
      <button class="atril-ghost" onclick="folioDesdeCuaderno()">Ver folio</button>
    </div>
  </section>`);

  const total = acts.length;
  const dots = Array.from({length:total}, (_,i)=>`<i class="${i===0?'on':''}"></i>`).join('');
  root.innerHTML = `
    <div class="cuad-bar">
      <button type="button" onclick="salirCuaderno()">Salir</button>
      <span>
        <button type="button" class="lec-tipo" onclick="Lectura.tipo(-1)" aria-label="Letra más pequeña">A−</button>
        <button type="button" class="lec-tipo" onclick="Lectura.tipo(1)" aria-label="Letra más grande">A+</button>
        <button type="button" class="lec-kindle" onclick="Lectura.toggle()">Kindle</button>
        <button type="button" class="atril-sound${Ambiente.on?' on':''}" onclick="Ambiente.toggle()">${Ambiente.on?'Ambiente · on':'Ambiente'}</button>
      </span>
    </div>
    <div class="cuad-dots">${dots}</div>
    <button type="button" class="cuad-side prev" onclick="irTomo(-1)" aria-label="Tomo anterior">‹</button>
    <button type="button" class="cuad-side next" onclick="irTomo(1)" aria-label="Tomo siguiente">›</button>
    ${acts.join('')}`;
  bindCuadernoGestos(root);
  root.onscroll = () => {
    const h = root.clientHeight || 1;
    const i = Math.round(root.scrollTop / h);
    root.querySelectorAll('.cuad-dots i').forEach((d,k)=>d.classList.toggle('on', k===i));
  };
}

/* ═══════════════════════════════════════════
   EJES
═══════════════════════════════════════════ */
/** Cuántos libros hay por eje principal y, dentro de un eje, por sub-eje (solo lo que existe: los vacíos no se ofrecen). */
function contarEjes(){
  const c={};
  libros.forEach(l=>{const e=getEjePrincipal(l); if(e) c[e]=(c[e]||0)+1;});
  return c;
}
function contarSubEjes(eje){
  const c={};
  libros.filter(l=>getEjePrincipal(l)===eje).forEach(l=>{const s=getSubEje(l); if(s) c[s]=(c[s]||0)+1;});
  return Object.entries(c).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
/* Filtros de la Biblioteca: eje y sub-eje (pastillas) + estado, duración y orden (lib/filtros-biblio.js).
   Se combinan y se conservan durante la sesión (sessionStorage), también al recargar. */
const FILTROS_BIBLIO_K='scs2_biblio_filtros';
let filtrosBiblio={estado:'',dur:'',orden:'',nuevos:false};
function guardarFiltrosBiblio(){
  try{ sessionStorage.setItem(FILTROS_BIBLIO_K, JSON.stringify({...filtrosBiblio, eje:ejeActivo||'', sub:subEjeActivo||''})); }catch(e){}
}
(function cargarFiltrosBiblio(){
  try{
    if(typeof FiltrosBiblio==='undefined') return;
    const f=FiltrosBiblio.normalizar(JSON.parse(sessionStorage.getItem(FILTROS_BIBLIO_K)||'null'));
    filtrosBiblio={estado:f.estado,dur:f.dur,orden:f.orden,nuevos:f.nuevos};
    if(f.eje){ ejeActivo=f.eje; subEjeActivo=f.sub||null; }
  }catch(e){}
})();
function renderEjes(){
  const cont=document.getElementById('eje-filters');
  const cuentas=contarEjes();
  // Un eje guardado que ya no existe (o sin libros) deja de filtrar.
  if(libros.length && ejeActivo && !cuentas[ejeActivo]){ ejeActivo=null; subEjeActivo=null; guardarFiltrosBiblio(); }
  cont.innerHTML=`<button class="eje-pill${ejeActivo?'':' active'}" onclick="filtrarEjePrincipal('',this)">Todos <span class="eje-n">${libros.length||''}</span></button>`+
    Object.entries(EJES_CONFIG).filter(([n])=>cuentas[n]>0).map(([n,cfg])=>`<button class="eje-pill${n===ejeActivo?' active':''}" onclick="filtrarEjePrincipal('${n}',this)">${cfg.icon} ${n} <span class="eje-n">${cuentas[n]}</span></button>`).join('');
  renderSubEjes();
  renderFiltrosExtra();
}
function renderSubEjes(){
  const subCont=document.getElementById('eje-filters-sub');
  // Sub-ejes: solo los que tienen libros (con su número); si solo hay uno, no hay nada que filtrar
  const subs=ejeActivo&&EJES_CONFIG[ejeActivo]?contarSubEjes(ejeActivo):[];
  if(subEjeActivo && !subs.some(([n])=>n===subEjeActivo)) subEjeActivo=null;
  subCont.innerHTML=subs.length>1?subs.map(([n,k])=>`<button class="eje-pill sub${n===subEjeActivo?' active':''}" data-sub="${escAttr(n)}" onclick="filtrarSubEje(this.dataset.sub,this)">${EJES_CONFIG[ejeActivo].sub[n]||EJES_CONFIG[ejeActivo].icon} ${esc(n)} <span class="eje-n">${k}</span></button>`).join(''):'';
}
function filtrarEjePrincipal(eje,btn){
  ejeActivo=eje||null;subEjeActivo=null;paginaActual=1;
  document.querySelectorAll('#eje-filters .eje-pill').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderSubEjes(); guardarFiltrosBiblio(); renderFiltrosExtra();
  renderLibros();
}
function filtrarSubEje(sub,btn){
  subEjeActivo=subEjeActivo===sub?null:sub;paginaActual=1;
  document.querySelectorAll('#eje-filters-sub .eje-pill').forEach(b=>b.classList.remove('active'));
  if(subEjeActivo)btn.classList.add('active');
  guardarFiltrosBiblio();
  renderLibros();
}
function renderFiltrosExtra(){
  const c=document.getElementById('biblio-filtros');
  if(!c || typeof FiltrosBiblio==='undefined') return;
  const sel=(k,lista,val,lbl)=>`<label class="bf-sel${val?' on':''}" title="${lbl}"><select aria-label="${lbl}" onchange="cambiarFiltroBiblio('${k}',this.value)">${lista.map(o=>`<option value="${o.id}"${o.id===val?' selected':''}>${esc(o.etiqueta)}</option>`).join('')}</select></label>`;
  const hay=FiltrosBiblio.hayExtras(filtrosBiblio)||!!ejeActivo;
  const nNuevos=libros.filter(l=>Novedad.esNuevo(l.fecha_creacion)).length;
  c.innerHTML=sel('estado',FiltrosBiblio.ESTADOS,filtrosBiblio.estado,'Estado de lectura')
    +sel('dur',FiltrosBiblio.DURACIONES,filtrosBiblio.dur,'Duración total del libro')
    +sel('orden',FiltrosBiblio.ORDENES,filtrosBiblio.orden,'Orden')
    +(nNuevos||filtrosBiblio.nuevos?`<button type="button" class="bf-nuevos" aria-pressed="${filtrosBiblio.nuevos}" title="Libros añadidos en los últimos ${Novedad.DIAS} días, del más reciente al más antiguo" onclick="cambiarFiltroBiblio('nuevos',!filtrosBiblio.nuevos)">Novedades <span class="eje-n">${nNuevos}</span></button>`:'')
    +(hay?`<button type="button" class="bf-limpiar" onclick="limpiarFiltrosBiblio()">Quitar filtros</button>`:'');
}
function cambiarFiltroBiblio(k,v){
  if(!(k in filtrosBiblio)) return;
  filtrosBiblio[k]=k==='nuevos'?!!v:String(v||'');
  paginaActual=1; guardarFiltrosBiblio(); renderFiltrosExtra(); renderLibros();
}
function limpiarFiltrosBiblio(){
  filtrosBiblio={estado:'',dur:'',orden:'',nuevos:false};
  ejeActivo=null; subEjeActivo=null; paginaActual=1;
  guardarFiltrosBiblio(); renderEjes(); renderLibros();
}
function filtrarEje(eje,btn){filtrarEjePrincipal(eje,btn);}

/* ═══════════════════════════════════════════
   SEARCH
═══════════════════════════════════════════ */
function onSearch(v){
  searchQ=v.trim();
  paginaActual=1;
  document.getElementById('search-clear').classList.toggle('vis',!!v);
  document.getElementById('view-biblioteca').classList.toggle('buscando',!!searchQ);   // los ejes y filtros dejan sitio a los resultados
  renderLibros();
  buscarEnLecciones(searchQ);
}
function clearSearch(){
  document.getElementById('search-input').value='';
  document.getElementById('search-results-lecs').style.display='none';
  onSearch('');
}
function buscarEnLecciones(q){
  const cont=document.getElementById('search-results-lecs');
  if(!q||q.length<2){cont.style.display='none';return;}
  const resultados=Buscador.lecciones(lecs,q).slice(0,8);
  if(!resultados.length){cont.style.display='none';return;}
  const libroMap={};
  libros.forEach(l=>libroMap[l.id]=l);
  cont.innerHTML=`<p class="sec-label">Lecciones</p>`+resultados.map(l=>{
    const libro=libroMap[l.libro_id];
    const snippet=hl(Buscador.fragmento(l.cuerpo,q,40,80)||Buscador.fragmento(l.aplicacion_practica,q,40,80),q);
    return `<div class="search-lec-item" onclick="verLeccion('${l.id}')">
      <div class="search-lec-title">${hl(l.titulo,q)}</div>
      <div class="search-lec-book">${libro?esc(libro.titulo):''} ${libro?'· '+esc(libro.autor):''}</div>
      ${snippet?`<div class="search-lec-snippet">${snippet}</div>`:''}
    </div>`;
  }).join('');
  cont.style.display='block';
}
function hl(text,q){
  return q&&text?Buscador.resaltar(text,q):esc(text||'');
}

/* ═══════════════════════════════════════════
   LIBROS
═══════════════════════════════════════════ */
/** Lecciones de cada libro (se rehace si cambia la lista de lecciones). */
let _lecsPorLibro={ref:null,len:-1,map:null}, _minLibro=new Map();
function lecsPorLibro(){
  if(_lecsPorLibro.ref!==lecs || _lecsPorLibro.len!==lecs.length){
    const m=new Map(); lecs.forEach(l=>{ const a=m.get(l.libro_id); if(a) a.push(l); else m.set(l.libro_id,[l]); });
    _lecsPorLibro={ref:lecs,len:lecs.length,map:m}; _minLibro=new Map();
  }
  return _lecsPorLibro.map;
}
/** Minutos de lectura de todo el libro (solo fiable con el texto completo: ver renderLibros). */
function minutosLibro(id){
  if(_minLibro.has(id)) return _minLibro.get(id);
  const m=(lecsPorLibro().get(id)||[]).reduce((s,x)=>s+Didactica.minutosLectura(x),0);
  if(!corpusCompleto) _minLibro.set(id,m);
  return m;
}
function filtrarLibrosActivos(){
  const idx=lecsPorLibro(), comp=completadasSet();
  let f=typeof FiltrosBiblio==='undefined'?libros:FiltrosBiblio.aplicar(libros,{...filtrosBiblio,eje:ejeActivo||'',sub:subEjeActivo||''},{
    eje:getEjePrincipal, sub:getSubEje,
    progreso:l=>{ const a=idx.get(l.id)||[]; let h=0; for(const x of a) if(comp.has(x.id)) h++; return {total:a.length,hechas:h}; },
    minutos:l=>minutosLibro(l.id),
    esNuevo:l=>Novedad.esNuevo(l.fecha_creacion),
    fecha:l=>Date.parse(l.fecha_creacion),
  });
  if(searchQ)f=Buscador.libros(f,searchQ,titulosEs);
  return f;
}
function renderPaginacion(total,pag,totalPags){
  const old=document.getElementById('paginacion-row');if(old)old.remove();
  if(totalPags<=1)return;
  const cont=document.getElementById('libros-container');
  const div=document.createElement('div');div.id='paginacion-row';div.className='pag-row';div.style.gridColumn='1 / -1';
  let html=`<button class="pag-btn" onclick="irPagina(${pag-1})" ${pag===1?'disabled':''}>←</button>`;
  const rango=[];for(let i=1;i<=totalPags;i++){if(i===1||i===totalPags||(i>=pag-2&&i<=pag+2))rango.push(i);else if(rango[rango.length-1]!=='…')rango.push('…');}
  rango.forEach(p=>{if(p==='…')html+=`<span class="pag-info">…</span>`;else html+=`<button class="pag-btn ${p===pag?'active':''}" onclick="irPagina(${p})">${p}</button>`;});
  html+=`<button class="pag-btn" onclick="irPagina(${pag+1})" ${pag===totalPags?'disabled':''}>→</button>`;
  html+=`<span class="pag-info">${(pag-1)*PAGE_SIZE+1}–${Math.min(pag*PAGE_SIZE,total)} de ${total}</span>`;
  div.innerHTML=html;cont.appendChild(div);
}
function irPagina(p){
  const tp=Math.ceil(filtrarLibrosActivos().length/PAGE_SIZE);
  if(p<1||p>tp)return;
  paginaActual=p;renderLibros();window.scrollTo(0,0);
  history.replaceState({view:'biblioteca', libroId:null, lecId:null, pagina:p, eje:ejeActivo, subEje:subEjeActivo},'','#biblioteca');
}
function renderLibros(){
  // La duración necesita el texto completo de las lecciones: si aún llega (carga por fases), se espera.
  if(filtrosBiblio.dur && corpusCompleto){
    const c=document.getElementById('libros-container');
    if(c) c.innerHTML=`<div class="empty">Calculando la duración de cada libro…</div>`;
    corpusCompleto.then(()=>renderLibros());
    return;
  }
  const f=filtrarLibrosActivos();
  const total=f.length;
  const totalPags=Math.max(1,Math.ceil(total/PAGE_SIZE));
  if(paginaActual>totalPags)paginaActual=1;
  const pagina=f.slice((paginaActual-1)*PAGE_SIZE,paginaActual*PAGE_SIZE);
  const cont=document.getElementById('libros-container');
  const lbl=document.getElementById('libros-count-label');
  const ejeLabel=subEjeActivo?`${ejeIcon(subEjeActivo)} ${subEjeActivo}`:ejeActivo?`${ejeIcon(ejeActivo)} ${ejeActivo}`:filtrosBiblio.nuevos?'Novedades':'Los tomos';
  lbl.innerHTML=`${ejeLabel} <span style="font-size:0.9em">(${total})</span>`;
  if(!total){cont.innerHTML=`<div class="empty">Sin resultados</div>`;renderPaginacion(0,1,1);return;}
  const comp=completadasSet();
  cont.innerHTML=pagina.map(libro=>{
    const lecsL=lecs.filter(l=>l.libro_id===libro.id);
    const done=lecsL.filter(l=>comp.has(l.id)).length;
    const pct=lecsL.length?Math.round(done/lecsL.length*100):0;
    const fav=favLibros().includes(libro.id);
    const tHL=hl(libro.titulo,searchQ);
    const aHL=hl(libro.autor,searchQ);
    const subE=getSubEje(libro);
    const coverHTML=libro.portada_url
      ?`<div class="libro-cover-wrap">${portadaImgHTML(libro.portada_url, libro.titulo, subE)}</div>`
      :`<div class="libro-cover-wrap" id="cover-${libro.id}">${makePlaceholder(ejeIcon(subE),subE||'')}</div>`;
    const isDone=pct===100&&lecsL.length>0;
    return `<div class="libro-card${isDone?' completado':''}" onclick="verLibro('${libro.id}')">
      ${isDone?'<div class="libro-done-badge">✓ 100%</div>':(Novedad.esNuevo(libro.fecha_creacion)?'<div class="libro-nuevo-badge">Nuevo</div>':'')}
      ${coverHTML}
      ${libro.descripcion_breve?`<button class="libro-info-btn" type="button" aria-label="Ver descripción del libro" aria-expanded="false" onclick="toggleDescLibro(event,this)">i</button><div class="libro-desc" onclick="event.stopPropagation();cerrarDescLibro(this.closest('.libro-card'))">${esc(libro.descripcion_breve)}</div>`:''}
      <div class="libro-body">
        <div class="libro-title">${tHL}</div>
        ${titulosEs[libro.id]?`<div class="libro-titulo-es">${hl(titulosEs[libro.id],searchQ)}</div>`:''}
        <div class="libro-autor">${aHL}</div>
        ${Novedad.fechaCorta(libro.fecha_creacion)?`<div class="libro-fecha">Añadido el ${Novedad.fechaCorta(libro.fecha_creacion)}</div>`:''}
        <div class="libro-footer">
          <div class="libro-prog-wrap">
            <div class="libro-prog-bar"><div class="libro-prog-fill" style="width:${pct}%"></div></div>
            <div class="libro-prog-text">${done}/${lecsL.length} lec · ${pct}%</div>
          </div>
          <div class="libro-actions">
            <span class="eje-tag" style="color:${ejeColor(subE)};border-color:${ejeColor(subE)}30;background:${ejeColor(subE)}0a">${esc(subE||'—')}</span>
            <button class="fav-btn ${fav?'on':''}" onclick="event.stopPropagation();toggleFavLib('${libro.id}',this)">${fav?'★':'☆'}</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');
  renderPaginacion(total,paginaActual,totalPags);
  pagina.filter(libro=>!libro.portada_url).forEach(libro=>{
    PortadasDiferidas.observar(document.getElementById(`cover-${libro.id}`), libro, url=>{
      libro.portada_url=url;
      const wrap=document.getElementById(`cover-${libro.id}`);
      if(wrap)wrap.innerHTML=portadaImgHTML(url, libro.titulo, getSubEje(libro));
    });
  });
}
/** Fondo difuminado con la propia portada: la imagen se ve entera (object-fit: contain) sin bandas vacías. */
function portadaFondoHTML(url){
  const u = String(url || '').replace(/["'()\\\s]/g, c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'));
  return `<span class="portada-fondo" aria-hidden="true" style="background-image:url(${escAttr(u)})"></span>`;
}
/** Portada de tarjeta: carga diferida, decodificación asíncrona y aparición suave sobre el fondo del eje (sin hueco negro). */
function portadaImgHTML(url, titulo, eje){
  return `${portadaFondoHTML(url)}<img class="libro-cover" src="${escAttr(url)}" alt="${escAttr(titulo||'')}" loading="lazy" decoding="async" width="300" height="450" data-eje="${escAttr(eje||'')}" onload="if(this.naturalWidth<=1) handleCoverError(this, this.dataset.eje); else this.classList.add('cargada')" onerror="handleCoverError(this, this.dataset.eje)">`;
}

/* Descripción sencilla del libro sobre la carátula (botón «i») */
function cerrarDescLibro(card){
  if(!card)return;
  card.classList.remove('desc-abierta');
  const b=card.querySelector('.libro-info-btn');
  if(b){b.setAttribute('aria-expanded','false');b.textContent='i';}
}
function toggleDescLibro(ev,btn){
  ev.stopPropagation();
  const card=btn.closest('.libro-card');
  if(!card)return;
  if(card.classList.contains('desc-abierta')){cerrarDescLibro(card);return;}
  const d=card.querySelector('.libro-desc');
  const w=card.querySelector('.libro-cover-wrap');
  if(d)d.style.height=(w&&w.offsetHeight?w.offsetHeight:190)+'px';
  card.classList.add('desc-abierta');
  btn.setAttribute('aria-expanded','true');
  btn.textContent='×';
}

function makePlaceholder(icon, eje){
  return `<div class="libro-cover-placeholder"><span class="ph-icon">${icon}</span><span class="ph-eje">${eje}</span></div>`;
}

/* ═══════════════════════════════════════════
   ESQUEMAS
═══════════════════════════════════════════ */
const ESQUEMAS_DATA = [
  {
    key: 'cialdini',
    titulo: 'Los 6 Principios de Influencia',
    autor: 'Robert Cialdini',
    eje: 'Psicología',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    file: 'esquemas/cialdini.html',
    disponible: true
  },
  {
    key: 'weinstein',
    titulo: 'Los 4 Estadios del Mercado',
    autor: 'Stan Weinstein',
    eje: 'Financiero',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    file: 'esquemas/weinstein.html',
    disponible: true
  },
  {
    key: 'kahneman',
    titulo: 'Sistema 1 vs Sistema 2',
    autor: 'Daniel Kahneman',
    eje: 'Psicología',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>',
    file: 'esquemas/kahneman.html',
    disponible: true
  },
  {
    key: 'autores',
    titulo: 'Mapa de Conexiones del Corpus',
    autor: 'Todos los autores',
    eje: 'Epistemológico',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>',
    file: 'esquemas/autores.html',
    disponible: true
  },
  {
    key: 'mcgilchrist',
    titulo: 'El Maestro y su Emisario',
    autor: 'Iain McGilchrist',
    eje: 'Neurociencia',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 0-.201 1.13l1.208 2.766a2.41 2.41 0 0 1-1.076 3.12 2.4 2.4 0 0 1-3.238-.809l-1.666-2.585a.98.98 0 0 0-1.114-.41l-2.906.879a2.41 2.41 0 0 1-3.04-3.04l.88-2.906a.98.98 0 0 0-.41-1.114L5.3 13.681a2.4 2.4 0 0 1-.81-3.238 2.41 2.41 0 0 1 3.121-1.076l2.766 1.208a.98.98 0 0 0 1.13-.201l1.611-1.611c.47-.47 1.087-.706 1.704-.706s1.233.235 1.704.706l1.568 1.568c.23.23.556.338.878.289z"/></svg>',
    file: 'esquemas/mcgilchrist.html',
    disponible: true
  },
  {
    key: 'fourth-turning',
    titulo: 'Los Ciclos Generacionales',
    autor: 'Strauss & Howe',
    eje: 'Civilizacional',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    file: 'esquemas/fourth_turning.html',
    disponible: true
  },
  {
    key: 'taleb',
    titulo: 'Antifrágil — Mapa del Riesgo',
    autor: 'Nassim N. Taleb',
    eje: 'Epistemológico',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    file: 'esquemas/taleb.html',
    disponible: true
  },
  {
    key: 'observatorio',
    titulo: 'Observatorio de Transiciones',
    autor: 'Strauss & Howe · Taleb · Mises · McGilchrist',
    eje: 'Civilizacional',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>',
    file: 'esquemas/observatorio.html',
    disponible: true
  },
  {
    key: 'tetlock',
    titulo: 'Superforecasting Framework',
    autor: 'Philip Tetlock',
    eje: 'Epistemológico',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    file: 'esquemas/tetlock.html',
    disponible: true
  }
];

function renderEsquemas(){
  const grid = document.getElementById('esquemas-grid');
  if(!grid) return;
  grid.innerHTML = ESQUEMAS_DATA.map(e => {
    const color = ejeColor(e.eje);
    const ejeTagClass = ejeClass(e.eje);
    return `<div class="esquema-card ${e.disponible?'':'proximamente'}"
      onclick="${e.disponible?`abrirEsquema('${e.key}')`:''}"
      title="${e.disponible?'Abrir esquema interactivo':'Próximamente'}">
      <div class="esquema-thumb" style="background:linear-gradient(135deg,${color}18,${color}08);">
        <span class="esquema-thumb-icon" style="text-shadow:0 0 20px ${color}60">${e.icon}</span>
      </div>
      <div class="esquema-body">
        <div class="esquema-title">${e.titulo}</div>
        <div class="esquema-autor">${e.autor}</div>
        <div class="esquema-footer">
          <span class="esquema-eje-tag ${ejeTagClass}">${ejeIcon(e.eje)} ${e.eje}</span>
          <span class="esquema-badge ${e.disponible?'disponible':'pronto'}">${e.disponible?'● Disponible':'Próximamente'}</span>
        </div>
      </div>
    </div>`;
  }).join('');
}

function esquemaDeLibro(libro){
  if (!libro) return null;
  const a = (libro.autor || '').toLowerCase();
  const t = (libro.titulo || '').toLowerCase();
  const hay = s => a.includes(s) || t.includes(s);
  const key =
    hay('cialdini') ? 'cialdini' :
    hay('weinstein') ? 'weinstein' :
    hay('kahneman') ? 'kahneman' :
    hay('mcgilchrist') ? 'mcgilchrist' :
    (hay('taleb') || hay('antifrágil') || hay('antifragil')) ? 'taleb' :
    (hay('tetlock') || hay('superforecast')) ? 'tetlock' :
    (hay('strauss') || hay('howe') || hay('fourth turning') || hay('cuarto giro')) ? 'fourth-turning' :
    null;
  if (!key) return null;
  return ESQUEMAS_DATA.find(e => e.key === key && e.disponible) || null;
}
let esquemaReturn = 'esquemas';
function abrirEsquema(key, from){
  const e = ESQUEMAS_DATA.find(x=>x.key===key);
  if(!e||!e.disponible){ toast('Esquema próximamente'); return; }
  const basePath = window.location.pathname.endsWith('/')
    ? window.location.pathname
    : window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
  const url = window.location.origin + basePath + e.file;
  const iframe = document.getElementById('esquema-iframe');
  const title = document.getElementById('esquema-viewer-title');
  if (iframe && title) {
    iframe.src = url;
    title.textContent = e.titulo;
    esquemaReturn = from || 'esquemas';
    const back = document.getElementById('esquema-back-btn');
    if (back) back.textContent = esquemaReturn === 'leccion' ? '← Folio' : '← Esquemas';
    showView('esquema-viewer');
    return;
  }
  window.open(url, '_blank');
}
function volverDeEsquema(){
  if (esquemaReturn === 'leccion' && lecActual) { verLeccion(lecActual.id); return; }
  showView('esquemas');
}

function esquemaFullscreen(){}

/* ═══════════════════════════════════════════
   VER LIBRO
═══════════════════════════════════════════ */
function verLibro(id){
  if (modoCarta() && cartaLibroId() && id !== cartaLibroId()) {
    verLibro(cartaLibroId());
    return;
  }
  libroActual=libros.find(l=>l.id===id);
  if(!libroActual)return;
  addUltimo(id);
  lecFilter='all';
  document.querySelector('.lec-tab.active')?.classList.remove('active');
  document.querySelectorAll('.lec-tab')[0]?.classList.add('active');
  document.getElementById('search-lecs').value='';
  renderLibroHero(); renderLecs(lecs.filter(l=>l.libro_id===id)); renderRelacionados(); showView('lecciones');
}

/* Infografía del libro: solo se muestra si un administrador la ha aprobado */
function infografiaAprobada(l){ return !!(l && l.infografia_url && l.infografia_estado==='aprobada'); }
function abrirZoomUrl(url,alt){
  const c=document.createElement('img'); c.src=url; c.alt=alt||''; abrirZoom(c);
}
function mapaUri(l){
  try{ return (l && l.mapa && typeof Mapa!=='undefined') ? Mapa.aDataUri(Mapa.svg(l.mapa)) : ''; }catch(e){ return ''; }
}
function abrirMapaLibro(id){
  const l=libros.find(x=>x.id===id); const u=mapaUri(l);
  if(u) abrirZoomUrl(u,'Mapa visual de '+l.titulo);
  else if(infografiaAprobada(l)) abrirZoomUrl(l.infografia_url,'Mapa visual de '+l.titulo);
}
function infografiaLibroHtml(l){
  const uri=mapaUri(l);
  if(uri) return `<figure class="libro-info">
    <img src="${uri}" alt="${esc('Mapa visual de '+l.titulo)}" loading="lazy" onclick="abrirZoomImagen(this)">
    <figcaption>Mapa visual · toca para ampliar</figcaption>
  </figure>`;
  if(!infografiaAprobada(l)) return '';
  return `<figure class="libro-info">
    <img src="${esc(l.infografia_url).replace(/"/g,'&quot;')}" alt="Mapa visual de ${esc(l.titulo).replace(/"/g,'&quot;')}" loading="lazy" onclick="abrirZoomImagen(this)">
    <figcaption>Mapa visual · toca para ampliar</figcaption>
  </figure>`;
}

/** Portada que no carga (sitio externo caído o bloqueado): el marcador del eje en vez de una imagen rota. */
function heroCoverFallo(img){
  if(!img||!img.parentNode) return;
  const d=document.createElement('div'); d.className='libro-hero-cover-ph';
  d.innerHTML=ejeIcon(libroActual&&libroActual.eje);
  (img.closest('.libro-hero-cover-box')||img).replaceWith(d);
}
const NOMBRE_DUENO='Alejandro'; // «X te ha enviado este libro» en la portada del invitado
function renderLibroHero(){
  const l=libroActual;
  const comp=completadasSet();
  const lecsL=lecs.filter(x=>x.libro_id===l.id);
  const done=lecsL.filter(x=>comp.has(x.id)).length;
  const pct=lecsL.length?Math.round(done/lecsL.length*100):0;
  const minTot=lecsL.reduce((sum,x)=>sum+Didactica.minutosLectura(x),0);
  const sigL=Didactica.siguienteLeccion(l,lecs,comp);
  const ordenadas=[...lecsL].sort((a,b)=>(a.orden||0)-(b.orden||0));
  const ctaLec=sigL||ordenadas[0];
  const ctaTxt=!lecsL.length?'':done===0?'Empezar a leer':sigL?`Continuar · lección ${ordenadas.findIndex(x=>x.id===sigL.id)+1}`:'Releer desde el principio';
  const coverHTML = l.portada_url
    ? `<div class="libro-hero-cover-box">${portadaFondoHTML(l.portada_url)}<img class="libro-hero-cover" src="${escAttr(l.portada_url)}" alt="${escAttr(l.titulo)}" loading="lazy" decoding="async" onerror="heroCoverFallo(this)" onload="if(this.naturalWidth<=1)heroCoverFallo(this)"></div>`
    : `<div class="libro-hero-cover-ph" id="hero-cover-ph">${ejeIcon(l.eje)}</div>`;
  const ideasInv = modoCarta() ? Invitado.ideasDelLibro(lecsL,3) : [];
  const kickerInv = modoCarta() ? `<div class="invit-kicker">${esc(NOMBRE_DUENO)} te ha enviado este libro</div>` : '';
  const ideasInvHtml = ideasInv.length ? `<div class="invit-ideas"><div class="invit-ideas-k">Lo que te llevas</div><ol>${ideasInv.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></div>` : '';
  document.getElementById('libro-hero-cont').innerHTML=`${kickerInv}
    <div class="libro-hero">
      ${coverHTML}
      <div class="libro-hero-info">
        <div class="libro-hero-title">${esc(l.titulo)}</div>
        <div class="libro-hero-autor">${esc(l.autor)}</div>
        ${Novedad.fechaCorta(l.fecha_creacion)?`<div class="libro-hero-fecha">Añadido a la biblioteca el ${Novedad.fechaCorta(l.fecha_creacion)}</div>`:''}
        ${l.descripcion_breve?`<div class="libro-hero-desc">${esc(l.descripcion_breve)}</div>`:''}
        <div class="libro-hero-stats">
          <span class="libro-hero-stat"><span>${lecsL.length}</span> lecciones</span>
          <span class="libro-hero-stat"><span>${minTot<60?minTot+' min':(Math.round(minTot/6)/10)+' h'}</span> de lectura</span>
          <span class="libro-hero-stat"><span>${done}</span> leídas</span>
        </div>
        <div class="hero-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        ${ctaTxt?`<button type="button" class="hero-cta" onclick="verLeccion('${ctaLec.id}')">${ctaTxt} <span aria-hidden="true">→</span></button>`:''}
        <div style="margin-top:0.8rem;display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <span class="eje-tag ${ejeClass(l.eje)}">${ejeIcon(l.eje)} ${esc(l.eje||'—')}</span>
          ${esquemaDeLibro(l)?`<button class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem" onclick="event.stopPropagation();abrirEsquema('${esquemaDeLibro(l).key}')">Mapa</button>`:''}
          <button class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem" onclick="testDelLibro('${l.id}')"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg> Test</button>
          <button class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem" onclick="abrirPdfModal()">⬇ PDF</button>
          <button class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem" onclick="ListasUI.abrirAnadir('libro','${l.id}')">＋ Lista</button>
          <button class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem" onclick="compartirLibro()">🔗 Compartir</button>
          ${modoCarta()?'':`<button class="act-btn secondary" style="padding:0.3rem 0.75rem;font-size:0.7rem" onclick="EstanteriaUI.abrir('${l.id}')">${EstanteriaUI.botonTexto(l.id)}</button>`}
          ${TerminarUI.botonLibro(l,done,lecsL.length)}
        </div>
      </div>
    </div>
    ${videoBloqueHtml(typeof VideoLeccion!=='undefined'?VideoLeccion.deLibro(videosIdx,l.id):[])}
    ${ideasInvHtml}
    ${infografiaLibroHtml(l)}`;
  if(!l.portada_url){
    getCover(l.autor, l.titulo, l.id).then(url=>{
      if(!url) return;
      l.portada_url=url;
      const ph=document.getElementById('hero-cover-ph');
      if(ph) ph.outerHTML=`<div class="libro-hero-cover-box">${portadaFondoHTML(url)}<img class="libro-hero-cover" src="${escAttr(url)}" alt="${escAttr(l.titulo)}" loading="lazy" decoding="async" onerror="heroCoverFallo(this)" onload="if(this.naturalWidth<=1)heroCoverFallo(this)"></div>`;
    });
  }
}

function onSearchLecs(v){
  const q=v.trim();
  const pool=lecs.filter(l=>l.libro_id===libroActual?.id);
  const f=q?Buscador.lecciones(pool,q):pool;
  renderLecs(f,q);
}

function filtrarLecs(tipo,btn){
  lecFilter=tipo;
  document.querySelectorAll('.lec-tab').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  const comp=completadasSet();
  let pool=lecs.filter(l=>l.libro_id===libroActual?.id);
  if(tipo==='pending') pool=pool.filter(l=>!comp.has(l.id));
  if(tipo==='done')    pool=pool.filter(l=>comp.has(l.id));
  renderLecs(pool);
}

function renderLecs(list,q=''){
  const comp=completadasSet();
  const cont=document.getElementById('lecciones-container');
  if(!list.length){cont.innerHTML=`<div class="empty">${libroActual&&!lecs.some(x=>x.libro_id===libroActual.id)?'Este tomo aún no tiene lecciones.':'Sin lecciones'}</div>`;return;}
  const sig=libroActual?Didactica.siguienteLeccion(libroActual,lecs,comp):null;
  const orden=[...list].sort((a,b)=>(a.orden||0)-(b.orden||0));
  cont.innerHTML=`<ol class="ruta-lecs">`+orden.map((l,i)=>{
    const done=comp.has(l.id);
    const nA=l.autores_relacionados?.length||0;
    const fav=favLecs().includes(l.id);
    const adelanto=Didactica.avance(l,140);
    const conFigura=(typeof Diagrama!=='undefined'&&Diagrama.deLeccion(l).length)||l.imagen_principal||l._svgPendiente;
    return `<li class="ruta-lec${done?' done':''}${sig&&sig.id===l.id?' current':''}" onclick="verLeccion('${l.id}')">
      <span class="ruta-nodo" aria-hidden="true">${done?'✓':(l.orden||i+1)}</span>
      <div class="ruta-body">
        <div class="ruta-t">${hl(l.titulo,q)}</div>
        ${adelanto?`<div class="ruta-p">${esc(adelanto)}</div>`:''}
        <div class="ruta-m">
          <span>${Didactica.minutosLectura(l)} min</span>
          ${conFigura?`<span>con diagrama</span>`:''}
          ${typeof VideoLeccion!=='undefined'&&VideoLeccion.tiene(videosIdx,l.id)?`<span>con vídeo</span>`:''}
          ${nA?`<span>${nA} autor${nA>1?'es':''} cruzado${nA>1?'s':''}</span>`:''}
          ${sig&&sig.id===l.id?`<span class="ruta-sig">siguiente</span>`:''}
        </div>
      </div>
      <div class="lec-right">
        <button class="fav-btn ${fav?'on':''}" onclick="event.stopPropagation();toggleFavLec('${l.id}',this)" aria-label="Guardar lección">${fav?'★':'☆'}</button>
      </div>
    </li>`;
  }).join('')+`</ol>`;
}

/* Para seguir leyendo: mismo tema y autores cruzados en las lecciones de este tomo. */
function renderRelacionados(){
  const cont=document.getElementById('libro-relacionados');
  if(!cont) return;
  if(modoCarta()){ cont.innerHTML=''; return; } // el invitado solo ve el libro que le han enviado
  const rel=libroActual?Didactica.relacionados(libroActual,libros,lecs,3):[];
  if(!rel.length){cont.innerHTML='';return;}
  cont.innerHTML=`<p class="sec-label rel-label">Para seguir leyendo</p>
    <div class="rel-libros">`+rel.map(b=>{
      const p=Didactica.progresoLibro(b,lecs,completadasSet());
      return `<button type="button" class="rel-libro" onclick="verLibro('${b.id}')">
        <span class="rel-t">${esc(b.titulo)}</span>
        <span class="rel-a">${esc(b.autor)}</span>
        <span class="rel-m">${p.total} lecciones${p.hechas?` · ${p.pct}%`:''}</span>
      </button>`;}).join('')+`</div>`;
}

/* ═══════════════════════════════════════════
   RUTAS DE APRENDIZAJE
═══════════════════════════════════════════ */
let rutaActual=null;
const RUTA_ICONOS={
  brain:'<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>',
  dado:'<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
  grafico:'<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  cerebro:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  red:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  hoja:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6 2.4-.5 4.9-2 5.9-3"/>',
  columnas:'<path d="M3 22h18"/><path d="M6 18v-7M10 18v-7M14 18v-7M18 18v-7"/><path d="m12 2 9 5H3Z"/>',
  tablero:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'
};
function rutaIcono(k){return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RUTA_ICONOS[k]||RUTA_ICONOS.brain}</svg>`;}

function renderRutas(){
  const sec=document.getElementById('rutas-section'), cont=document.getElementById('rutas-row');
  if(!sec||!cont) return;
  const rs=Didactica.rutasDisponibles(libros,lecs,completadasSet());
  if(!rs.length){sec.hidden=true;return;}
  sec.hidden=false;
  cont.innerHTML=rs.map(r=>`<button type="button" class="ruta-card tn-${r.tono}" onclick="verRuta('${r.id}')">
    <span class="ruta-ico">${rutaIcono(r.icono)}</span>
    <span class="ruta-ct">${esc(r.titulo)}</span>
    <span class="ruta-cs">${esc(r.sub)}</span>
    <span class="ruta-cm">${r.items.length} tomos · ${r.total} lecciones</span>
    <span class="ruta-bar"><i style="width:${r.pct}%"></i></span>
  </button>`).join('');
}

function verRuta(id,skipPush=false){
  if(!Didactica.RUTAS.some(r=>r.id===id)) return;
  rutaActual=id;
  renderRuta();
  showView('ruta',skipPush);
}
function renderRuta(){
  const cont=document.getElementById('ruta-cont');
  const r=Didactica.rutasDisponibles(libros,lecs,completadasSet()).find(x=>x.id===rutaActual);
  if(!cont) return;
  if(!r){cont.innerHTML='<div class="empty">Esta ruta aún no tiene suficientes tomos.</div>';return;}
  const minTot=r.items.reduce((s,i)=>s+lecs.filter(l=>l.libro_id===i.libro.id).reduce((a,l)=>a+Didactica.minutosLectura(l),0),0);
  const sigItem=r.items.find(i=>i.prog.total&&i.prog.hechas<i.prog.total)||r.items[0];
  cont.innerHTML=`<header class="ruta-hdr tn-${r.tono}">
      <div class="ruta-kicker">${rutaIcono(r.icono)} Ruta de aprendizaje</div>
      <h1 class="ruta-h1">${esc(r.titulo)}</h1>
      <p class="ruta-desc">${esc(r.descripcion)}</p>
      <div class="ruta-resumen"><span><b>${r.items.length}</b> tomos</span><span><b>${r.total}</b> lecciones</span><span><b>${Math.round(minTot/60*10)/10}</b> h de lectura</span><span><b>${r.pct}%</b> completado</span></div>
      <div class="hero-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.pct}"><i style="width:${r.pct}%"></i></div>
    </header>
    <ol class="ruta-libros">`+r.items.map((i,n)=>{
      const b=i.libro, p=i.prog, actual=b.id===sigItem.libro.id&&p.pct<100;
      return `<li class="ruta-libro${p.pct===100?' done':''}${actual?' current':''}" onclick="verLibro('${b.id}')">
        <span class="ruta-nodo" aria-hidden="true">${p.pct===100?'✓':n+1}</span>
        <div class="ruta-body">
          <div class="ruta-t">${esc(b.titulo)}</div>
          <div class="ruta-a">${esc(b.autor)}</div>
          <div class="ruta-p">${esc(i.por)}</div>
          <div class="ruta-m"><span>${p.total} lecciones</span><span>${p.hechas}/${p.total} leídas</span>${actual?'<span class="ruta-sig">'+(p.hechas?'continúa aquí':'empieza aquí')+'</span>':''}</div>
        </div>
      </li>`;}).join('')+`</ol>`;
}

/* ═══════════════════════════════════════════
   VÍDEO DE LA LECCIÓN Y DEL LIBRO (YouTube, bajo demanda)
   Hasta que se pulsa no se carga nada de YouTube: ni reproductor ni miniatura.
═══════════════════════════════════════════ */
function videoBloqueHtml(items){
  if(!items||!items.length) return '';
  return `<div class="vid-bloque">
    <div class="vid-botones">`+items.map(v=>`<button type="button" class="vid-btn" data-yt="${v.yt}" aria-expanded="false" onclick="videoAbrir(this)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,4 20,12 7,20"/></svg>
      <span>${esc(v.etiqueta)}</span>${v.duracion?`<span class="vid-dur">${esc(v.duracion)}</span>`:''}
    </button>`).join('')+`</div>
    <div class="vid-marco" hidden></div>
  </div>`;
}
function videoAbrir(btn){
  const bloque=btn.closest('.vid-bloque'), marco=bloque&&bloque.querySelector('.vid-marco');
  const yt=btn.dataset.yt, url=VideoLeccion.urlIncrustar(yt);
  if(!marco||!url) return;
  const yaAbierto=btn.getAttribute('aria-expanded')==='true';
  videoCerrar();
  if(yaAbierto) return;                              // segundo toque en el mismo botón: cerrar
  if(typeof ttsStop==='function') ttsStop();         // el audio de la lección y el vídeo no suenan a la vez
  btn.setAttribute('aria-expanded','true');
  marco.innerHTML=`<div class="vid-caja"><iframe src="${url}" title="${esc(btn.querySelector('span').textContent)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <div class="vid-pie"><a href="${VideoLeccion.urlVer(yt)}" target="_blank" rel="noopener">Abrir en YouTube</a><button type="button" onclick="videoCerrar()">Cerrar</button></div>`;
  marco.hidden=false;
  marco.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function videoCerrar(){
  document.querySelectorAll('.vid-marco').forEach(m=>{ m.innerHTML=''; m.hidden=true; });
  document.querySelectorAll('.vid-btn[aria-expanded="true"]').forEach(b=>b.setAttribute('aria-expanded','false'));
}

/* ═══════════════════════════════════════════
   VER LECCION
═══════════════════════════════════════════ */
function verLeccion(id, from=null, skipPush=false, replace=false){
  if(ttsLeccionId&&ttsLeccionId!==id) ttsStop();   // el audio de otra lección no sigue sonando por debajo
  lecActual=lecs.find(l=>l.id===id);
  if(!lecActual)return;
  if (modoCarta() && cartaLibroId() && lecActual.libro_id !== cartaLibroId()) {
    verLibro(cartaLibroId());
    return;
  }
  const libId=lecActual.libro_id;
  if(!libroActual) libroActual=libros.find(l=>l.id===libId);
  setUltima(id, libId);
  if (typeof lecturaInicio==='function') lecturaInicio(id);
  const backBtn=document.getElementById('back-lec-btn');
  if(from==='repaso'){backBtn.onclick=()=>showView('repaso');backBtn.textContent='← Repaso';}
  else if(from==='autor'){backBtn.onclick=()=>showView('autor');backBtn.textContent='← Autor';}
  else if(from==='favoritos'){backBtn.onclick=()=>showView('favoritos');backBtn.textContent='← Favoritos';}
  else if(from==='consulta'){backBtn.onclick=()=>showView('consulta');backBtn.textContent='← Consulta';}
  else if(modoCarta()){backBtn.onclick=()=>{ if(libroActual) verLibro(libroActual.id); }; backBtn.textContent='← Este tomo';}
  else{backBtn.onclick=()=>volverDeLeccion();backBtn.textContent='← Lecciones';}

  const comp=completadasSet();
  const done=comp.has(id);
  const fav=favLecs().includes(id);
  const libro=libros.find(l=>l.id===lecActual.libro_id);
  let html='';

  const figuras=(typeof Diagrama!=='undefined'?Diagrama.deLeccion(lecActual):[]).map(Diagrama.render).filter(Boolean);
  if(!figuras.length && !lecActual.imagen_principal && lecActual._svgPendiente) cargarSvgPendiente(lecActual);
  if(!figuras.length && lecActual.imagen_principal){
    html+=`<div class="lec-img-wrap">
      <img src="${lecActual.imagen_principal}" alt="${esc(lecActual.titulo)}" loading="lazy" referrerpolicy="no-referrer"
        onclick="abrirZoomImagen(this)" title="Ampliar" onerror="this.parentElement.style.display='none'">
      ${lecActual.imagen_caption?`<div class="lec-img-cap">${esc(lecActual.imagen_caption)}</div>`:''}
    </div>`;
  }

  const lecsL=lecs.filter(l=>l.libro_id===lecActual.libro_id).sort((a,b)=>a.orden-b.orden);
  const idx=lecsL.findIndex(l=>l.id===id);
  const prev=idx>0?lecsL[idx-1]:null;
  const sig=idx>=0&&idx<lecsL.length-1?lecsL[idx+1]:null;
  const mins=Didactica.minutosLectura(lecActual);
  html+=`<article class="folio">`;
  html+=`<h2 class="lec-titulo">${esc(lecActual.titulo)}</h2>`;
  html+=`<div class="lec-meta-header">
    ${libro?`<span class="lec-meta-libro">${esc(libro.titulo)} — ${esc(libro.autor)}</span>`:''}
    ${idx>=0?`<span class="lec-ord">Lección ${idx+1} de ${lecsL.length}</span>`:(lecActual.orden?`<span class="lec-ord">Lección ${lecActual.orden}</span>`:'')}
    <span class="lec-min">${mins} min</span>
    ${done?`<span class="lec-done">Completada</span>`:''}
  </div>`;
  html+=`<div class="tts-player" id="tts-player">
    <button class="tts-btn tts-play" id="tts-play-btn" onclick="ttsTogglePlay()" title="Reproducir">
      <svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>
    </button>
    <div class="tts-info">
      <span class="tts-label" id="tts-label">${ttsRotuloLeccion()}</span>
      <span class="tts-engine" id="tts-engine">${ttsRotuloGrabado()}</span>
    </div>
    <span class="tts-status" id="tts-status"></span>
    <button class="tts-btn${ttsAudiolibro?' active':''}" id="tts-book-btn" onclick="ttsToggleAudiolibro()" title="Seguir con la siguiente lección al acabar (activado) o parar al final de cada una">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
    </button>
    ${modoCarta()?'':EscuchaUI.botonesHtml(id)}
    <button class="tts-btn" id="tts-download-btn" onclick="ttsDownload()" title="Descargar MP3" style="display:none">
      <svg viewBox="0 0 24 24"><path d="M12 16l-6-6h4V4h4v6h4l-6 6z"/><rect x="4" y="18" width="16" height="2" rx="1"/></svg>
    </button>
    <button class="tts-btn" id="tts-stop-btn" onclick="ttsStop()" title="Detener" style="display:none">
      <svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>
    </button>
  </div>`;
  if(lecsL.length>1){
    html+=`<nav class="lec-pasos" aria-label="Lecciones del tomo">`+lecsL.map((l,i)=>
      `<button type="button" class="lec-paso${comp.has(l.id)?' done':''}${l.id===id?' on':''}" onclick="verLeccion('${l.id}');window.scrollTo(0,0)" title="${i+1}. ${esc(l.titulo)}" aria-label="Lección ${i+1}: ${esc(l.titulo)}"${l.id===id?' aria-current="step"':''}></button>`
    ).join('')+`</nav>`;
  }
  if(lecActual.idea_clave){
    html+=`<aside class="idea-clave"><div class="idea-label">Idea clave</div><p>${esc(lecActual.idea_clave)}</p><button type="button" class="idea-share" onclick="TarjetaUI.abrir('${lecActual.id}')">Compartir idea</button></aside>`;
  }
  const mapa = esquemaDeLibro(libro);
  if (mapa) {
    html+=`<p class="folio-mapa"><button type="button" class="folio-mapa-btn" onclick="abrirEsquema('${mapa.key}','leccion')">Ver el mapa · ${esc(mapa.titulo)}</button></p>`;
  }
  if (mapaUri(libro) || infografiaAprobada(libro)) {
    html+=`<p class="folio-mapa"><button type="button" class="folio-mapa-btn" onclick="abrirMapaLibro('${libro.id}')">Ver el mapa visual del libro</button></p>`;
  }

  html+=`<div class="lec-body fmt">${cuerpoConFigura(lecActual.cuerpo,figuras)}</div>`;


  html+=videoBloqueHtml(typeof VideoLeccion!=='undefined'?VideoLeccion.deLeccion(videosIdx,lecActual.id):[]);

  if(lecActual.detalles?.length){
    html+=`<div class="det-grid">`+
      lecActual.detalles.map(d=>`
        <div class="det-card">
          <div class="det-card-title">${esc(d.subtitulo||d.titulo||'')}</div>
          <div class="fmt">${fmt(d.cuerpo||d.contenido||'')}</div>
        </div>`).join('')+`</div>`;
  }

  if(lecActual.aplicacion_practica){
    const bodyTxt = (lecActual.cuerpo||'').toLowerCase();
    const aplTxt  = lecActual.aplicacion_practica.slice(0,60).toLowerCase();
    const yaEnCuerpo = aplTxt.length > 10 && bodyTxt.includes(aplTxt);
    if(!yaEnCuerpo){
      html+=`<div class="aplic-box">
        <div class="aplic-label">Mañana</div>
        <div class="fmt">${fmt(lecActual.aplicacion_practica)}</div>
      </div>`;
    }
  }

  if(lecActual.conexion_cruzada){
    html+=`<div class="con-box">
      <div class="con-label">Cruce</div>
      <div class="fmt">${fmt(lecActual.conexion_cruzada)}</div>
    </div>`;
  }

  if(lecActual.autocorreccion){
    html+=`<div class="auto-box">
      <div class="auto-label">El matiz</div>
      <div class="fmt">${fmt(lecActual.autocorreccion)}</div>
    </div>`;
  }

  html+=comprobacionHtml(lecActual);

  html+=`<div class="gemini-row">
    <span class="gemini-kicker">Hablarlo</span>
    <button type="button" class="gemini-chip" onclick="hablarConGemini('hilo')">Sigue el hilo</button>
    <button type="button" class="gemini-chip" onclick="hablarConGemini('semana')">En la semana</button>
    <button type="button" class="gemini-chip" onclick="hablarConGemini('pelea')">Quién se pelea</button>
  </div>`;

  if(lecActual.autores_relacionados?.length){
    html+=`<div class="autores-kicker">Autores relacionados</div>`;
    html+=`<div class="autores-rel">`+
      lecActual.autores_relacionados.map(a=>`<span class="autor-tag" onclick="verAutor('${encodeURIComponent(a)}')">${a}</span>`).join('')+`</div>`;
  }

  const notaGuardada=(getNotas(id)||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  html+=`<div class="notas-section">
    <div class="notas-label">Al margen</div>
    <textarea class="notas-area" id="nota-${id}" placeholder="Una frase. No un resumen.">${notaGuardada}</textarea>
    <button class="notas-save" onclick="guardarNota('${id}')">Guardar nota</button>
  </div></article>`;

  if(!modoCarta()) html+='<div class="ie-chips lec-temas" id="lec-temas" aria-label="Temas de esta lección"></div>';
  html+=TerminarUI.avisoHtml(lecActual);
  html+=`<div class="lec-actions">
    ${!done
      ?`<button class="act-btn" id="btn-marcar-leida" onclick="marcarCompletada('${id}')">Marcar leída</button>`
      :`<button class="act-btn done-mark" disabled>Leída</button>`}
    <button class="act-btn" id="btn-fav-lec" onclick="toggleFavLecDetalle('${id}',this)">${fav?'Guardada':'Guardar'}</button>
    <button class="act-btn" onclick="ListasUI.abrirAnadir('leccion','${id}')">Añadir a lista</button>
    <button class="act-btn share carta-ok" onclick="compartirLeccion()">Enviar</button>
    <button class="act-btn" onclick="Reportar.abrir('leccion','${id}')">¿Algo no cuadra?</button>
    ${prev?`<button class="act-btn carta-ok" onclick="verLeccion('${prev.id}');window.scrollTo(0,0)">Anterior</button>`:''}
    ${sig?`<button class="act-btn next carta-ok" onclick="verLeccion('${sig.id}');window.scrollTo(0,0)">Siguiente</button>`:''}
  </div>`;

  document.getElementById('leccion-contenido').innerHTML=html;
  const cont=document.getElementById('leccion-contenido');
  if(cont){ cont.dataset.prev=prev?prev.id:''; cont.dataset.sig=sig?sig.id:''; }
  bindFolioGestos();
  showView('leccion', skipPush, replace);
  ttsSincronizarUI();
  // Inicializar subrayados si el módulo está disponible
  if(typeof SCSSubrayados !== 'undefined' && SCSSubrayados.init) {
    SCSSubrayados.init(lecActual.id);
  }
  iniciarLecturaAuto(lecActual.id);
  TemasUI.enLeccion(lecActual.id);
  MinutoUI.enLeccion(lecActual);
}

/* Primer párrafo → figura → resto, para que el diagrama ilustre la idea ya enunciada. */
function cuerpoConFigura(cuerpo, figuras){
  const figs=(Array.isArray(figuras)?figuras:(figuras?[figuras]:[])).filter(Boolean);
  if(!figs.length) return fmt(cuerpo);
  const partes=String(cuerpo||'').split(/\n\s*\n/);
  const sitios=Visuales.colocarFiguras(partes,figs.length);
  if(!sitios.length) return figs.join('')+fmt(cuerpo);
  // La primera figura va tras el primer párrafo; las demás, repartidas más abajo junto al texto que ilustran.
  let html='', bloque=[];
  partes.forEach((p,i)=>{
    bloque.push(p);
    const k=sitios.indexOf(i);
    if(k>=0){ html+=fmt(bloque.join('\n\n'))+figs[k]; bloque=[]; }
  });
  if(bloque.length) html+=fmt(bloque.join('\n\n'));
  // Si hubo más figuras que sitios, el resto va al final del texto
  return html+figs.slice(sitios.length).join('');
}

/* Comprobación activa: una pregunta del mismo libro, afín a la lección. No guarda progreso. */
function comprobacionHtml(lec){
  // Con reto de pensamiento activo, el test antiguo se oculta (sus preguntas siguen en la base y en el repaso).
  if(typeof RetosUI!=='undefined' && RetosUI.tiene(lec.id)) return RetosUI.html(lec);
  const qs=Didactica.preguntasParaLeccion(lec,preg,1);
  if(!qs.length) return '';
  return preguntaHtml(qs[0]);
}
/** Una pregunta con sus opciones: se corrige en el sitio (comprobar) y no guarda progreso. */
function preguntaHtml(p){
  return `<section class="check" data-p="${p.id}">
    <div class="check-label">Compruébalo</div>
    <div class="check-q">${esc(p.texto)}</div>
    <div class="check-opts">${p.opciones.map((op,i)=>`<button type="button" class="check-opt" data-i="${i}" onclick="comprobar(this)"><span class="check-l">${LETRAS[i]||i+1}</span><span>${esc(op)}</span></button>`).join('')}</div>
    <div class="check-fb" aria-live="polite"></div>
  </section>`;
}
function comprobar(btn){
  const box=btn.closest('.check'); if(!box||box.classList.contains('hecho')) return;
  const p=preg.find(x=>x.id===box.dataset.p); if(!p) return;
  const i=Number(btn.dataset.i), ok=i===p.correcta;
  box.classList.add('hecho');
  box.querySelectorAll('.check-opt').forEach(b=>{
    b.disabled=true;
    const k=Number(b.dataset.i);
    if(k===p.correcta) b.classList.add('ok'); else if(k===i) b.classList.add('err');
  });
  box.querySelector('.check-fb').innerHTML=`<strong>${ok?'Eso es.':'No exactamente.'}</strong> ${esc(p.explicacion||'')} ${Reportar.enlace('pregunta',p.id)}`;
}

function abrirZoomDiagrama(fig){
  try{ if(window.getSelection && String(window.getSelection()).length) return; }catch(e){}
  const c=fig.cloneNode(true);
  c.removeAttribute('onclick'); c.removeAttribute('title');
  abrirZoom(c);
}
function abrirZoomImagen(img){
  const c=document.createElement('img');
  c.src=img.src; c.alt=img.alt||'';
  abrirZoom(c);
}
function abrirZoom(nodo){
  cerrarZoom();
  const o=document.createElement('div');
  o.className='dg-zoom'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','Imagen ampliada');
  o.appendChild(nodo);
  o.insertAdjacentHTML('beforeend','<span class="dg-zoom-x">cerrar ✕</span>');
  o.addEventListener('click',cerrarZoom);
  document.body.appendChild(o);
}
function cerrarZoom(){ document.querySelectorAll('.dg-zoom').forEach(n=>n.remove()); }
/** Escape cierra lo que esté abierto encima de la pantalla: ninguna ventana debe dejarte sin salida. */
function cerrarModales(){
  const t=document.getElementById('tconfig-overlay'); if(t && !t.classList.contains('hidden')) closeTconfig();
  const pd=document.getElementById('pdf-modal'); if(pd && !pd.classList.contains('hidden')) closePdfModal();
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ cerrarZoom(); cerrarModales(); } });

function guardarNota(id){const ta=document.getElementById(`nota-${id}`);if(ta){saveNota(id,ta.value).then(()=>toast('📝 Nota guardada'));}}
function toggleFavLecDetalle(id,btn){toggleFavLec(id,btn);btn.textContent=favLecs().includes(id)?'Guardada':'Guardar';}
function volverDeLeccion(){if(libroActual)showView('lecciones');else showView('home');}

let folioGestosBound=false, folioLock=false, folioX0=0, folioY0=0, folioAcc=0, folioToque=false;
function irLeccionFolio(dir){
  const cont=document.getElementById('leccion-contenido');
  if(!cont||folioLock) return;
  const id=dir>0?cont.dataset.sig:cont.dataset.prev;
  if(!id){ toast(dir>0?'Última lección del tomo':'Primera lección del tomo'); return; }
  folioLock=true;
  if (Ambiente.duck) Ambiente.duck(520);
  const folio=cont.querySelector('.folio');
  if(folio) folio.classList.add(dir>0?'turn-out-left':'turn-out-right');
  document.body.classList.add('page-out');
  setTimeout(()=>{
    document.body.classList.remove('page-out');
    verLeccion(id, null, false, true);
    window.scrollTo(0,0);
    requestAnimationFrame(()=>{
      const f=document.querySelector('#leccion-contenido .folio');
      if(f) f.classList.add(dir>0?'turn-in-right':'turn-in-left');
    });
    folioLock=false;
  }, 340);
}
function folioTargetOK(t){
  return !t.closest('textarea, input, button, a, .notas-area, .tts-player');
}
function bindFolioGestos(){
  const view=document.getElementById('view-leccion');
  if(!view||folioGestosBound) return;
  folioGestosBound=true;
  view.addEventListener('touchstart', e=>{
    folioToque=false;
    if(e.touches.length>1||!folioTargetOK(e.target)) return;   // un toque en un botón (p. ej. reproducir) no es un gesto de pasar hoja
    const t=e.changedTouches[0]; folioX0=t.clientX; folioY0=t.clientY; folioToque=true;
  }, {passive:true});
  view.addEventListener('touchcancel', ()=>{ folioToque=false; }, {passive:true});
  view.addEventListener('touchend', e=>{
    const valido=folioToque; folioToque=false;
    if(!valido||!document.getElementById('view-leccion').classList.contains('active')) return;
    const t=e.changedTouches[0];
    const dx=t.clientX-folioX0, dy=t.clientY-folioY0;
    if(Math.abs(dx)<72||Math.abs(dx)<Math.abs(dy)*1.25) return;
    irLeccionFolio(dx<0?1:-1);
  }, {passive:true});
  view.addEventListener('wheel', e=>{
    if(!document.getElementById('view-leccion').classList.contains('active')) return;
    if(!folioTargetOK(e.target)) return;
    if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)||Math.abs(e.deltaX)<10){ folioAcc=0; return; }
    e.preventDefault();
    folioAcc+=e.deltaX;
    if(Math.abs(folioAcc)>90){ irLeccionFolio(folioAcc>0?1:-1); folioAcc=0; }
  }, {passive:false});
  document.addEventListener('keydown', e=>{
    if(!document.getElementById('view-leccion')?.classList.contains('active')) return;
    if(e.target.closest('textarea, input')) return;
    if(e.key==='ArrowRight'){ e.preventDefault(); irLeccionFolio(1); }
    if(e.key==='ArrowLeft'){ e.preventDefault(); irLeccionFolio(-1); }
  });
}

/* ═══════════════════════════════════════════
   TTS — Google Cloud TTS (directo) + Web Speech API fallback
   Cache local en IndexedDB para no regenerar audio
═══════════════════════════════════════════ */
const GCLOUD_TTS_KEY='AIzaSyCrcDVLPXQpQVyb0FJGo7J66BJWug4FnWc';
const GCLOUD_TTS_URL='https://texttospeech.googleapis.com/v1beta1/text:synthesize';
const AUDIO_BUCKET_URL=`${SB_URL}/storage/v1/object/public/audiolibros`;
const TTS_CACHE_DB='scs-tts-cache-v3';
const TTS_CACHE_STORE='audio';
const TTS_MAX_BYTES=4800;

let ttsUtterance=null;
let ttsPaused=false;
let ttsAudio=null;
let ttsAudioBlob=null;
let ttsMode=null;
let ttsLeccionId=null, ttsSilencioUrl=null;
let ttsGrabada=false;   // lo que suena es el audio grabado (no la voz generada al momento)
let ttsAudiolibro=(()=>{ try{ return localStorage.getItem('mf_audiolibro')!=='0'; }catch(e){ return true; } })();  // por defecto, sigue con la siguiente lección

function ttsToggleAudiolibro(){
  ttsAudiolibro=!ttsAudiolibro;
  try{ localStorage.setItem('mf_audiolibro',ttsAudiolibro?'1':'0'); }catch(e){}
  const btn=document.getElementById('tts-book-btn');
  if(btn) btn.classList.toggle('active',ttsAudiolibro);
  const rot=document.getElementById('tts-label');
  if(rot) rot.textContent=ttsRotuloLeccion();
  toast(ttsAudiolibro?'Seguirá con la siguiente lección hasta el final del libro':'Se detendrá al acabar cada lección');
}

function ttsRotuloLeccion(){ return ttsAudiolibro?'Escuchar el libro seguido':'Escuchar lección'; }

/** ¿Al acabar esta lección empieza otra sola? Con la cola de escucha en marcha, siempre. */
const ttsSeguir=()=>ttsAudiolibro||EscuchaUI.activa();

function ttsLeccionVecina(delta){
  if(!lecActual||!Array.isArray(lecs)) return null;
  if(delta>0&&EscuchaUI.activa()) return EscuchaUI.siguiente(lecActual.id);
  const delLibro=lecs.filter(l=>l.libro_id===lecActual.libro_id).sort((a,b)=>(a.orden||0)-(b.orden||0));
  const idx=delLibro.findIndex(l=>l.id===lecActual.id);
  if(idx<0) return null;
  return delLibro[idx+delta]||null;
}

/** El audio grabado de una lección (de la caché del dispositivo o de la red); null si no lo tiene. */
async function ttsBlobGrabado(lec){
  const g=ttsGrabado(lec);
  if(!g) return null;
  let b=await ttsCacheGet(g.clave);
  if(!b){ b=await ttsFetchGrabado(g); if(b) await ttsCachePut(g.clave,b); }
  return b||null;
}

let ttsSiguiente=null;   // {id, blob}: el audio de la lección que viene, ya descargado para que el cambio no se note
/** Mientras suena una lección, deja descargada la siguiente: así el cambio ocurre en el mismo instante en que acaba. */
function ttsPrecargarSiguiente(){
  if(!ttsSeguir()) return;
  const sig=ttsLeccionVecina(1);
  if(!sig||(ttsSiguiente&&ttsSiguiente.id===sig.id)) return;
  const marca={id:sig.id,blob:null};
  ttsSiguiente=marca;
  ttsBlobGrabado(sig).then(b=>{ marca.blob=b; }).catch(()=>{});
}

/** Sigue con la siguiente lección del libro sin parar: reutiliza el mismo elemento de audio, que el móvil ya dejó sonar
 *  (uno nuevo, creado sin tocar la pantalla, lo bloquearía) y no suelta la sesión multimedia de la pantalla de bloqueo. */
async function ttsAvanzarAudiolibro(){
  const sig=ttsLeccionVecina(1);
  if(!sig){ toast(EscuchaUI.activa()?'Fin de la cola':'Fin del libro'); EscuchaUI.parar(); ttsMediaLimpiar(); return; }
  const a=ttsAudio, g=ttsGrabado(sig);
  const listo=ttsSiguiente&&ttsSiguiente.id===sig.id?ttsSiguiente.blob:null;
  ttsSiguiente=null;
  libroActual=libros.find(l=>l.id===sig.libro_id)||libroActual;
  if(a&&(listo||g)){
    // Primero suena y luego se pinta: con la pantalla apagada, el móvil congela la página si hay un hueco sin sonido.
    lecActual=sig;
    ttsLeccionId=sig.id; ttsMode='cloud'; ttsGrabada=true; ttsAudioBlob=listo; ttsAudio=a;
    ttsPlayCloud(listo||g.url);
    verLeccion(sig.id);
    try{ window.scrollTo(0,0); }catch(e){}
    if(!listo) ttsGuardarBlob(sig);
    return;
  }
  ttsLeccionId=null;                       // verLeccion no debe parar el audio que va a seguir
  verLeccion(sig.id);
  if(!lecActual||lecActual.id!==sig.id) return;
  try{ window.scrollTo(0,0); }catch(e){}
  setTimeout(()=>{ if(lecActual&&lecActual.id===sig.id) ttsTogglePlay(); },120);   // sin audio grabado: voz generada al momento
}

/** Suena directamente de la red: mientras, se guarda entero en el dispositivo (sin conexión, descargar, volver a oírlo). */
function ttsGuardarBlob(lec){
  ttsBlobGrabado(lec).then(b=>{ if(b&&ttsLeccionId===lec.id&&ttsMode==='cloud'){ ttsAudioBlob=b; ttsSincronizarUI(); } }).catch(()=>{});
}

function ttsGetText(){
  if(!lecActual) return '';
  const clean = s => (s||'')
    .replace(/<table[\s\S]*?<\/table>/gi,' ')
    .replace(/<[^>]+>/g,' ')
    .replace(/[#*_`~>|[\]]/g,'')
    .replace(/\s+/g,' ')
    .trim();
  const parts=[];
  const tit=clean(lecActual.titulo);
  if(tit) parts.push(tit+'.');
  const cuerpo=clean(lecActual.cuerpo);
  if(cuerpo) parts.push(cuerpo);
  return parts.join(' ');
}

/* Convert plain text to SSML with natural pauses */
function ttsToSSML(text){
  const safe=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let ssml=safe
    .replace(/Mañana\./g,'<break time="500ms"/>Mañana.')
    .replace(/Cruce\./g,'<break time="500ms"/>Cruce.')
    .replace(/El giro\./g,'<break time="700ms"/>El giro.')
    .replace(/\.\s+/g,'.<break time="450ms"/> ');
  return `<speak>${ssml}</speak>`;
}

/* ── IndexedDB cache ── */
function ttsCacheOpen(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(TTS_CACHE_DB,1);
    req.onupgradeneeded=()=>req.result.createObjectStore(TTS_CACHE_STORE);
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function ttsCacheGet(id){
  try{
    const db=await ttsCacheOpen();
    return new Promise((resolve)=>{
      const tx=db.transaction(TTS_CACHE_STORE,'readonly');
      const req=tx.objectStore(TTS_CACHE_STORE).get(id);
      req.onsuccess=()=>resolve(req.result||null);
      req.onerror=()=>resolve(null);
    });
  }catch(_){return null;}
}
async function ttsCachePut(id,blob){
  try{
    const db=await ttsCacheOpen();
    const tx=db.transaction(TTS_CACHE_STORE,'readwrite');
    tx.objectStore(TTS_CACHE_STORE).put(blob,id);
  }catch(_){}
}

/* ── Text chunking (Google TTS limit ~5000 bytes per request) ── */
function ttsChunkText(text){
  const enc=new TextEncoder();
  if(enc.encode(text).length<=TTS_MAX_BYTES) return [text];
  const sentences=text.split(/(?<=[.!?])\s+/);
  const chunks=[];
  let current='';
  for(const s of sentences){
    const candidate=current?current+' '+s:s;
    if(enc.encode(candidate).length>TTS_MAX_BYTES){
      if(current) chunks.push(current);
      current=s;
    }else{
      current=candidate;
    }
  }
  if(current) chunks.push(current);
  return chunks;
}

/* ── Google Cloud TTS API call ── */
async function ttsCallGoogle(text){
  const chunks=ttsChunkText(text);
  const audioParts=[];
  for(const chunk of chunks){
    const resp=await fetch(`${GCLOUD_TTS_URL}?key=${GCLOUD_TTS_KEY}`,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        input:{ssml:ttsToSSML(chunk)},
        voice:{languageCode:'es-ES',name:'es-ES-Journey-D'},
        audioConfig:{audioEncoding:'MP3',speakingRate:0.95,pitch:-1.0}
      })
    });
    if(!resp.ok) throw new Error(`Google TTS ${resp.status}`);
    const data=await resp.json();
    const raw=atob(data.audioContent);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    audioParts.push(bytes);
  }
  const totalLen=audioParts.reduce((s,p)=>s+p.length,0);
  const result=new Uint8Array(totalLen);
  let offset=0;
  for(const part of audioParts){result.set(part,offset);offset+=part.length;}
  return new Blob([result],{type:'audio/mpeg'});
}

/* ── UI update ── */
function ttsUpdateUI(state){
  const playBtn=document.getElementById('tts-play-btn');
  const stopBtn=document.getElementById('tts-stop-btn');
  const dlBtn=document.getElementById('tts-download-btn');
  const status=document.getElementById('tts-status');
  const engine=document.getElementById('tts-engine');
  if(!playBtn) return;

  const showDl=ttsMode==='cloud'&&ttsAudioBlob;

  if(state==='loading'){
    playBtn.innerHTML='<svg viewBox="0 0 24 24" class="tts-spin"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="31 31"/></svg>';
    playBtn.disabled=true;
    stopBtn.style.display='none';
    dlBtn.style.display='none';
    status.textContent='Generando audio…';
    if(engine) engine.textContent='';
  } else if(state==='playing'){
    playBtn.innerHTML='<svg viewBox="0 0 24 24"><rect x="5" y="4" width="4" height="16" rx="1"/><rect x="15" y="4" width="4" height="16" rx="1"/></svg>';
    playBtn.title='Pausar';
    playBtn.disabled=false;
    stopBtn.style.display='flex';
    dlBtn.style.display=showDl?'flex':'none';
    status.textContent='Reproduciendo…';
    if(engine) engine.textContent=ttsMode==='cloud'?(ttsGrabada?'Audio grabado':'Google Cloud')+' · sigue con la pantalla apagada':'Voz del navegador · se detiene al apagar la pantalla';
  } else if(state==='paused'){
    playBtn.innerHTML='<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>';
    playBtn.title='Reanudar';
    playBtn.disabled=false;
    stopBtn.style.display='flex';
    dlBtn.style.display=showDl?'flex':'none';
    status.textContent='En pausa';
  } else {
    playBtn.innerHTML='<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>';
    playBtn.title='Reproducir';
    playBtn.disabled=false;
    stopBtn.style.display='none';
    dlBtn.style.display='none';
    status.textContent='';
    if(engine) engine.textContent=ttsRotuloGrabado();
    ttsPaused=false;
  }
}

/** El audio grabado con la voz de los vídeos (datos/audios.json), si la lección lo tiene y sigue diciendo lo que el texto. */
function ttsGrabado(lec){
  return typeof AudioLeccion!=='undefined'&&AudioLeccion.grabado?AudioLeccion.grabado(audiosIdx,lec):null;
}
/** «Audio grabado · 3 min» mientras no suena nada, para saber qué se va a oír. Vacío si la lección no lo tiene. */
function ttsRotuloGrabado(){
  const g=lecActual?ttsGrabado(lecActual):null;
  if(!g) return '';
  const d=typeof VideoLeccion!=='undefined'?VideoLeccion.duracion(g.s):'';
  return 'Audio grabado'+(d?' · '+d:'');
}
async function ttsFetchGrabado(g){
  try{
    const r=await fetch(g.url);
    if(!r.ok) return null;
    const b=await r.blob();
    return b&&b.size>1000?b:null;
  }catch(e){ return null; }
}
async function ttsFetchPreGenerated(id){
  try{
    const r=await fetch(`${AUDIO_BUCKET_URL}/${id}.mp3`);
    if(!r.ok) return null;
    const b=await r.blob();
    return b&&b.size>1000?b:null;
  }catch(e){ return null; }
}

/* ── Main toggle ── */
async function ttsTogglePlay(){
  if(ttsMode==='cloud'&&ttsAudio){
    if(!ttsAudio.paused&&!ttsAudio.ended){ttsAudio.pause();ttsUpdateUI('paused');return;}
    if(ttsAudio.paused&&!ttsAudio.ended){ttsAudio.play();ttsUpdateUI('playing');return;}
  }
  if(ttsMode==='webspeech'){
    const synth=window.speechSynthesis;
    if(synth.speaking&&!ttsPaused){synth.pause();ttsPaused=true;ttsUpdateUI('paused');return;}
    if(ttsPaused){synth.resume();ttsPaused=false;ttsUpdateUI('playing');return;}
  }

  const text=ttsGetText();
  if(!text){toast('No hay contenido para leer');return;}

  ttsStop();
  ttsDesbloquear();                 // el primer play() debe ocurrir dentro del toque; el audio llega varios segundos después
  ttsLeccionId=lecActual.id;
  const idInicio=lecActual.id;
  ttsUpdateUI('loading');

  try{
    const grabado=ttsGrabado(lecActual);
    let blob=null;
    ttsGrabada=false;
    if(grabado){
      blob=await ttsCacheGet(grabado.clave);
      ttsGrabada=true;
      if(!blob){                             // no espera a bajarlo entero: suena enseguida, aunque se bloquee el móvil nada más tocar
        if(ttsLeccionId!==idInicio) return;
        ttsAudioBlob=null; ttsMode='cloud';
        ttsPlayCloud(grabado.url);
        ttsGuardarBlob(lecActual);
        return;
      }
    }
    const cacheId=lecActual.id+'-v5';
    if(!blob) blob=await ttsCacheGet(cacheId);
    if(!blob){
      blob=await ttsFetchPreGenerated(lecActual.id);
      if(!blob) blob=await ttsCallGoogle(text);
      await ttsCachePut(cacheId,blob);
    }
    if(ttsLeccionId!==idInicio) return;      // mientras se generaba, cambiaste de lección o paraste: no suena nada
    ttsAudioBlob=blob;
    ttsMode='cloud';
    ttsPlayCloud(blob);
  }catch(e){
    console.warn('Google TTS failed, fallback to Web Speech:',e.message);
    if(ttsLeccionId!==idInicio) return;
    ttsPlayWebSpeech(text);
  }
}

/** Crea el elemento de audio dentro del gesto del usuario y lo «abre» con un silencio mínimo (iOS/Safari lo exigen). */
function ttsDesbloquear(){
  try{
    if(!ttsSilencioUrl&&typeof AudioLeccion!=='undefined') ttsSilencioUrl=URL.createObjectURL(new Blob([AudioLeccion.silencioWav(0.1)],{type:'audio/wav'}));
    const a=new Audio();
    if(ttsSilencioUrl) a.src=ttsSilencioUrl;
    ttsAudio=a;
    const p=a.play(); if(p&&p.catch) p.catch(()=>{});
  }catch(e){ ttsAudio=null; }
}

/* ── Pantalla de bloqueo / pantalla apagada: la sesión multimedia mantiene el audio y da los controles ── */
function ttsMediaSession(){
  if(!('mediaSession' in navigator)||typeof MediaMetadata==='undefined'||typeof AudioLeccion==='undefined') return;
  try{
    const libro=lecActual?libros.find(l=>l.id===lecActual.libro_id):null;
    const ic=(f,t)=>({src:new URL(f,location.href).href,sizes:t});
    navigator.mediaSession.metadata=new MediaMetadata(AudioLeccion.metadata(lecActual,libro,[ic('icon-192.png','192x192'),ic('icon-512.png','512x512')]));
    const ms=navigator.mediaSession;
    const set=(k,f)=>{ try{ ms.setActionHandler(k,f); }catch(e){} };
    set('play',()=>{ if(ttsAudio&&ttsAudio.paused) ttsAudio.play().catch(()=>{}); });
    set('pause',()=>{ if(ttsAudio&&!ttsAudio.paused) ttsAudio.pause(); });
    set('stop',()=>ttsStop());
    set('nexttrack',ttsSeguir()?()=>ttsAvanzarAudiolibro():null);
    set('seekbackward',d=>{ if(ttsAudio) ttsAudio.currentTime=AudioLeccion.saltar(ttsAudio.currentTime,ttsAudio.duration,-((d&&d.seekOffset)||AudioLeccion.SALTO_S)); });
    set('seekforward',d=>{ if(ttsAudio) ttsAudio.currentTime=AudioLeccion.saltar(ttsAudio.currentTime,ttsAudio.duration,(d&&d.seekOffset)||AudioLeccion.SALTO_S); });
    set('seekto',d=>{ if(ttsAudio&&d&&isFinite(d.seekTime)) ttsAudio.currentTime=AudioLeccion.saltar(0,ttsAudio.duration,d.seekTime); });
  }catch(e){ console.warn('mediaSession:',e.message||e); }
}
function ttsMediaEstado(estado){
  if(!('mediaSession' in navigator)) return;
  try{
    navigator.mediaSession.playbackState=estado;
    if(ttsAudio&&typeof AudioLeccion!=='undefined'&&navigator.mediaSession.setPositionState){
      const pos=AudioLeccion.posicion(ttsAudio.duration,ttsAudio.currentTime,ttsAudio.playbackRate);
      if(pos) navigator.mediaSession.setPositionState(pos);
    }
  }catch(e){}
}
function ttsMediaLimpiar(){
  if(!('mediaSession' in navigator)) return;
  try{
    navigator.mediaSession.playbackState='none';
    navigator.mediaSession.metadata=null;
    ['play','pause','stop','seekbackward','seekforward','seekto','nexttrack'].forEach(k=>{ try{ navigator.mediaSession.setActionHandler(k,null); }catch(e){} });
  }catch(e){}
}

let ttsUrlBlob=null;
/** `fuente`: el audio ya descargado (Blob) o su dirección, para que suene mientras se descarga. */
function ttsPlayCloud(fuente){
  const deRed=typeof fuente==='string';
  if(ttsUrlBlob){ URL.revokeObjectURL(ttsUrlBlob); ttsUrlBlob=null; }
  const url=deRed?fuente:(ttsUrlBlob=URL.createObjectURL(fuente));
  const a=ttsAudio||new Audio();
  a.src=url;
  ttsAudio=a;
  let ultimaPos=0;
  const idAudio=ttsLeccionId;
  a.onplay=()=>{ if(Ambiente.bed) Ambiente.bed(0.2); ttsUpdateUI('playing'); ttsMediaEstado('playing'); };
  a.onpause=()=>{ EscuchaUI.guardar(); if(!a.ended){ if(Ambiente.bed) Ambiente.bed(1); ttsUpdateUI('paused'); ttsMediaEstado('paused'); } };
  a.onended=()=>{ if(Ambiente.bed) Ambiente.bed(1); ttsUpdateUI('idle'); if(EscuchaUI.fin(idAudio,a.duration)&&ttsSeguir()) ttsAvanzarAudiolibro(); else ttsMediaLimpiar(); };
  a.onloadedmetadata=()=>{ EscuchaUI.reanudar(idAudio,a); ttsMediaEstado(a.paused?'paused':'playing'); };
  a.ontimeupdate=()=>{ EscuchaUI.tiempo(idAudio,a); const t=Date.now(); if(t-ultimaPos>5000){ ultimaPos=t; ttsMediaEstado(a.paused?'paused':'playing'); } };
  a.onerror=async()=>{
    if(deRed){                               // falló la red: quizá está guardado en el dispositivo
      const lec=lecs.find(l=>l.id===idAudio), b=lec?await ttsBlobGrabado(lec).catch(()=>null):null;
      if(ttsLeccionId!==idAudio||ttsAudio!==a) return;
      if(b){ ttsAudioBlob=b; ttsPlayCloud(b); return; }
      ttsGrabada=false;
    }
    toast('Error de audio, usando voz del navegador');
    ttsPlayWebSpeech(ttsGetText());
  };
  ttsMediaSession();
  a.play().catch(e=>{
    if(ttsAudio!==a||ttsLeccionId!==idAudio||!e||e.name!=='NotAllowedError') return;   // cambio de audio, o error que ya atiende onerror
    if(document.hidden){ ttsUpdateUI('paused'); ttsMediaEstado('paused'); }           // bloqueado: queda en pausa, con el botón de la pantalla de bloqueo
    else ttsPlayWebSpeech(ttsGetText());
  });
  ttsPrecargarSiguiente();
}

/** Tras repintar la lección: que el reproductor refleje lo que de verdad está sonando. */
function ttsSincronizarUI(){
  if(!document.getElementById('tts-player')) return;
  if(ttsLeccionId&&lecActual&&ttsLeccionId===lecActual.id){
    if(ttsMode==='cloud'&&ttsAudio&&ttsAudio.src&&!ttsAudio.ended) ttsUpdateUI(ttsAudio.paused?'paused':'playing');
    else if(ttsMode==='webspeech'&&window.speechSynthesis&&window.speechSynthesis.speaking) ttsUpdateUI(ttsPaused?'paused':'playing');
  }
}

function ttsPlayWebSpeech(text){
  ttsMode='webspeech';
  ttsAudioBlob=null;
  const synth=window.speechSynthesis;
  if(!synth){toast('Tu navegador no soporta síntesis de voz');ttsUpdateUI('idle');return;}

  synth.cancel();
  ttsUtterance=new SpeechSynthesisUtterance(text);
  ttsUtterance.lang='es-ES';
  ttsUtterance.rate=1;
  ttsUtterance.pitch=1;

  const voices=synth.getVoices();
  const esVoice=voices.find(v=>v.lang==='es-ES')||voices.find(v=>v.lang.startsWith('es'));
  if(esVoice) ttsUtterance.voice=esVoice;

  ttsUtterance.onstart=()=>{ if(Ambiente.bed) Ambiente.bed(0.2); ttsUpdateUI('playing'); };
  ttsUtterance.onend=()=>{ if(Ambiente.bed) Ambiente.bed(1); ttsUpdateUI('idle'); if(EscuchaUI.fin(null)&&ttsSeguir()) ttsAvanzarAudiolibro(); };
  ttsUtterance.onerror=()=>ttsUpdateUI('idle');
  ttsUtterance.onpause=()=>ttsUpdateUI('paused');
  ttsUtterance.onresume=()=>ttsUpdateUI('playing');

  synth.speak(ttsUtterance);
}

function ttsStop(){
  if(Ambiente.bed) Ambiente.bed(1);
  ttsMediaLimpiar();
  ttsLeccionId=null;
  if(ttsAudio){
    const a=ttsAudio; ttsAudio=null;
    a.onplay=a.onpause=a.onended=a.onerror=a.ontimeupdate=a.onloadedmetadata=null;   // que su «pausa» tardía no repinte el reproductor
    a.pause(); try{a.currentTime=0;}catch(e){}
  }
  const synth=window.speechSynthesis;
  if(synth){synth.cancel();}
  ttsUtterance=null;
  ttsPaused=false;
  ttsMode=null;
  ttsAudioBlob=null;
  ttsUpdateUI('idle');
}

function ttsDownload(){
  if(!ttsAudioBlob)return;
  const url=URL.createObjectURL(ttsAudioBlob);
  const a=document.createElement('a');
  a.href=url;
  const titulo=(lecActual?.titulo||'leccion').replace(/[^a-zA-Z0-9áéíóúñ ]/g,'').replace(/\s+/g,'-').toLowerCase();
  a.download=`${titulo}.mp3`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ═══════════════════════════════════════════
   REPASO DESDE LO LEÍDO — solo entra lo que has leído
═══════════════════════════════════════════ */
async function tarjetasDeLecciones(ids, repartirDias=0){
  const items = ids.map(id => lecs.find(l=>l.id===id)).filter(Boolean).map(lec => ({
    leccion_id: lec.id,
    preguntas: Didactica.preguntasParaLeccion(lec, preg, 3).map(p=>p.id)
  }));
  if (!items.length) return 0;
  return srsRPC('repaso_desde_lecciones', { p_usuario: SRS_USER, p_items: items, p_repartir_dias: repartirDias });
}
// Una vez: las lecciones ya leídas despiertan sus tarjetas, repartidas en dos semanas.
const WAKE_K = 'scs2_srs_wake_v1';
/** SVG antiguo de una lección sin otra figura: se pide solo al abrirla y se repinta si sigue abierta. */
async function cargarSvgPendiente(lec){
  try{
    const r=await sb(`lecciones?select=imagen_principal&id=eq.${lec.id}`);
    lec._svgPendiente=false;
    if(r && r[0] && r[0].imagen_principal){
      lec.imagen_principal=r[0].imagen_principal;
      const cont=document.getElementById('leccion-contenido');
      if(lecActual && lecActual.id===lec.id && cont && !cont.querySelector('.lec-img-wrap')){
        const w=document.createElement('div'); w.className='lec-img-wrap';
        const img=document.createElement('img'); img.src=lec.imagen_principal; img.alt=lec.titulo||''; img.referrerPolicy='no-referrer';
        img.onclick=()=>abrirZoomImagen(img); img.onerror=()=>{ w.style.display='none'; };
        w.appendChild(img); cont.prepend(w);
      }
    }
  }catch(e){}
}

async function despertarLeidasUnaVez(){
  if (LS.get(WAKE_K, false)) return;
  const ids = [...completadasSet()];
  if (!ids.length) { LS.set(WAKE_K, true); return; }
  try { await tarjetasDeLecciones(ids, 13); LS.set(WAKE_K, true); }
  catch(e) { console.warn('Repaso: falta la migración repaso_desde_lecciones', e); }
}

/* ═══════════════════════════════════════════
   MARCAR COMPLETADA
═══════════════════════════════════════════ */
async function marcarCompletada(id, opts={}){
  if (opts.auto && completadasSet().has(id)) return;
  if (typeof lecturaTerminada==='function') lecturaTerminada(id);
  try{
    await sb('progreso',{method:'POST',body:JSON.stringify({tipo:'leccion',item_id:id,resultado:'correcta',fecha:new Date().toISOString()})});
    prog.push({tipo:'leccion',item_id:id,resultado:'correcta',fecha:new Date().toISOString()});
    setNocheCerrada(id);
    marcarDiaEstudiado();
    tarjetasDeLecciones([id]).catch(e=>console.warn('Repaso:', e));
    if (typeof track==='function') track('leccion_leida',{origen:opts.auto?'auto':(opts.sinNavegar?'sesion':'folio')});
    if (opts.auto) avisoLeidaAuto(id);
    else if (!opts.sinNavegar) toast('✓ Lección completada');
    renderStats(); renderAtril();
    if (TerminarUI.alMarcar(id, opts)) return;
    if (!opts.sinNavegar && !opts.auto && !document.body.classList.contains('noche')) verLeccion(id);
  }catch(e){
    // En automático un fallo (sin red) no molesta: el botón sigue disponible.
    if (opts.auto) console.warn('Lectura automática:', e); else toast('Error: '+e.message);
  }
}

/** Relectura: mismos criterios que la lectura automática (tiempo a la vista y llegar al final).
 *  Se guarda en `progreso` con tipo «relectura» (no altera las lecciones leídas) y como mucho una por lección y día.
 *  Alimenta «Tu estudio»: el libro que más relees es el que más tiempo suma. */
async function registrarRelectura(id){
  const hoy=Dia.hoy();
  if(prog.some(p=>p.tipo==='relectura' && p.item_id===id && Dia.logico(p.fecha)===hoy)) return;
  const fila={tipo:'relectura',item_id:id,resultado:'correcta',fecha:new Date().toISOString()};
  try{ await sb('progreso',{method:'POST',body:JSON.stringify(fila)}); prog.push(fila); marcarDiaEstudiado(); }
  catch(e){ console.warn('Relectura:', e); }
}

/* ═══════════════════════════════════════════
   LECTURA AUTOMÁTICA
   Una lección cuenta como leída, sin pulsar el botón, cuando ha estado a la vista el tiempo
   razonable y se ha llegado al final del texto (lib/leida.js). El botón sigue ahí por si se prefiere.
═══════════════════════════════════════════ */
let lecAuto=null;
function detenerLecturaAuto(){ if(lecAuto){ clearInterval(lecAuto.t); lecAuto=null; } }
function iniciarLecturaAuto(id){
  detenerLecturaAuto();
  if(typeof LeidaAuto==='undefined' || modoCarta()) return;
  const releyendo=completadasSet().has(id);   // ya leída: si se lee de nuevo entera, queda como relectura
  const st={id,seg:0,t:null};
  lecAuto=st;
  const minutos=Didactica.minutosLectura(lecActual);
  st.t=setInterval(()=>{
    const vista=document.getElementById('view-leccion');
    // Dejó la lección (otra vista u otra lección): se para solo.
    if(!lecActual || lecActual.id!==id || !vista || !vista.classList.contains('active')){
      clearInterval(st.t); if(lecAuto===st) lecAuto=null; return;
    }
    if(document.hidden) return;                    // pestaña en segundo plano: no cuenta
    st.seg++;
    const bloques=document.querySelectorAll('#leccion-contenido .lec-body, #leccion-contenido .aplic-box, #leccion-contenido .con-box, #leccion-contenido .auto-box');
    const bottoms=Array.from(bloques,e=>e.getBoundingClientRect().bottom);
    if(LeidaAuto.haLeido({minutos,segundos:st.seg,bottoms,altoVentana:window.innerHeight})){
      clearInterval(st.t); if(lecAuto===st) lecAuto=null;
      if(releyendo) registrarRelectura(id); else marcarCompletada(id,{auto:true});
    }
  },1000);
}
/** Sin recargar la lección (se perdería el sitio donde se lee): avisa y cambia el botón y las marcas. */
function avisoLeidaAuto(id){
  if(!lecActual || lecActual.id!==id) return;
  toast('✓ Lección leída');
  const b=document.getElementById('btn-marcar-leida');
  if(b){ b.textContent='Leída'; b.disabled=true; b.classList.add('done-mark'); b.removeAttribute('onclick'); }
  const meta=document.querySelector('#leccion-contenido .lec-meta-header');
  if(meta && !meta.querySelector('.lec-done')){
    const sp=document.createElement('span'); sp.className='lec-done'; sp.textContent='Completada'; meta.appendChild(sp);
  }
  document.querySelector('#leccion-contenido .lec-paso.on')?.classList.add('done');
}

/* ═══════════════════════════════════════════
   PDF
═══════════════════════════════════════════ */
function abrirPdfModal(){
  const sub=document.getElementById('pdf-libro-sub');
  if(sub&&libroActual){
    const n=lecs.filter(l=>l.libro_id===libroActual.id).length;
    sub.textContent=`${libroActual.titulo} — ${n} lecciones`;
  }
  document.getElementById('pdf-modal').classList.remove('hidden');
}
function closePdfModal(){document.getElementById('pdf-modal').classList.add('hidden');}

/* ── PDF PREMIUM ENGINE ── */
const PDF_C={bg:[13,17,23],card:[22,27,34],blue:[88,166,255],green:[35,134,54],gold:[255,215,0],red:[255,107,107],purple:[179,146,240],text:[230,237,243],muted:[110,118,129],secondary:[139,148,158],border:[48,54,61]};
const PDF_ML=22,PDF_MR=22,PDF_MT=26,PDF_MB=22,PDF_PW=210,PDF_PH=297,PDF_CW=210-22-22;

function pdfDrawChrome(doc,meta,pn){
  doc.setFillColor(...PDF_C.bg);doc.rect(0,0,PDF_PW,PDF_PH,'F');
  doc.setFillColor(...PDF_C.blue);doc.rect(0,0,3,PDF_PH,'F');
  doc.setDrawColor(...PDF_C.border);doc.setLineWidth(0.15);
  doc.line(PDF_ML,18,PDF_PW-PDF_MR,18);
  doc.line(PDF_ML,PDF_PH-15,PDF_PW-PDF_MR,PDF_PH-15);
  doc.setFont('helvetica','normal');doc.setFontSize(6.5);doc.setTextColor(...PDF_C.muted);
  doc.text(`${meta.libro}  —  ${meta.autor}`,PDF_ML,14);
  doc.text(meta.eje||'',PDF_PW-PDF_MR,14,{align:'right'});
  doc.text('Mente fría',PDF_ML,PDF_PH-8);
  doc.setFillColor(...PDF_C.gold);doc.circle(PDF_PW/2,PDF_PH-7.5,0.8,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(7);doc.setTextColor(...PDF_C.blue);
  doc.text(String(pn),PDF_PW-PDF_MR,PDF_PH-8,{align:'right'});
}

function pdfCheckPage(doc,y,need,meta,pc){
  if(y+need>PDF_PH-PDF_MB){doc.addPage();pc.n++;pdfDrawChrome(doc,meta,pc.n);return PDF_MT;}
  return y;
}

function pdfDrawBody(doc,y,text,meta,pc){
  const paras=(text||'').replace(/\*\*(.+?)\*\*/g,'$1').replace(/\*(.+?)\*/g,'$1').replace(/`(.+?)`/g,'$1').split(/\n\n|\r\n\r\n/);
  doc.setFont('helvetica','normal');doc.setFontSize(10);
  for(const p of paras){
    const t=p.trim();if(!t)continue;
    const lines=doc.splitTextToSize(t,PDF_CW);
    for(const line of lines){
      y=pdfCheckPage(doc,y,5.5,meta,pc);
      doc.setTextColor(...PDF_C.text);doc.text(line,PDF_ML,y);y+=5.5;
    }
    y+=2.5;
  }
  return y;
}

function pdfDrawQuote(doc,y,q,meta,pc){
  if(!q||!q.trim())return y;
  const qW=PDF_CW-36;
  doc.setFont('helvetica','italic');doc.setFontSize(10.5);
  const lines=doc.splitTextToSize(q,qW);   // idea memorable (paráfrasis de la app, no cita literal): sin comillas
  const bh=lines.length*5.5+12;
  y=pdfCheckPage(doc,y,bh,meta,pc);
  const cx=PDF_PW/2;
  doc.setDrawColor(...PDF_C.gold);doc.setLineWidth(0.2);
  doc.line(cx-25,y,cx+25,y);y+=5;
  doc.setTextColor(...PDF_C.gold);
  for(const l of lines){doc.text(l,cx,y,{align:'center'});y+=5.5;}
  y+=1;doc.line(cx-25,y,cx+25,y);y+=5;
  return y;
}

function pdfDrawCard(doc,y,label,lc,body,meta,pc){
  const barW=2.5,padL=6,padR=4,padTB=4,innerW=PDF_CW-barW-padL-padR;
  doc.setFont('helvetica','normal');doc.setFontSize(9);
  const bodyLines=doc.splitTextToSize((body||'').replace(/\*\*(.+?)\*\*/g,'$1').replace(/\*(.+?)\*/g,'$1'),innerW);
  const cardH=padTB+5+2+bodyLines.length*4.2+padTB;
  y=pdfCheckPage(doc,y,cardH+4,meta,pc);
  const cx=PDF_ML;
  doc.setFillColor(...PDF_C.card);doc.roundedRect(cx,y,PDF_CW,cardH,1.5,1.5,'F');
  doc.setFillColor(...lc);doc.rect(cx,y,barW,cardH,'F');
  doc.setDrawColor(...PDF_C.border);doc.setLineWidth(0.1);doc.roundedRect(cx,y,PDF_CW,cardH,1.5,1.5,'S');
  let ty=y+padTB+3.5;const tx=cx+barW+padL;
  doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.setTextColor(...lc);
  doc.text(label,tx,ty);ty+=7;
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...PDF_C.text);
  for(const l of bodyLines){doc.text(l,tx,ty);ty+=4.2;}
  return y+cardH+4;
}

function pdfDrawCover(doc,meta){
  doc.setFillColor(...PDF_C.bg);doc.rect(0,0,PDF_PW,PDF_PH,'F');
  doc.setFillColor(...PDF_C.blue);doc.rect(0,0,3,PDF_PH,'F');
  doc.setFillColor(...PDF_C.gold);doc.rect(PDF_ML,70,PDF_CW,0.5,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(28);doc.setTextColor(...PDF_C.blue);
  const tl=doc.splitTextToSize(meta.libro,PDF_CW);let ty=95;
  for(const l of tl){doc.text(l,PDF_ML,ty);ty+=12;}
  doc.setFont('helvetica','normal');doc.setFontSize(14);doc.setTextColor(...PDF_C.secondary);
  doc.text(meta.autor,PDF_ML,ty+5);ty+=18;
  doc.setFontSize(10);doc.setTextColor(...PDF_C.muted);
  doc.text(`Eje: ${meta.eje||''}`,PDF_ML,ty);
  if(meta.n){ty+=8;doc.text(`${meta.n} lecciones`,PDF_ML,ty);}
  doc.setFillColor(...PDF_C.gold);doc.rect(PDF_ML,PDF_PH-70,PDF_CW,0.5,'F');
  doc.setFontSize(9);doc.setTextColor(...PDF_C.muted);
  doc.text('Mente fría',PDF_ML,PDF_PH-55);
  doc.setFontSize(7.5);
  doc.text(`Exportado: ${new Date().toLocaleDateString('es-ES',{year:'numeric',month:'long'})}`,PDF_ML,PDF_PH-48);
}

function pdfRenderLesson(doc,lec,meta,pc,lessonNum,totalLessons){
  let y=PDF_MT;
  if(lessonNum!=null){
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(...PDF_C.bg);
    doc.setFillColor(...PDF_C.blue);doc.roundedRect(PDF_ML,y-3.5,20,6,1.5,1.5,'F');
    doc.text(`${lessonNum} / ${totalLessons}`,PDF_ML+10,y,{align:'center'});y+=7;
  } else {
    doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...PDF_C.secondary);
    doc.text(`${meta.libro}  |  ${meta.autor}`,PDF_ML,y);y+=8;
  }
  doc.setFont('helvetica','bold');doc.setFontSize(17);doc.setTextColor(...PDF_C.blue);
  const tl=doc.splitTextToSize(lec.titulo,PDF_CW);
  for(const l of tl){y=pdfCheckPage(doc,y,8,meta,pc);doc.text(l,PDF_ML,y);y+=8;}
  y+=1;doc.setFont('helvetica','italic');doc.setFontSize(8.5);doc.setTextColor(...PDF_C.muted);
  doc.text(`Eje: ${meta.eje||''}`,PDF_ML,y);y+=5;
  doc.setDrawColor(...PDF_C.border);doc.setLineWidth(0.15);doc.line(PDF_ML,y,PDF_PW-PDF_MR,y);y+=6;
  y=pdfDrawBody(doc,y,lec.cuerpo,meta,pc);y+=2;
  y=pdfDrawQuote(doc,y,lec.cita_memorable,meta,pc);
  if(lec.aplicacion_practica&&lec.aplicacion_practica.trim())
    y=pdfDrawCard(doc,y,'APLICACIÓN PRÁCTICA',PDF_C.green,lec.aplicacion_practica,meta,pc);
  if(lec.conexion_cruzada&&lec.conexion_cruzada.trim())
    y=pdfDrawCard(doc,y,'CONEXIÓN CRUZADA',PDF_C.blue,lec.conexion_cruzada,meta,pc);
  if(lec.autocorreccion&&lec.autocorreccion.trim())
    y=pdfDrawCard(doc,y,'EL MATIZ',PDF_C.red,lec.autocorreccion,meta,pc);
  const nota=getNotas(lec.id);
  if(nota)y=pdfDrawCard(doc,y,'MIS NOTAS',PDF_C.green,nota,meta,pc);
  return y;
}

function exportarPDFLeccion(){
  const lec=lecActual;if(!lec)return;
  try{
    const{jsPDF}=window.jspdf;
    const doc=new jsPDF({unit:'mm',format:'a4'});
    const meta={libro:libroActual?.titulo||'',autor:libroActual?.autor||'',eje:libroActual?.eje||''};
    const pc={n:1};
    pdfDrawChrome(doc,meta,1);
    pdfRenderLesson(doc,lec,meta,pc,null,null);
    doc.save(`SCS_${lec.titulo.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ ]/g,'').replace(/ +/g,'_').substring(0,50)}.pdf`);
    toast('PDF generado');
  }catch(e){toast('Error PDF: '+e.message);}
}

function exportarPDFLibro(){
  if(!libroActual){toast('Sin libro activo');return;}
  const lecsLib=lecs.filter(l=>l.libro_id===libroActual.id).sort((a,b)=>a.orden-b.orden);
  if(!lecsLib.length){toast('Sin lecciones');return;}
  try{
    const{jsPDF}=window.jspdf;
    const doc=new jsPDF({unit:'mm',format:'a4'});
    const meta={libro:libroActual.titulo,autor:libroActual.autor,eje:libroActual.eje||'',n:lecsLib.length};
    pdfDrawCover(doc,meta);
    const pc={n:1};
    lecsLib.forEach((lec,i)=>{
      doc.addPage();pc.n++;pdfDrawChrome(doc,meta,pc.n);
      pdfRenderLesson(doc,lec,meta,pc,i+1,lecsLib.length);
    });
    doc.save(`SCS_${libroActual.titulo.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ ]/g,'').replace(/ +/g,'_')}_completo.pdf`);
    toast(`PDF completo generado (${lecsLib.length} lecciones)`);
  }catch(e){toast('Error PDF: '+e.message);}
}

/* ═══════════════════════════════════════════
   CITAS
═══════════════════════════════════════════ */
async function verQuotes(){
  showView('quotes');
  const cont=document.getElementById('quotes-container');
  cont.innerHTML=`<div class="quotes-loading"><div class="quotes-loading-ring"></div><span>Cargando ideas...</span></div>`;
  try{
    const citasData=await sb('lecciones?select=id,titulo,libro_id,cita_memorable&cita_memorable=not.is.null&cita_memorable=neq.&activa=eq.true&order=libro_id.asc');
    if(!citasData||!citasData.length){
      cont.innerHTML=`<div class="quotes-empty"><span class="quotes-empty-ico">💬</span><p>Aún no hay ideas memorables en la base de datos.</p></div>`;
      return;
    }
    const favQ=favQuotes();
    const libroMap={};
    libros.forEach(l=>{libroMap[l.id]=l;});
    cont.innerHTML=`<div class="quotes-meta">${citasData.length} idea${citasData.length!==1?'s':''} en el corpus</div>`+
      citasData.map(lec=>{
        const libro=libroMap[lec.libro_id];
        const key=`cita-${lec.id}`;
        const on=favQ.includes(key);
        return `<div class="quote-card">
          <div class="quote-text">${esc(lec.cita_memorable)}</div>
          <div class="quote-attr">
            ${lec.titulo?`<span class="quote-attr-lec">${esc(lec.titulo)}</span>`:''}
            ${libro?`<span class="quote-attr-autor">${esc(libro.autor)} — ${esc(libro.titulo)}</span>`:''}
          </div>
          <button class="quote-fav-btn ${on?'on':''}" onclick="toggleFavQuote('${key}',this)">${on?'★':'☆'}</button>
        </div>`;
      }).join('');
  }catch(e){
    cont.innerHTML=`<div class="quotes-empty"><span class="quotes-empty-ico">⚠️</span><p>Error: ${esc(e.message)}</p></div>`;
  }
}

/* ═══════════════════════════════════════════
   FAVORITOS
═══════════════════════════════════════════ */
function renderFavoritos(){
  const fLib=favLibros(); const fLec=favLecs();
  const comp=completadasSet();
  const lCont=document.getElementById('fav-libros-cont');
  const lLbl=document.getElementById('fav-libros-lbl');
  lLbl.textContent=`Libros (${fLib.length})`;
  lCont.innerHTML=fLib.length
    ?fLib.map(id=>{
        const l=libros.find(x=>x.id===id);if(!l)return'';
        const lecsL=lecs.filter(x=>x.libro_id===id);
        const done=lecsL.filter(x=>comp.has(x.id)).length;
        const pct=lecsL.length?Math.round(done/lecsL.length*100):0;
        return `<div class="lec-item" onclick="verLibro('${id}')">
          <div class="lec-left"><div class="lec-title">${esc(l.titulo)}</div>
          <div class="lec-meta"><span class="lec-num">${esc(l.autor)}</span></div></div>
          <div class="lec-right">
            <span class="eje-tag ${ejeClass(l.eje)}">${esc(l.eje||'—')}</span>
            <span style="font-size:0.63rem;color:var(--text3);font-family:var(--font-mono)">${pct}%</span>
            <button class="fav-btn on" onclick="event.stopPropagation();toggleFavLib('${id}',this);renderFavoritos()">★</button>
          </div>
        </div>`;
      }).join('')
    :`<div class="fav-empty"><span class="fav-empty-ico">📚</span>Sin libros favoritos</div>`;
  const eCont=document.getElementById('fav-lecs-cont');
  const eLbl=document.getElementById('fav-lecs-lbl');
  eLbl.textContent=`Lecciones (${fLec.length})`;
  eCont.innerHTML=fLec.length
    ?fLec.map(id=>{
        const l=lecs.find(x=>x.id===id);if(!l)return'';
        const libro=libros.find(x=>x.id===l.libro_id);
        const done=comp.has(l.id);
        return `<div class="lec-item ${done?'done':''}" onclick="verLeccion('${id}','favoritos')">
          <div class="lec-left"><div class="lec-title">${esc(l.titulo)}</div>
          <div class="lec-meta"><span class="lec-num">${esc(libro?.titulo||'—')}</span></div></div>
          <div class="lec-right">
            <button class="fav-btn on" onclick="event.stopPropagation();toggleFavLec('${id}',this);renderFavoritos()">★</button>
            <span class="lec-status ${done?'ok':'no'}">${done?'✓':'○'}</span>
          </div>
        </div>`;
      }).join('')
    :`<div class="fav-empty"><span class="fav-empty-ico"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span>Sin lecciones favoritas</div>`;
}

/* ═══════════════════════════════════════════
   TEST CONFIG MODAL
═══════════════════════════════════════════ */
let tcLibroId=null, tcEjeActivo=null, tcN=5;

function abrirTest(libroId=null){
  tcLibroId=libroId; tcEjeActivo=null; tcN=5;
  // Rellenar pills de eje
  const ejesDisp=[...new Set(preg.map(p=>{
    const l=libros.find(x=>x.id===p.libro_id); return l?.eje||null;
  }).filter(Boolean))].sort();
  const cont=document.getElementById('tconfig-ejes');
  cont.innerHTML=`<div class="tconfig-pill active" data-eje="" onclick="tcSelectEje(this)">Todos</div>`+
    ejesDisp.map(e=>`<div class="tconfig-pill" data-eje="${e}" onclick="tcSelectEje(this)">${ejeIcon(e)} ${e}</div>`).join('');
  // Reset num pills
  document.querySelectorAll('.tconfig-num').forEach(el=>el.classList.toggle('active',el.dataset.n==='5'));
  // Sub y info
  const sub=document.getElementById('tconfig-sub');
  if(libroId){
    const libro=libros.find(l=>l.id===libroId);
    sub.textContent=libro?`${libro.titulo} — ${libro.autor}`:'Libro seleccionado';
    // Si es test de libro, ocultar filtro de eje (label + pills)
    const ejeLabel=cont.previousElementSibling;
    cont.style.display='none';
    if(ejeLabel&&ejeLabel.classList.contains('tconfig-label')) ejeLabel.style.display='none';
  } else {
    sub.textContent='Todas las preguntas disponibles';
    const ejeLabel=cont.previousElementSibling;
    cont.style.display='';
    if(ejeLabel&&ejeLabel.classList.contains('tconfig-label')) ejeLabel.style.display='';
  }
  tcUpdateInfo();
  document.getElementById('tconfig-overlay').classList.remove('hidden');
}

function closeTconfig(){document.getElementById('tconfig-overlay').classList.add('hidden');}

function tcSelectEje(el){
  document.querySelectorAll('.tconfig-pill').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  tcEjeActivo=el.dataset.eje||null;
  tcUpdateInfo();
}

function tcSelectN(el){
  document.querySelectorAll('.tconfig-num').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  tcN=parseInt(el.dataset.n);
  tcUpdateInfo();
}

function tcGetPool(){
  let pool=tcLibroId?preg.filter(p=>p.libro_id===tcLibroId):[...preg];
  if(tcEjeActivo) pool=pool.filter(p=>{
    const l=libros.find(x=>x.id===p.libro_id); return l?.eje===tcEjeActivo;
  });
  return pool;
}

function tcUpdateInfo(){
  const pool=tcGetPool();
  // contar cuántas son "malas" (falladas)
  const mal=new Set(prog.filter(p=>p.tipo==='pregunta'&&p.resultado==='incorrecta').map(p=>p.item_id));
  const nMalas=pool.filter(p=>mal.has(p.id)).length;
  const nFinal=Math.min(tcN===999?pool.length:tcN, pool.length);
  const info=document.getElementById('tconfig-info');
  if(!pool.length){info.textContent='⚠ Sin preguntas para esta selección';return;}
  info.textContent=`${pool.length} preguntas disponibles · ${nMalas} con fallos previos · Se usarán ${nFinal}`;
}

function lanzarTest(){
  const pool=tcGetPool();
  if(!pool.length){toast('Sin preguntas disponibles');return;}
  closeTconfig();
  const mal=new Set(prog.filter(p=>p.tipo==='pregunta'&&p.resultado==='incorrecta').map(p=>p.item_id));
  const malas=pool.filter(p=>mal.has(p.id)).sort(()=>Math.random()-0.5);
  const resto=pool.filter(p=>!mal.has(p.id)).sort(()=>Math.random()-0.5);
  const n=tcN===999?pool.length:tcN;
  testPregs=[...malas,...resto].slice(0,Math.min(n,pool.length));
  testIdx=0;testResp=[];testCorr=0;testErr=0;
  showView('test');renderPregunta();
}

/* ═══════════════════════════════════════════
   TEST (entrada pública — abre modal)
═══════════════════════════════════════════ */
function iniciarTest(libroId=null){ abrirTest(libroId); }
function testDelLibro(id){ abrirTest(id); }

const LETRAS=['A','B','C','D'];
function difLabel(d){
  const map={1:'Básica',2:'Media',3:'Difícil'};
  const cls={1:'d1',2:'d2',3:'d3'};
  return `<span class="preg-dif ${cls[d]||'d1'}">${map[d]||'Básica'}</span>`;
}

function renderPregunta(){
  const p=testPregs[testIdx];
  const total=testPregs.length;
  document.getElementById('test-prog').style.width=`${(testIdx/total)*100}%`;
  document.getElementById('test-counter').textContent=`Pregunta ${testIdx+1} de ${total}`;
  document.getElementById('test-live-score').textContent=`✓ ${testCorr} · ✗ ${testErr}`;
  document.getElementById('btn-sig').style.display='none';
  const libro=libros.find(l=>l.id===p.libro_id);
  document.getElementById('preg-cont').innerHTML=`
    <div class="preg-card">
      <div class="preg-libro">${libro?`${esc(libro.titulo)} — ${esc(libro.autor)}`:esc(p.eje||'')}</div>
      ${difLabel(p.dificultad)}
      <div class="preg-txt">${esc(p.texto)}</div>
      <div class="opts-grid">
        ${(p.opciones||[]).map((op,i)=>`
          <button class="opt-btn" onclick="responder(${i})" data-idx="${i}">
            <span class="opt-letter">${LETRAS[i]||i}</span><span>${esc(op)}</span>
          </button>`).join('')}
      </div>
      <div id="feedback-p"></div>
    </div>`;
}

async function responder(idx){
  const p=testPregs[testIdx];
  if(idx<0||idx>=(p.opciones||[]).length)return;
  if(testResp.some(r=>r.p.id===p.id))return;
  const ok=idx===p.correcta;
  if(ok)testCorr++;else testErr++;
  document.getElementById('test-live-score').textContent=`✓ ${testCorr} · ✗ ${testErr}`;
  document.querySelectorAll('.opt-btn').forEach((btn,i)=>{
    btn.disabled=true;
    if(i===p.correcta)btn.classList.add('ok');
    else if(i===idx&&!ok)btn.classList.add('err');
  });
  document.getElementById('feedback-p').innerHTML=`
    <div class="feedback ${ok?'ok':'err'}">
      <div class="feedback-head">${ok?'✓ Correcto':'✗ Incorrecto'}</div>
      <div>${esc(p.explicacion||'')}</div>
      <div>${Reportar.enlace('pregunta',p.id)}</div>
    </div>`;
  testResp.push({p,resp:idx,ok});
  document.getElementById('btn-sig').style.display='block';
  try{
    await sb('progreso',{method:'POST',body:JSON.stringify({tipo:'pregunta',item_id:p.id,resultado:ok?'correcta':'incorrecta',fecha:new Date().toISOString()})});
    prog.push({tipo:'pregunta',item_id:p.id,resultado:ok?'correcta':'incorrecta',fecha:new Date().toISOString()});
  }catch(e){console.error(e);}
}

async function siguientePregunta(){
  testIdx++;
  if(testIdx>=testPregs.length)await finalizarTest();
  else renderPregunta();
}

async function finalizarTest(){
  const total=testResp.length;
  const ok=testResp.filter(r=>r.ok).length;
  const pct=total?Math.round(ok/total*100):0;
  try{await sb('sesiones',{method:'POST',body:JSON.stringify({total,correctas:ok,porcentaje:pct,fecha:new Date().toISOString()})});}catch{}
  const fallos=testResp.filter(r=>!r.ok);
  document.getElementById('res-cont').innerHTML=`
    <div class="res-card">
      <div style="font-size:0.73rem;color:var(--text3);font-family:var(--font-mono)">Resultado del test</div>
      <div class="res-pct">${pct}%</div>
      <div class="res-sub">${ok} de ${total} correctas</div>
      <div class="res-bars">
        <div class="res-bar-card"><div class="res-bar-num" style="color:var(--success)">${ok}</div><div class="res-bar-label">Correctas</div></div>
        <div class="res-bar-card"><div class="res-bar-num" style="color:var(--danger)">${total-ok}</div><div class="res-bar-label">Incorrectas</div></div>
        <div class="res-bar-card"><div class="res-bar-num">${total}</div><div class="res-bar-label">Total</div></div>
      </div>
      ${fallos.length?`<div class="fallos-list"><p class="sec-label">Para repasar (${fallos.length}):</p>${fallos.map(r=>`<div class="fallo-item">${esc(r.p.texto)}</div>`).join('')}</div>`:'<p style="color:var(--success);margin-top:1rem">🏆 ¡Test perfecto!</p>'}
      <div style="display:flex;gap:0.7rem;justify-content:center;margin-top:2rem">
        <button class="act-btn primary" onclick="iniciarTest()">Nuevo test</button>
        <button class="act-btn secondary" onclick="showView('home')">Inicio</button>
      </div>
    </div>`;
  showView('resultados');
}

/* ═══════════════════════════════════════════
   REPASO RÁPIDO
═══════════════════════════════════════════ */
async function comenzarRepasoRapido(){
  const comp=completadasSet();
  const fechas={};
  prog.filter(p=>p.tipo==='leccion').forEach(p=>{
    if(!fechas[p.item_id]||p.fecha>fechas[p.item_id])fechas[p.item_id]=p.fecha;
  });
  const arr=[...comp].sort((a,b)=>(fechas[a]||'')<(fechas[b]||'')?-1:1);
  repasoLecs=arr.slice(0,5).map(id=>lecs.find(l=>l.id===id)).filter(Boolean);
  if(repasoLecs.length<5){
    const rest=lecs.filter(l=>!comp.has(l.id)).slice(0,5-repasoLecs.length);
    repasoLecs=[...repasoLecs,...rest];
  }
  if(!repasoLecs.length){toast('Sin lecciones para repasar');return;}
  repasoIdx=0;showView('repaso');renderRepaso();
}

function renderRepaso(){
  const l=repasoLecs[repasoIdx];if(!l)return;
  const total=repasoLecs.length;
  document.getElementById('repaso-counter').textContent=`Lección ${repasoIdx+1} de ${total}`;
  document.getElementById('repaso-dots').innerHTML=Array.from({length:total},(_,i)=>
    `<div class="repaso-dot ${i<repasoIdx?'done':i===repasoIdx?'cur':''}"></div>`).join('');
  const comp=completadasSet();
  const done=comp.has(l.id);
  const libro=libros.find(x=>x.id===l.libro_id);
  let html='';
  if(libro)html+=`<div style="font-size:0.7rem;color:var(--text3);font-family:var(--font-mono);margin-bottom:0.6rem">${esc(libro.autor)} — ${esc(libro.titulo)}</div>`;
  const figRep=(typeof Diagrama!=='undefined'?Diagrama.deLeccion(l):[]).map(Diagrama.render).join('');
  if(figRep)html+=figRep;
  else if(l.imagen_principal)html+=`<div class="lec-img-wrap"><img src="${l.imagen_principal}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'"></div>`;
  html+=`<h2 class="lec-titulo">${esc(l.titulo)}</h2>`;
  html+=`<div class="lec-body fmt">${fmt(l.cuerpo)}</div>`;
  if(l.detalles?.length)html+=`<div class="det-grid">`+l.detalles.map(d=>`<div class="det-card"><div class="det-card-title">${esc(d.subtitulo||d.titulo||'')}</div><div class="fmt">${fmt(d.cuerpo||d.contenido||'')}</div></div>`).join('')+`</div>`;
  html+=`<div style="margin-top:1rem">
    ${!done?`<button class="act-btn primary" onclick="marcarCompletadaRepaso('${l.id}')">✓ Marcar completada</button>`:`<button class="act-btn done-mark" disabled>✓ Completada</button>`}
    <button class="act-btn secondary" style="margin-left:0.5rem" onclick="verLeccion('${l.id}','repaso')">Ver completa →</button>
  </div>`;
  document.getElementById('repaso-cont').innerHTML=html;
  document.getElementById('rp-prev').style.visibility=repasoIdx>0?'visible':'hidden';
  document.getElementById('rp-next').textContent=repasoIdx<repasoLecs.length-1?'Siguiente →':'Finalizar';
}

function repasoSiguiente(){if(repasoIdx<repasoLecs.length-1){repasoIdx++;renderRepaso();window.scrollTo(0,0);}else{toast('✓ Repaso completado');showView('home');}}
function repasoAnterior(){if(repasoIdx>0){repasoIdx--;renderRepaso();}}
async function marcarCompletadaRepaso(id){await marcarCompletada(id);renderRepaso();}

/* ═══════════════════════════════════════════
   LECCIÓN ALEATORIA
═══════════════════════════════════════════ */
function leccionAleatoria(){
  const comp=completadasSet();
  const pool=lecs.filter(l=>!comp.has(l.id));
  const src=pool.length?pool:lecs;
  if(!src.length){toast('Sin lecciones');return;}
  const l=src[Math.floor(Math.random()*src.length)];
  libroActual=libros.find(x=>x.id===l.libro_id);
  verLeccion(l.id);
}

/* ═══════════════════════════════════════════
   VISTA AUTOR
═══════════════════════════════════════════ */
function verAutor(enc){
  if (modoCarta()) return;
  const autor=decodeURIComponent(enc);
  const list=lecs.filter(l=>l.autores_relacionados?.includes(autor));
  document.getElementById('autor-name').textContent=autor;
  document.getElementById('autor-count').textContent=`${list.length} lecciones relacionadas`;
  document.getElementById('back-autor-btn').onclick=()=>window.history.back();
  const comp=completadasSet();
  document.getElementById('autor-lecs-cont').innerHTML=list.length
    ?list.map(l=>{
        const libro=libros.find(x=>x.id===l.libro_id);
        const done=comp.has(l.id);
        return `<div class="lec-item ${done?'done':''}" onclick="verLeccion('${l.id}','autor')">
          <div class="lec-left"><div class="lec-title">${esc(l.titulo)}</div>
          <div class="lec-meta"><span class="lec-num">${esc(libro?.titulo||'—')}</span></div></div>
          <span class="lec-status ${done?'ok':'no'}">${done?'✓':'○'}</span>
        </div>`;
      }).join('')
    :`<div class="empty">Sin lecciones para este autor</div>`;
  showView('autor');
}

/* ═══════════════════════════════════════════
   NAVIGATION
═══════════════════════════════════════════ */
function showView(name, skipPush=false, replace=false){
  videoCerrar();   // un vídeo abierto no sigue sonando en otra pantalla
  if(name!=='leccion' && typeof lecturaPausar==='function') lecturaPausar();
  if(name!=='leccion'){if(ttsAudio){ttsAudio.pause();ttsAudio=null;}if(window.speechSynthesis){speechSynthesis.cancel();}ttsUtterance=null;ttsPaused=false;ttsMode=null;ttsAudioUrl=null;}
  document.body.classList.toggle('noche', name==='cuaderno');
  document.body.classList.toggle('en-sesion', name==='sesion'||name==='onboarding');
  Lectura.apply(name);
  if (modoCarta() && (name==='home' || name==='favoritos' || name==='esquemas' || name==='ensayos' || name==='repaso-srs' || name==='test' || name==='busqueda' || name==='consulta' || name==='ruta' || name==='listas' || name==='papel' || name==='cierre' || name==='escucha' || name==='temas' || name==='tema')) {
    if (lecActual) { verLeccion(lecActual.id); return; }
    if (libroActual) { verLibro(libroActual.id); return; }
  }
  aplicarCarta();
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById(`view-${name}`)?.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  // Cinco secciones: Hoy · Biblioteca · Repaso · Tú · Buscar
  const secMap={home:'home',sesion:'home',onboarding:'home',ruta:'home',biblioteca:'biblioteca',lecciones:'biblioteca',quotes:'biblioteca',esquemas:'biblioteca','esquema-viewer':'biblioteca',ensayos:'biblioteca','ensayo-detalle':'biblioteca',autor:'biblioteca',
    'repaso-srs':'repaso-srs',test:'repaso-srs',resultados:'repaso-srs',repaso:'repaso-srs',tu:'tu',favoritos:'tu',listas:'biblioteca',papel:'tu',cierre:'biblioteca',escucha:'home',temas:'biblioteca',tema:'biblioteca',busqueda:'busqueda',consulta:'consulta'};
  const sec=secMap[name];
  document.querySelectorAll('.bnav-btn').forEach(b=>b.classList.remove('active'));
  if(sec){ document.getElementById(`nav-${sec}`)?.classList.add('active'); document.getElementById(`bnav-${sec}`)?.classList.add('active'); }
  window.scrollTo(0,0);
  if(!skipPush){
    const state={view:name,libroId:libroActual?.id||null,lecId:lecActual?.id||null,ruta:rutaActual,pagina:paginaActual,eje:ejeActivo,subEje:subEjeActivo};
    let hash=`#${name}`;
    if(name==='leccion'&&lecActual) hash=`#leccion/${lecActual.libro_id}/${lecActual.id}`;
    if(name==='cuaderno'&&lecActual) hash=`#cuaderno/${lecActual.libro_id}/${lecActual.id}`;
    if(name==='lecciones'&&libroActual) hash=`#lecciones/${libroActual.id}`;
    if(name==='ruta'&&rutaActual) hash=`#ruta/${rutaActual}`;
    if(name==='cierre'&&libroActual) hash=`#cierre/${libroActual.id}`;
    if(name==='tema') hash=`#tema/${TemasUI.actual()}`;
    if(name==='home') hash=`#home`;
    if(name==='biblioteca') hash=`#biblioteca`;
    if(replace) history.replaceState(state,'',hash);
    else history.pushState(state,'',hash);
  }
  if(name==='home'){ renderStats();renderContinua();renderRutas(); }
  if(name==='biblioteca'){
    if(!skipPush && !replace) paginaActual=1;
    document.getElementById('search-results-lecs').style.display='none';
    renderStats();renderEjes();renderLibros();renderUltimosLibros();
  }
  if(name==='tu')renderTu();
  if(name==='papel')EstanteriaUI.render();
  if(name==='escucha')EscuchaUI.render();
  if(name==='temas')TemasUI.renderIndice();
  if(name==='tema')TemasUI.renderTema();
  if(name==='cierre'&&libroActual)TerminarUI.render(libroActual);
  if(name==='consulta')renderConsulta();
  if(name==='favoritos')renderFavoritos();
  if(name==='listas'&&typeof renderListas==='function')renderListas();
  if(name==='ensayos')renderEnsayos();
  if(name==='busqueda'){ setTimeout(()=>{ const i=document.getElementById('corpus-search-input'); if(i)i.focus(); },100); }
  if(name==='repaso-srs')initSRS();
  if(name==='leccion'||name==='cuaderno') Ambiente.syncBtn();
}

/* ═══════════════════════════════════════════
   PANTALLA BUSCAR (lib/buscador.js, sin red)
═══════════════════════════════════════════ */
let corpusSearchTimer = null;

function onCorpusSearch(val) {
  const clr = document.getElementById('corpus-search-clear');
  if (clr) clr.classList.toggle('vis', val.length > 0);
  clearTimeout(corpusSearchTimer);
  if (!val.trim()) {
    document.getElementById('corpus-search-estado').textContent = 'Da igual si faltan tildes o si el libro está en inglés';
    document.getElementById('corpus-search-results').innerHTML = '';
    return;
  }
  document.getElementById('corpus-search-estado').textContent = 'Buscando...';
  corpusSearchTimer = setTimeout(() => ejecutarCorpusSearch(val.trim()), 400);
}

async function ejecutarCorpusSearch(termino) {
  const estado = document.getElementById('corpus-search-estado');
  const cont = document.getElementById('corpus-search-results');
  if (corpusCompleto) await corpusCompleto;                       // el texto de las lecciones puede estar aún llegando
  const i = document.getElementById('corpus-search-input');
  if (i && i.value.trim() !== termino) return;                    // mientras tanto se escribió otra cosa
  const relLibros = Buscador.libros(libros, termino, titulosEs).slice(0, 5);
  const relLecs = Buscador.lecciones(lecs, termino);
  if (!relLibros.length && !relLecs.length) {
    estado.textContent = `Sin resultados para «${termino}»`;
    cont.innerHTML = '<div class="empty">Prueba con menos palabras o con otra forma de decirlo.</div>';
    return;
  }
  const MAX = 25;
  estado.textContent = `${relLibros.length} ${relLibros.length === 1 ? 'libro' : 'libros'} y ${relLecs.length} ${relLecs.length === 1 ? 'lección' : 'lecciones'} para «${termino}»${relLecs.length > MAX ? ` (se ven las ${MAX} mejores)` : ''}`;
  const porId = new Map(libros.map(l => [l.id, l]));
  cont.innerHTML = relLibros.map(l => `
        <div class="corpus-result-item" onclick="verLibro('${l.id}')">
          <div class="corpus-result-header"><span class="corpus-result-titulo">${hl(l.titulo, termino)}</span></div>
          <div class="corpus-result-libro">Libro · ${titulosEs[l.id] ? hl(titulosEs[l.id], termino) + ' · ' : ''}<em>${hl(l.autor, termino)}</em></div>
        </div>`).join('') + relLecs.slice(0, MAX).map(l => {
    const b = porId.get(l.libro_id) || {};
    return `
        <div class="corpus-result-item" onclick="irALeccionDesdeCorpus('${l.id}')">
          <div class="corpus-result-header"><span class="corpus-result-titulo">${hl(l.titulo, termino)}</span></div>
          <div class="corpus-result-libro">${esc(b.titulo || '')} — <em>${esc(b.autor || '')}</em></div>
          <div class="corpus-result-fragmento">${hl(Buscador.fragmento(l.cuerpo, termino, 80, 220) || l.idea_clave || '', termino)}</div>
        </div>`;
  }).join('');
}

function clearCorpusSearch() {
  const i = document.getElementById('corpus-search-input');
  if (i) { i.value = ''; onCorpusSearch(''); }
}

function irALeccionDesdeCorpus(leccionId) {
  const lec = lecs.find(l => l.id === leccionId);
  if (!lec) { toast('Lección no encontrada en caché'); return; }
  verLeccion(lec.id);
}

/* ═══════════════════════════════════════════
   ENSAYOS DE SÍNTESIS
═══════════════════════════════════════════ */
let ensayosCache = [];

const escAttr = s => esc(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const CRUCE_TIPOS = {
  convergencia: { ico: '🤝', txt: 'Convergencia', sub: 'Autores lejanos que llegan a lo mismo' },
  tension: { ico: '⚖️', txt: 'Tensión', sub: 'Autores que se contradicen o se matizan' },
  complementariedad: { ico: '🧩', txt: 'Complementariedad', sub: 'Piezas de un mismo mecanismo' }
};

async function renderEnsayos() {
  const grid = document.getElementById('ensayos-grid');
  if (!grid) return;
  grid.innerHTML = '<div class="skeleton sk-card"></div><div class="skeleton sk-card"></div>';
  try {
    if (!ensayosCache.length) {
      const r = await fetch(`${SB_URL}/rest/v1/articulos?select=*&publico=eq.true&order=created_at.desc`, {
        headers: await authHdr()
      });
      ensayosCache = await r.json();
      if (!Array.isArray(ensayosCache)) ensayosCache = [];
    }
    if (!ensayosCache.length) {
      grid.innerHTML = '<div class="empty">No hay ensayos disponibles todavía.</div>';
      return;
    }
    grid.innerHTML = ensayosCache.map(a => {
      const t = CRUCE_TIPOS[a.tipo];
      const nLib = (a.libros_referenciados || []).length;
      return `
      <div class="ensayo-card" onclick="verEnsayo('${a.id}')">
        <div class="ensayo-card-header">
          ${t ? `<span class="cruce-tipo" title="${esc(t.sub)}">${t.ico} ${t.txt}</span>` : ''}
          <h2 class="ensayo-card-titulo">${esc(a.titulo)}</h2>
          <p class="ensayo-card-pregunta">${esc(a.pregunta_generadora)}</p>
        </div>
        <div class="ensayo-card-footer">
          <div class="ensayo-autores">
            ${(a.autores_convocados||[]).map(au=>`<span class="ensayo-autor-badge">${esc(au)}</span>`).join('')}
          </div>
          <span class="ensayo-meta">${nLib ? nLib + ' libros · ' : ''}${(a.esquemas||[]).length ? (a.esquemas.length + ' esquemas') : (a.autores_convocados||[]).length + ' autores'}</span>
        </div>
      </div>`;
    }).join('');
  } catch (e) {
    grid.innerHTML = '<div class="empty">Error cargando ensayos.</div>';
  }
}

/** Esquema + texto corto de cada cápsula; los esquemas que ninguna cápsula usa van al final. */
function cruceCapsulasHtml(a) {
  const esq = Array.isArray(a.esquemas) ? a.esquemas : [];
  const caps = Array.isArray(a.capsulas) ? a.capsulas : [];
  const fuentes = Array.isArray(a.fuentes) ? a.fuentes : [];
  const usados = new Set();
  const chips = ids => (ids || []).map(id => {
    const f = fuentes.find(x => x.leccion_id === id);
    return f ? `<button class="cruce-fuente-chip" onclick="verLeccion('${escAttr(id)}')" title="${escAttr(f.aporta || '')}">${esc(f.libro)}</button>` : '';
  }).join('');
  const fig = i => (typeof Diagrama !== 'undefined' && esq[i]) ? Diagrama.render(esq[i]) : '';
  let h = caps.map((c, k) => {
    usados.add(c.esquema);
    return `<section class="cruce-capsula">
      <div class="cruce-capsula-num">${k + 1}</div>
      <h3 class="cruce-capsula-titulo">${esc(c.titulo)}</h3>
      ${fig(c.esquema)}
      <p class="cruce-capsula-texto">${esc(c.texto)}</p>
      <div class="cruce-capsula-fuentes"><span>De:</span>${chips(c.fuentes)}</div>
    </section>`;
  }).join('');
  esq.forEach((_, i) => { if (!usados.has(i)) h += `<section class="cruce-capsula">${fig(i)}</section>`; });
  return h;
}

function cruceSeccion(titulo, cuerpo, { abierta = false, cls = '', nota = '' } = {}) {
  if (!cuerpo) return '';
  return `
    <div class="ensayo-section ${cls}${abierta ? ' expanded' : ''}">
      <div class="ensayo-section-header" onclick="toggleEnsayoSection(this)">
        <span>${titulo}</span><span class="ensayo-toggle">${abierta ? '▲' : '▼'}</span>
      </div>
      <div class="ensayo-section-body" style="display:${abierta ? 'block' : 'none'}">
        ${nota ? `<div class="ensayo-sintesis-nota">${nota}</div>` : ''}
        <div class="ensayo-body-text">${esc(cuerpo).replace(/\n/g, '<br>')}</div>
      </div>
    </div>`;
}

function crucePreguntasHtml(a) {
  const ps = Array.isArray(a.preguntas) ? a.preguntas : [];
  if (!ps.length) return '';
  return `<div class="cruce-bloque">
    <h3 class="cruce-bloque-titulo">Comprueba que lo has fijado</h3>
    ${ps.map((p, i) => `
      <div class="cruce-pregunta" data-i="${i}">
        <p class="cruce-pregunta-texto">${esc(p.texto)}</p>
        <div class="cruce-opciones">
          ${(p.opciones || []).map((o, k) => `<button class="cruce-opcion" onclick="cruceResponder('${a.id}',${i},${k},this)">${esc(o)}</button>`).join('')}
        </div>
        <div class="cruce-explicacion" style="display:none"></div>
      </div>`).join('')}
  </div>`;
}

function cruceResponder(id, i, k, btn) {
  const a = ensayosCache.find(x => x.id === id);
  const p = a && a.preguntas && a.preguntas[i];
  const cont = btn.closest('.cruce-pregunta');
  if (!p || !cont || cont.dataset.resuelta) return;
  cont.dataset.resuelta = '1';
  cont.querySelectorAll('.cruce-opcion').forEach((b, n) => {
    b.disabled = true;
    if (n === p.correcta) b.classList.add('ok');
    else if (n === k) b.classList.add('mal');
  });
  const ex = cont.querySelector('.cruce-explicacion');
  ex.innerHTML = (k === p.correcta ? '<strong>Correcto.</strong> ' : '<strong>No exactamente.</strong> ') + esc(p.explicacion || '');
  ex.style.display = 'block';
  if (typeof track === 'function') track('cruce_pregunta', { cruce: id, i, ok: k === p.correcta });
}

function verEnsayo(id) {
  const a = ensayosCache.find(x => x.id === id);
  if (!a) return;
  const t = CRUCE_TIPOS[a.tipo];
  const fuentes = Array.isArray(a.fuentes) ? a.fuentes : [];
  const cont = document.getElementById('ensayo-contenido');
  cont.innerHTML = `
    <div class="ensayo-detail">
      <div class="ensayo-pregunta-hero">
        <span class="ensayo-pregunta-label">${t ? t.ico + ' ' + t.txt + ' · ' : ''}Pregunta generadora</span>
        <h1 class="ensayo-detail-titulo">${esc(a.titulo)}</h1>
        <p class="ensayo-detail-pregunta">${esc(a.pregunta_generadora)}</p>
        <div class="ensayo-autores" style="margin-top:1rem">
          ${(a.autores_convocados||[]).map(au=>`<span class="ensayo-autor-badge clickable" data-autor="${esc(au)}" onclick="filtrarPorAutorDesdeEnsayo(this.dataset.autor)" title="Ver libros de ${esc(au)}">${esc(au)}</span>`).join('')}
        </div>
      </div>
      ${cruceCapsulasHtml(a)}
      ${cruceSeccion('<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> Ensayo', a.cuerpo, { abierta: !(a.capsulas && a.capsulas.length) })}
      ${cruceSeccion('🤝 Convergencias', a.convergencias)}
      ${cruceSeccion('⚡ Divergencias', a.divergencias)}
      ${cruceSeccion('💎 Lectura cruzada', a.sintesis_original, { cls: 'ensayo-sintesis', nota: 'Es una ordenación nuestra de lo que dicen las lecciones, generada y verificada; no es tesis de los autores.' })}
      ${cruceSeccion('🎯 Aplicación', a.aplicacion)}
      ${cruceSeccion('⚠️ Qué está discutido', a.cautelas, { abierta: true, cls: 'cruce-cautelas' })}
      ${fuentes.length ? `<div class="cruce-bloque"><h3 class="cruce-bloque-titulo">Lecciones de origen</h3>
        ${fuentes.map(f => `<button class="cruce-fuente" onclick="verLeccion('${escAttr(f.leccion_id)}')"><strong>${esc(f.libro)}</strong><span>${esc(f.autor)} — ${esc(f.aporta)}</span></button>`).join('')}</div>` : ''}
      ${crucePreguntasHtml(a)}
    </div>
  `;
  showView('ensayo-detalle');
  if (typeof track === 'function') track('cruce_abierto', { cruce: id });
}

function toggleEnsayoSection(hdr) {
  const section = hdr.closest('.ensayo-section');
  const body = section.querySelector('.ensayo-section-body');
  const toggle = hdr.querySelector('.ensayo-toggle');
  const open = body.style.display !== 'none';
  body.style.display = open ? 'none' : 'block';
  toggle.textContent = open ? '▼' : '▲';
  section.classList.toggle('expanded', !open);
}

function filtrarPorAutorDesdeEnsayo(autor) {
  ejeActivo = null; subEjeActivo = null; searchQ = '';
  const input = document.getElementById('search-input');
  if (input) { input.value = autor; }
  showView('biblioteca');
  setTimeout(() => onSearch(autor), 100);
  toast(`Filtrando libros de ${autor}`);
}

/* ═══════════════════════════════════════════
   SPACED REPETITION SYSTEM (SRS)
═══════════════════════════════════════════ */
let SRS_USER = USUARIO_ID;
let srsEstado = null;
let srsCola = [];
let srsIdx = 0;
let srsModo = 'mixto';
let srsResumen = { correcto:0, fallo:0, pendiente:0, en_proceso:0, integrado:0 };

async function srsRPC(fn, body) {
  const dec = Invitado.decidir('rpc/' + fn, 'POST', modoCarta());
  if (dec === 'vacio') return [];
  if (dec === 'descartar') return null;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: await authHdr({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

async function initSRS() {
  if (srsSkipDash) { srsSkipDash = false; return; }
  if (typeof SrsEstadUI !== 'undefined') SrsEstadUI.invalidar();   // al entrar en Repaso, estadísticas al día
  renderSRSDashboard();
  try {
    srsEstado = await srsRPC('estado_repaso', { p_usuario: SRS_USER });
    renderSRSDashboard();
  } catch(e) { console.error('SRS estado error:', e); }
}

function renderSRSDashboard() {
  const root = document.getElementById('srs-root');
  if (!root) return;
  const e = srsEstado;
  const pendHoy = e ? Math.min(e[0]?.pendientes_hoy ?? 0, 20) : '...';
  const totalItems = e ? (e[0]?.total_items ?? '—') : '...';
  const librosActivos = e ? (e[0]?.libros_activos ?? '—') : '...';
  const n1 = e ? (e[0]?.nivel_1 ?? 0) : 0;
  const n2 = e ? (e[0]?.nivel_2 ?? 0) : 0;
  const n3 = e ? (e[0]?.nivel_3 ?? 0) : 0;
  const n4 = e ? (e[0]?.nivel_4 ?? 0) : 0;
  const total = n1+n2+n3+n4 || 1;
  const fila = (lbl, n, color) => `<div class="srs-nivel-row"><span class="srs-nivel-lbl">${lbl}</span><div class="srs-nivel-bar"><div class="srs-nivel-fill" style="width:${Math.round(n/total*100)}%;background:${color}"></div></div><span class="srs-nivel-count">${n}</span></div>`;
  root.innerHTML = `
    <h1 class="page-title" style="margin-bottom:0.3rem">Repaso</h1>
    <p class="page-sub" style="margin-bottom:1.8rem">Solo lo que has leído. Lo que no cabe hoy, vuelve otro día.</p>
    <div class="srs-stats-grid">
      <div class="srs-stat"><div class="srs-stat-num" style="color:var(--accent)">${pendHoy}</div><div class="srs-stat-lbl">Para hoy</div></div>
      <div class="srs-stat"><div class="srs-stat-num">${totalItems}</div><div class="srs-stat-lbl">Ideas en repaso</div></div>
      <div class="srs-stat"><div class="srs-stat-num" style="color:var(--success)">${n4}</div><div class="srs-stat-lbl">Asentadas</div></div>
    </div>
    ${typeof RetosUI!=='undefined'?RetosUI.bloqueRepaso():''}
    <div class="srs-cols">
    <div class="srs-niveles">
      <p class="sec-label" style="margin-bottom:0.8rem">Cómo de firmes</p>
      ${fila('Nuevas', n1, 'var(--text3)')}
      ${fila('En curso', n2, 'var(--des, #c9a84c)')}
      ${fila('Firmes', n3, 'var(--accent)')}
      ${fila('Asentadas', n4, 'var(--success)')}
    </div>
    <div class="srs-col-b">
    <div class="srs-modo-section">
      <p class="sec-label" style="margin-bottom:0.8rem">Tipo de tarjeta</p>
      <div class="srs-modo-row">
        <button class="srs-modo-btn ${srsModo==='mixto'?'active':''}" onclick="srsSetModo('mixto')">Mixto<br><small>Ambos</small></button>
        <button class="srs-modo-btn ${srsModo==='quiz'?'active':''}" onclick="srsSetModo('quiz')">Preguntas<br><small>Recuperar</small></button>
        <button class="srs-modo-btn ${srsModo==='reflexion'?'active':''}" onclick="srsSetModo('reflexion')">Reflexión<br><small>Tu posición</small></button>
      </div>
    </div>
    <div style="display:flex;gap:0.7rem;margin-bottom:2rem;flex-wrap:wrap">
      <button class="act-btn primary" onclick="iniciarSesionSRS()">Repasar</button>
      <button class="act-btn secondary" onclick="iniciarTest()">Test de un tomo o eje</button>
      <button class="act-btn secondary" onclick="comenzarRepasoRapido()">Repaso rápido</button>
    </div>
    </div>
    </div>
    <div id="srs-estad" class="srs-estad">${typeof SrsEstadUI!=='undefined'?'<p class="tu-nota">Calculando estadísticas…</p>':''}</div>
  `;
  if (typeof SrsEstadUI !== 'undefined') SrsEstadUI.cargar();
}

function srsSetModo(m) { srsModo = m; renderSRSDashboard(); }

async function renderSRSActivacion() {
  const root = document.getElementById('srs-root');
  root.innerHTML = `
    <button class="back-btn" onclick="renderSRSDashboard()">← Dashboard</button>
    <h2 style="font-family:var(--font-display);font-size:1.3rem;margin-bottom:0.5rem">📚 Activar libros para repaso</h2>
    <p style="font-size:0.78rem;color:var(--text2);margin-bottom:1.4rem">Activa un libro para añadir sus preguntas y lecciones a tu cola de repaso.</p>
    <div id="srs-activacion-lista"></div>
  `;
  document.getElementById('srs-activacion-lista').innerHTML = libros.map(l => `
    <div class="srs-activar-row">
      <div><div class="srs-activar-titulo">${l.titulo}</div><div class="srs-activar-autor">${l.autor}</div></div>
      <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <label style="font-size:0.65rem;color:var(--text3);font-family:var(--font-mono);display:flex;align-items:center;gap:0.3rem">
          <input type="checkbox" id="srs-quiz-${l.id}" checked style="accent-color:var(--accent)"> Quiz
        </label>
        <label style="font-size:0.65rem;color:var(--text3);font-family:var(--font-mono);display:flex;align-items:center;gap:0.3rem">
          <input type="checkbox" id="srs-ref-${l.id}" checked style="accent-color:var(--accent)"> Reflexión
        </label>
        <button class="act-btn primary" style="font-size:0.7rem;padding:0.35rem 0.8rem" data-libro-id="${l.id}" data-libro-titulo="${(l.titulo||'').replace(/"/g,'&quot;').replace(/</g,'&lt;')}" onclick="activarLibroSRS(this.dataset.libroId,this.dataset.libroTitulo,this)">Activar</button>
      </div>
    </div>
  `).join('');
}

async function activarLibroSRS(libroId, titulo, btn) {
  btn.disabled = true; btn.textContent = '⏳';
  try {
    const incQuiz = document.getElementById(`srs-quiz-${libroId}`)?.checked ?? true;
    const incRef = document.getElementById(`srs-ref-${libroId}`)?.checked ?? true;
    const res = await srsRPC('activar_libro_repaso', { p_libro_id: libroId, p_usuario: SRS_USER, p_incluir_quiz: incQuiz, p_incluir_reflexion: incRef });
    btn.textContent = '✓'; btn.style.background = 'var(--success)';
    toast(`✓ ${titulo}: +${res[0]?.quiz_añadidas||0} quiz, +${res[0]?.reflexiones_añadidas||0} reflexiones`);
  } catch(e) { btn.disabled = false; btn.textContent = 'Activar'; toast('Error: ' + e.message); }
}

async function iniciarSesionSRS() {
  const root = document.getElementById('srs-root');
  root.innerHTML = '<div class="empty">Cargando cola...</div>';
  try {
    const lim = srsLimiteSesion || 20;
    const libroId = srsLibroFiltro;
    srsLimiteSesion = 20; srsLibroFiltro = null;
    const base = { p_usuario: SRS_USER, p_modo: srsModo === 'mixto' ? null : srsModo, p_limite: lim };
    srsCola = [];
    if (libroId) {
      try { srsCola = await srsRPC('obtener_cola_repaso', { ...base, p_libro_id: libroId }); }
      catch(e) { srsCola = []; }
    }
    if (!srsCola || !srsCola.length) srsCola = await srsRPC('obtener_cola_repaso', base);
    if (!srsCola || !srsCola.length) {
      root.innerHTML = `<button class="back-btn" onclick="renderSRSDashboard()">← Dashboard</button>
        <div class="empty" style="margin-top:2rem"><span style="font-size:2rem;display:block;margin-bottom:0.8rem;font-family:var(--font-display)">§</span>
        Nada que repasar hoy.<br><br>
        <span style="font-size:0.8rem;color:var(--text3)">Las tarjetas aparecen al leer lecciones.</span></div>`;
      return;
    }
    srsIdx = 0;
    srsResumen = { correcto:0, fallo:0, pendiente:0, en_proceso:0, integrado:0 };
    renderSRSItem();
  } catch(e) { root.innerHTML = `<div class="empty">Error: ${esc(e.message)}</div>`; }
}

function renderSRSItem() {
  const root = document.getElementById('srs-root');
  if (srsIdx >= srsCola.length) { renderSRSFin(); return; }
  const item = srsCola[srsIdx];
  const pct = Math.round((srsIdx / srsCola.length) * 100);
  const bar = `<div style="height:3px;background:var(--border);border-radius:2px;margin-bottom:0.6rem">
    <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--accent-dim),var(--accent));border-radius:2px;transition:width 0.3s"></div></div>
    <div style="display:flex;justify-content:space-between;font-size:0.65rem;color:var(--text3);font-family:var(--font-mono);margin-bottom:1.2rem">
      <span>${srsIdx+1} de ${srsCola.length}</span><span>${pct}% completado</span></div>`;
  if (item.modo === 'quiz') {
    const opts = item.opciones || [];
    root.innerHTML = `<button class="back-btn" onclick="renderSRSDashboard()">← Salir</button>${bar}
      <div class="srs-modo-tag quiz"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg> Quiz — Nivel ${item.nivel||0}</div>
      <div class="srs-contexto">${item.libro_titulo} · <em>${item.libro_autor}</em></div>
      <div class="preg-card">
        <div class="preg-txt">${item.pregunta_texto}</div>
        <div class="opts-grid" id="srs-opts">
          ${opts.map((o,i)=>`<button class="opt-btn" onclick="srsResponderQuiz(${i},${item.correcta},'${item.repaso_id}')"><span class="opt-letter">${['A','B','C','D'][i]}</span>${o}</button>`).join('')}
        </div>
      </div>
      <div id="srs-feedback" style="display:none"></div>
      <div style="margin-top:1rem;display:none" id="srs-sig-btn"><button class="act-btn primary" onclick="srsIdx++;renderSRSItem()">Siguiente →</button></div>`;
  } else {
    root.innerHTML = `<button class="back-btn" onclick="renderSRSDashboard()">← Salir</button>${bar}
      <div class="srs-modo-tag reflexion">💭 Reflexión — Nivel ${item.nivel||0}</div>
      <div class="srs-contexto">${item.libro_titulo} · <em>${item.libro_autor}</em></div>
      <div class="preg-card">
        <div style="font-family:var(--font-display);font-size:1.1rem;font-weight:700;margin-bottom:1rem">${item.leccion_titulo}</div>
        <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--text3);font-family:var(--font-mono);margin-bottom:0.5rem">Aplicación práctica</div>
        <div style="font-size:0.92rem;line-height:var(--lh-relaxed);color:var(--text2);margin-bottom:1.2rem">${item.aplicacion_practica||''}</div>
        ${item.autocorreccion?`<details style="margin-top:0.5rem"><summary style="font-size:0.72rem;color:var(--text3);cursor:pointer;font-family:var(--font-mono)">↕ Ver matiz / contrapunto</summary>
        <div style="font-size:0.82rem;color:var(--text3);line-height:var(--lh-relaxed);padding:0.8rem;background:var(--surface2);border-radius:var(--radius);border:1px solid var(--border);margin-top:0.5rem">${item.autocorreccion}</div></details>`:''}
      </div>
      <p style="font-size:0.68rem;color:var(--text3);font-family:var(--font-mono);margin-bottom:0.8rem;line-height:1.5">Evalúa si has pensado seriamente sobre esto y formado tu propio criterio — no si sigues al autor.</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.6rem">
        <button class="srs-eval-btn pendiente" onclick="srsResponderReflexion('${item.repaso_id}','pendiente')">Aún no<br><small>Vuelve en unos días</small></button>
        <button class="srs-eval-btn en-proceso" onclick="srsResponderReflexion('${item.repaso_id}','en_proceso')">En ello<br><small>Entiendo, no aplico</small></button>
        <button class="srs-eval-btn integrado" onclick="srsResponderReflexion('${item.repaso_id}','integrado')">Sí<br><small>Tengo mi posición</small></button>
      </div>`;
  }
}

function srsContarDia(){
  revisiones.push(new Date().toISOString());
  marcarDiaEstudiado();
  if (typeof track==='function') track('tarjeta',{origen:'repaso'});
}

async function srsResponderQuiz(idx, correcta, repasoId) {
  const btns = document.querySelectorAll('#srs-opts .opt-btn');
  btns.forEach(b => b.disabled = true);
  const ok = idx === correcta;
  btns[idx].classList.add(ok ? 'ok' : 'err');
  if (!ok) btns[correcta].classList.add('ok');
  if (ok) srsResumen.correcto++; else srsResumen.fallo++;
  const item = srsCola[srsIdx];
  const fb = document.getElementById('srs-feedback');
  fb.style.display = 'block';
  fb.className = `feedback ${ok?'ok':'err'}`;
  fb.innerHTML = `<div class="feedback-head">${ok?'✓ Correcto':'✗ Incorrecto'}</div>${esc(item.explicacion||'')}`;
  document.getElementById('srs-sig-btn').style.display = 'block';
  srsContarDia();
  if (typeof semanaApuntarRespuesta==='function') semanaApuntarRespuesta(item, ok);
  try { await srsRPC('registrar_repaso', { p_repaso_id: repasoId, p_evaluacion: ok?'correcto':'fallo' }); } catch(e){}
}

async function srsResponderReflexion(repasoId, evaluacion) {
  document.querySelectorAll('.srs-eval-btn').forEach(b => b.disabled = true);
  srsResumen[evaluacion] = (srsResumen[evaluacion]||0) + 1;
  srsContarDia();
  try { await srsRPC('registrar_repaso', { p_repaso_id: repasoId, p_evaluacion: evaluacion }); } catch(e){}
  setTimeout(() => { srsIdx++; renderSRSItem(); }, 300);
}

function renderSRSFin() {
  const root = document.getElementById('srs-root');
  const r = srsResumen; const total = srsCola.length;
  root.innerHTML = `<div style="text-align:center;padding:2rem 1rem">
    <div style="font-size:2.4rem;margin-bottom:1rem;font-family:var(--font-display)">§</div>
    <h2 style="font-family:var(--font-display);font-size:1.6rem;margin-bottom:0.4rem">Sesión completada</h2>
    <p style="font-size:0.82rem;color:var(--text2);margin-bottom:2rem">Has revisado ${total} item${total!==1?'s':''} hoy</p>
    <div class="srs-stats-grid" style="margin-bottom:2rem">
      ${r.correcto?`<div class="srs-stat"><div class="srs-stat-num" style="color:var(--success)">${r.correcto}</div><div class="srs-stat-lbl">Correctas</div></div>`:''}
      ${r.fallo?`<div class="srs-stat"><div class="srs-stat-num" style="color:var(--danger)">${r.fallo}</div><div class="srs-stat-lbl">Falladas</div></div>`:''}
      ${r.integrado?`<div class="srs-stat"><div class="srs-stat-num" style="color:var(--success)">${r.integrado}</div><div class="srs-stat-lbl">Integradas</div></div>`:''}
      ${r.en_proceso?`<div class="srs-stat"><div class="srs-stat-num" style="color:var(--des)">${r.en_proceso}</div><div class="srs-stat-lbl">En proceso</div></div>`:''}
      ${r.pendiente?`<div class="srs-stat"><div class="srs-stat-num" style="color:var(--text3)">${r.pendiente}</div><div class="srs-stat-lbl">Pendientes</div></div>`:''}
    </div>
    <p style="font-size:0.7rem;color:var(--text3);font-family:var(--font-mono);margin-bottom:1.5rem">Cada tarjeta vuelve cuando toca.</p>
    <button class="act-btn primary" onclick="renderSRSDashboard()">← Volver al dashboard</button>
  </div>`;
}

window.addEventListener('popstate', e => {
  const state = e.state;
  const hash = window.location.hash.slice(1);
  if(!state && !hash){ showView('home', true); return; }
  if(!state && hash){ restoreFromURL(); return; }
  const {view, libroId, lecId, pagina, eje, subEje, ruta} = state;
  if(view==='sesion'||view==='onboarding'){ showView('home', true); return; }
  if(pagina) paginaActual=pagina;
  if(eje!==undefined){ ejeActivo=eje; subEjeActivo=subEje||null; }
  if(libroId) libroActual = libros.find(l=>l.id===libroId)||libroActual;
  if(lecId)   lecActual   = lecs.find(l=>l.id===lecId)||lecActual;
  if(view==='lecciones' && libroActual){ renderLibroHero(); renderLecs(lecs.filter(l=>l.libro_id===libroActual.id)); renderRelacionados(); showView(view, true); return; }
  if(view==='ruta'){ if(ruta) rutaActual=ruta; renderRuta(); showView(view, true); return; }
  if(view==='leccion'   && lecActual)  { verLeccion(lecActual.id, null, true); return; }
  if(view==='cuaderno'  && lecActual)  { abrirCuaderno(lecActual.id, true); return; }
  showView(view, true);
});

/* ═══════════════════════════════════════════
   TOAST
═══════════════════════════════════════════ */
let toastT;
function toast(msg){
  const el=document.getElementById('toast');
  el.textContent=msg;el.classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2800);
}

/* ═══════════════════════════════════════════
   URL — RESTAURACIÓN Y COMPARTIR
═══════════════════════════════════════════ */
function restoreFromURL(){
  const params=new URLSearchParams(window.location.search);
  const hash=window.location.hash.slice(1);

  // Formato query params legacy: ?vista=leccion&libro=UUID&leccion=UUID
  const vista=params.get('vista');
  if(vista){
    const libroId=params.get('libro');
    const lecId=params.get('leccion');
    if(libroId) libroActual=libros.find(l=>l.id===libroId)||null;
    if(lecId)   lecActual=lecs.find(l=>l.id===lecId)||null;
    if(vista==='leccion'&&lecActual){ verLeccion(lecActual.id); return; }
    if(vista==='lecciones'&&libroActual){ verLibro(libroActual.id); return; }
    showView(vista,true); return;
  }

  if(!hash||hash==='home') return;

  if(hash.startsWith('cuaderno/')){
    const parts=hash.split('/');
    const libroId=parts[1]; const lecId=parts[2];
    if(libroId) libroActual=libros.find(l=>l.id===libroId)||null;
    if(lecId){ abrirCuaderno(lecId); return; }
  }

  // Formato: #leccion/LIBRO_ID/LEC_ID
  if(hash.startsWith('leccion/')){
    const parts=hash.split('/');
    const libroId=parts[1]; const lecId=parts[2];
    if (modoCarta() && libroId) fijarCartaLibro(libroId);
    if(libroId) libroActual=libros.find(l=>l.id===libroId)||null;
    if(lecId){
      lecActual=lecs.find(l=>l.id===lecId)||null;
      if(lecActual){ verLeccion(lecActual.id); return; }
    }
  }

  // Formato: #ruta/ID
  if(hash.startsWith('ruta/')){
    verRuta(hash.split('/')[1],true);
    return;
  }

  if(hash.startsWith('cierre/')){ TerminarUI.cierre(hash.split('/')[1]); return; }
  if(hash.startsWith('tema/')){ TemasUI.abrir(hash.split('/')[1]); return; }

  // Formato: #lecciones/LIBRO_ID
  if(hash.startsWith('lecciones/')){
    const libroId=hash.split('/')[1];
    if (modoCarta() && libroId) fijarCartaLibro(libroId);
    if(libroId){
      libroActual=libros.find(l=>l.id===libroId)||null;
      if(libroActual){ verLibro(libroActual.id); return; }
    }
  }

  // Formato simple: #quotes, #favoritos, #esquemas
  const viewName=hash.split('/')[0];
  const validViews=['home','biblioteca','tu','favoritos','quotes','esquemas','repaso','test','ensayos','repaso-srs','busqueda','papel','escucha','temas'];
  if(validViews.includes(viewName)) showView(viewName,true);
}

function fraseParaGemini(){
  const sel = (window.getSelection && window.getSelection().toString() || '').trim();
  if (sel.length > 24) return sel.slice(0, 800);
  const g = (lecActual?.autocorreccion || '').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  if (g) return g.slice(0, 800);
  return ((lecActual?.titulo || '') + '. ' + (lecActual?.cuerpo || '').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')).trim().slice(0, 500);
}
function promptGemini(tipo){
  const libro = libros.find(l => l.id === lecActual?.libro_id);
  const chips = {
    hilo: 'Esta frase me ha dejado pensando. ¿Con qué otras ideas la conectas? No me hagas un resumen: hablemos.',
    semana: 'Si esto fuera verdad, ¿dónde lo vería yo el martes? Inventa escenas, no teoría.',
    pelea: '¿Qué autor se reiría o se enfadaría con esto? Ponlos a discutir.',
  };
  const q = chips[tipo] || chips.hilo;
  return [
    'Vamos a hablar, no a resumir.',
    libro ? `Libro: ${libro.titulo} — ${libro.autor}` : '',
    lecActual ? `Lección: ${lecActual.titulo}` : '',
    `Frase:\n«${fraseParaGemini()}»`,
    q,
  ].filter(Boolean).join('\n\n');
}
function abrirGemini(prompt){
  const go = () => {
    const android = /Android/i.test(navigator.userAgent || '');
    const url = 'https://gemini.google.com/app';
    if (android) {
      window.location.href = 'intent://gemini.google.com/app#Intent;scheme=https;package=com.google.android.apps.bard;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
      setTimeout(() => {
        if (document.visibilityState === 'visible') {
          try { window.open(url, '_blank'); } catch(e) {}
        }
      }, 1100);
    } else {
      window.open(url, '_blank', 'noopener');
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).then(go).catch(go);
  } else go();
}
function hablarConGemini(tipo){
  if (!lecActual) return;
  abrirGemini(promptGemini(tipo));
  toast('Prompt copiado · pega en Gemini');
}

function urlCarta(hashPath){
  const u = new URL(window.location.origin + window.location.pathname);
  u.searchParams.set('carta', '1');
  u.hash = hashPath;
  return u.toString();
}
function enviarCarta({ title, text, url }){
  if (navigator.share) {
    navigator.share({ title, text, url }).catch(() => copiarCarta(url));
  } else copiarCarta(url);
}
function copiarCarta(url){
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(()=>toast('Enlace copiado'));
  } else {
    const ta=document.createElement('textarea');
    ta.value=url; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    toast('Enlace copiado');
  }
}
/** Enlace directo a la lección: su página l/<id>.html trae la vista previa (la idea de la lección) y redirige al
    enlace de carta de siempre. Los libros ocultos y las lecciones inactivas no tienen página: siguen con el de carta.
    «b» (el libro) permite a 404.html llevar igualmente a la lección si su página aún no se ha generado. */
function urlCompartirLeccion(lec, libro){
  const carta = urlCarta(`leccion/${lec.libro_id}/${lec.id}`);
  if (typeof PaginaLeccion === 'undefined' || !libro || libro.publico === false || lec.activa === false || !PaginaLeccion.UUID.test(lec.id)) return carta;
  const u = new URL(PaginaLeccion.ruta(lec.id), window.location.origin + window.location.pathname);
  u.searchParams.set('b', lec.libro_id);
  return u.toString();
}
function compartirLeccion(){
  if(!lecActual) return;
  const libro = libros.find(l=>l.id===lecActual.libro_id);
  const idea = typeof PaginaLeccion !== 'undefined' ? PaginaLeccion.idea(lecActual, Didactica.avance) : '';
  // La idea la redacta la app (no es una cita): va sin comillas. Sin idea, la frase final de la lección, entre comillas.
  const frase = idea ? '' : ultimaFrase(lecActual.autocorreccion || lecActual.cuerpo);
  const url = urlCompartirLeccion(lecActual, libro);
  const text = [idea ? `${lecActual.titulo}\n${idea}` : (frase ? `«${frase}»` : lecActual.titulo), libro ? `${libro.titulo} — ${libro.autor}` : ''].filter(Boolean).join('\n');
  enviarCarta({ title: lecActual.titulo, text, url });
}
function compartirLibro(){
  if(!libroActual) return;
  const url = urlCarta(`lecciones/${libroActual.id}`);
  const lecsL = lecs.filter(x=>x.libro_id===libroActual.id);
  const text = Invitado.textoCompartirLibro(libroActual, Invitado.ideasDelLibro(lecsL,1), lecsL.length, lecsL.reduce((s,x)=>s+Didactica.minutosLectura(x),0));
  enviarCarta({ title: libroActual.titulo, text, url });
}

/* START */
init();
RetosUI.cargar();
TiempoUI.iniciar();
// Al volver a la pestaña o a la app, trae lo que se haya leído en el otro dispositivo.
document.addEventListener('visibilitychange', sincronizarAlVolver);
window.addEventListener('focus', sincronizarAlVolver);



/* ═══════════════════════════════════════════
   SPOTLIGHT SEARCH (APPLE STYLE)
═══════════════════════════════════════════ */
function toggleSpotlight() {
  const overlay = document.getElementById('spotlight-overlay');
  const input = document.getElementById('spotlight-input');
  if (!overlay || !input) { showView('biblioteca'); document.getElementById('search-input')?.focus(); return; }
  if (overlay.classList.contains('hidden')) {
    overlay.classList.remove('hidden');
    input.value = '';
    document.getElementById('spotlight-state').style.display = 'block';
    document.getElementById('spotlight-results').innerHTML = '';
    setTimeout(() => input.focus(), 100);
  } else {
    overlay.classList.add('hidden');
    input.blur();
  }
}

document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    toggleSpotlight();
  }
  if (e.key === 'Escape') {
    const sp = document.getElementById('spotlight-overlay');
    if (sp && !sp.classList.contains('hidden')) toggleSpotlight();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const sInput = document.getElementById('spotlight-input');
  if(sInput) {
    sInput.addEventListener('input', (e) => onSpotlightSearch(e.target.value));
  }
});

function onSpotlightSearch(v) {
  const state = document.getElementById('spotlight-state');
  const resCont = document.getElementById('spotlight-results');
  const q = v.trim();
  
  if (!q || q.length < 2) {
    state.style.display = 'block';
    state.textContent = q ? 'Escribe más para buscar...' : 'Escribe para explorar Mente fría';
    resCont.innerHTML = '';
    return;
  }
  state.style.display = 'none';
  
  // Buscar en libros y lecciones simultáneamente
  const relLibros = Buscador.libros(libros, q, titulosEs).slice(0, 4);
  const relLecs = Buscador.lecciones(lecs, q).slice(0, 6);

  let html = '';
  if(!relLibros.length && !relLecs.length) {
    state.style.display = 'block';
    state.textContent = 'Ningún resultado encontrado en el corpus.';
    resCont.innerHTML = '';
    return;
  }

  if (relLibros.length > 0) {
    html += `<div style="padding:0.5rem 1.5rem; font-size:0.65rem; color:var(--accent); text-transform:uppercase; letter-spacing:0.1em; opacity:0.8">Libros Relevantes</div>`;
    html += relLibros.map(l => {
      return `<div class="sp-result-item" onclick="toggleSpotlight(); verLibro('${l.id}')">
        <div class="sp-result-title">${hl(l.titulo, q)}</div>
        <div class="sp-result-meta">${titulosEs[l.id] ? hl(titulosEs[l.id], q) + ' · ' : ''}${hl(l.autor, q)}</div>
      </div>`;
    }).join('');
  }

  if (relLecs.length > 0) {
    html += `<div style="padding:0.5rem 1.5rem; font-size:0.65rem; color:var(--accent); text-transform:uppercase; letter-spacing:0.1em; opacity:0.8; margin-top:0.5rem;">Lecciones y Conceptos</div>`;
    const libroMap = {}; libros.forEach(lx=>libroMap[lx.id]=lx);
    html += relLecs.map(l => {
      const libro = libroMap[l.libro_id];
      const snippet = hl(Buscador.fragmento(l.cuerpo, q, 100, 250), q);

      return `<div class="sp-result-item" onclick="toggleSpotlight(); verLeccion('${l.id}')">
        <div class="sp-result-title">${hl(l.titulo, q)}</div>
        <div class="sp-result-meta">${libro ? esc(libro.titulo) : ''} ${libro ? '· '+esc(libro.autor) : ''}</div>
        ${snippet ? `<div class="sp-result-snippet">${snippet}</div>` : ''}
      </div>`;
    }).join('');
  }
  
  resCont.innerHTML = html;
}
