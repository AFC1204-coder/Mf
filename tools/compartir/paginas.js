#!/usr/bin/env node
/**
 * Genera l/<id>.html para cada lección activa de un libro público: la página que se comparte desde la lección,
 * con la vista previa (Open Graph) de su idea, y que redirige al enlace de carta de siempre.
 *
 *   node tools/compartir/paginas.js            → escribe l/*.html y borra las páginas de lecciones que ya no son públicas
 *   node tools/compartir/paginas.js --comprobar → solo informa de lo que cambiaría (sale con código 1 si hay cambios)
 *
 * Lee Supabase con la clave pública (anon) de app.js. Volver a ejecutarlo tras publicar libros nuevos.
 * En este entorno, Node sale por el proxy con: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
 */
const fs = require('fs');
const path = require('path');
const PaginaLeccion = require('../../lib/pagina-leccion.js');
const Didactica = require('../../lib/didactica.js');

const RAIZ = path.join(__dirname, '..', '..');
const DIR = path.join(RAIZ, 'l');
const BASE = process.env.BASE_URL || 'https://afc1204-coder.github.io/Mf/';
const app = fs.readFileSync(path.join(RAIZ, 'app.js'), 'utf8');
const SB_URL = app.match(/const SB_URL = '([^']+)'/)[1];
const SB_KEY = app.match(/const SB_KEY = '([^']+)'/)[1];

async function todo(ruta) {
  const filas = [];
  for (let off = 0; ; off += 1000) {
    const r = await fetch(`${SB_URL}/rest/v1/${ruta}&limit=1000&offset=${off}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const p = await r.json();
    filas.push(...p);
    if (p.length < 1000) return filas;
  }
}

(async () => {
  const comprobar = process.argv.includes('--comprobar');
  const libros = await todo('libros?select=id,titulo,autor&publico=eq.true&order=id');
  const porId = new Map(libros.map(l => [l.id, l]));
  const lecs = (await todo('lecciones?select=id,libro_id,titulo,cita_memorable,idea_clave,cuerpo&activa=eq.true&order=id'))
    .filter(l => porId.has(l.libro_id));
  if (!lecs.length) throw new Error('Sin lecciones: no se toca nada');
  if (!comprobar) fs.mkdirSync(DIR, { recursive: true });
  const quedan = new Set();
  let nuevas = 0, cambiadas = 0;
  for (const lec of lecs) {
    const f = path.join(RAIZ, PaginaLeccion.ruta(lec.id));
    quedan.add(path.basename(f));
    const h = PaginaLeccion.html({ lec, libro: porId.get(lec.libro_id), base: BASE, avance: Didactica.avance });
    const antes = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
    if (antes === h) continue;
    antes == null ? nuevas++ : cambiadas++;
    if (!comprobar) fs.writeFileSync(f, h);
  }
  const sobran = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(n => n.endsWith('.html') && !quedan.has(n)) : [];
  if (!comprobar) sobran.forEach(n => fs.unlinkSync(path.join(DIR, n)));
  console.log(`${lecs.length} lecciones públicas · ${nuevas} páginas nuevas · ${cambiadas} actualizadas · ${sobran.length} retiradas${comprobar ? ' (solo comprobación)' : ''}`);
  if (comprobar && (nuevas || cambiadas || sobran.length)) process.exit(1);
})().catch(e => { console.error(e.message); process.exit(2); });
