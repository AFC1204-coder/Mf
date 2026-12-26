#!/usr/bin/env node
/**
 * Estado de los audios grabados frente al texto actual de las lecciones públicas.
 *
 *   node tools/audio/estado.js                      → resumen (sale con código 1 si falta algo)
 *   node tools/audio/estado.js --exportar f.json    → textos pendientes de grabar, para tools/audio/grabar.py
 *   node tools/audio/estado.js --indice carpeta     → añade a datos/audios.json los MP3 de la carpeta que YA estén subidos
 *
 * Una lección está pendiente si no tiene entrada en el índice o si su texto cambió después de grabarla (lib/audio.js → huella).
 * Con --indice solo se anota un audio si el almacenamiento público responde con el mismo tamaño que el fichero local:
 * así el índice nunca apunta a un audio que no existe o a la grabación antigua.
 * En este entorno: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const Audio = require('../../lib/audio.js');

const RAIZ = path.join(__dirname, '..', '..');
const INDICE = path.join(RAIZ, 'datos', 'audios.json');
const VOZ = 'a598dc';   // marca de la voz (en-AU-WilliamMultilingualNeural, -12 %): entra en la clave de caché del audio

/** Lecciones sin audio y lecciones cuyo audio dice un texto antiguo. */
function clasificar(lecs, indice) {
  const sin = [], caducadas = [];
  for (const l of lecs) {
    const e = indice.lecciones[l.id];
    if (!e) sin.push(l);
    else if (e.h !== Audio.huella(l)) caducadas.push(l);
  }
  return { sin, caducadas };
}

/** El texto que se lee en voz alta. */
const guion = l => [`Lección ${l.orden}: ${String(l.titulo || '').trim()}.`, String(l.cuerpo || '').trim(), String(l.autocorreccion || '').trim()].filter(Boolean).join('\n\n');

async function lecciones() {
  const app = fs.readFileSync(path.join(RAIZ, 'app.js'), 'utf8');
  const url = app.match(/const SB_URL = '([^']+)'/)[1], clave = app.match(/const SB_KEY = '([^']+)'/)[1];
  const todo = async ruta => {
    const filas = [];
    for (let off = 0; ; off += 1000) {
      const r = await fetch(`${url}/rest/v1/${ruta}&limit=1000&offset=${off}`, { headers: { apikey: clave, Authorization: `Bearer ${clave}` } });
      if (!r.ok) throw new Error(`Supabase ${r.status}`);
      const p = await r.json();
      filas.push(...p);
      if (p.length < 1000) return filas;
    }
  };
  const libros = new Set((await todo('libros?select=id&publico=eq.true&order=id')).map(b => b.id));
  return (await todo('lecciones?select=id,libro_id,orden,titulo,cuerpo,autocorreccion&activa=eq.true&order=id')).filter(l => libros.has(l.libro_id));
}

async function enParalelo(lista, n, f) {
  const cola = [...lista];
  await Promise.all(Array.from({ length: n }, async () => { while (cola.length) await f(cola.shift()); }));
}

async function main() {
  const [modo, arg] = process.argv.slice(2);
  const indice = JSON.parse(fs.readFileSync(INDICE, 'utf8'));
  const lecs = await lecciones();
  const { sin, caducadas } = clasificar(lecs, indice);

  if (modo === '--exportar') {
    fs.writeFileSync(arg, JSON.stringify([...sin, ...caducadas].map(l => ({ id: l.id, h: Audio.huella(l), texto: guion(l) }))));
    console.log(`${sin.length + caducadas.length} lecciones exportadas a ${arg}`);
    return;
  }
  if (modo === '--indice') {
    let anotadas = 0, sinSubir = 0;
    await enParalelo([...sin, ...caducadas], 12, async l => {
      const f = path.join(arg, `${l.id.toLowerCase()}.mp3`), hf = f.replace(/\.mp3$/, '.h');
      // El .h guarda la huella del texto que se grabó: si el texto cambió después, esa grabación tampoco vale.
      if (!fs.existsSync(f) || !fs.existsSync(hf) || fs.readFileSync(hf, 'utf8').trim() !== Audio.huella(l)) return;
      const b = fs.statSync(f).size;
      const r = await fetch(`${indice.base}${l.id.toLowerCase()}.mp3`, { method: 'HEAD', cache: 'no-store' });
      if (!r.ok || Number(r.headers.get('content-length')) !== b) { sinSubir++; return; }
      const s = Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()));
      indice.lecciones[l.id] = { b, h: Audio.huella(l), r: VOZ, s };
      anotadas++;
    });
    if (anotadas) {
      indice.lecciones = Object.fromEntries(Object.entries(indice.lecciones).sort(([a], [b]) => (a < b ? -1 : 1)));
      fs.writeFileSync(INDICE, JSON.stringify(indice, null, 1) + '\n');
    }
    console.log(`${anotadas} audios anotados · ${sinSubir} grabados pero sin subir (o con la versión antigua)`);
    return;
  }
  console.log(`${lecs.length} lecciones públicas · ${sin.length} sin audio · ${caducadas.length} con el audio caducado (el texto cambió después de grabarlo)`);
  if (sin.length || caducadas.length) process.exitCode = 1;
}

module.exports = { clasificar, guion };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(2); });
