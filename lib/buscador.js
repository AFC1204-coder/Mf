/**
 * Buscador de libros y lecciones: ignora tildes y mayúsculas, acepta las palabras en cualquier orden, perdona una errata
 * y ordena por dónde aparece lo buscado (título > autor > idea > texto). Funciones puras, sin DOM.
 * Conoce los títulos publicados en español de los libros guardados en inglés (datos/titulos-es.json).
 *
 * UMD: window.Buscador en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Buscador = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VACIAS = new Set(('el la los las un una unos unas de del al a y e o u en con por para que se su sus lo es ' +
    'the of and to in for on is an').split(' '));
  const MIN_ERRATA = 5;   // por debajo, una letra distinta suele ser otra palabra

  /** Minúsculas y sin tildes ni diéresis. */
  const plano = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  /** Palabras separadas por un espacio, con otro delante: así « palabra» solo encaja al comienzo de una palabra. */
  const campo = s => ' ' + plano(s).replace(/[^a-z0-9]+/g, ' ').trim();

  /** Palabras que cuentan de lo escrito. Si solo hay artículos y preposiciones, se usan tal cual. */
  function terminos(consulta) {
    const t = campo(consulta).trim().split(' ').filter(Boolean);
    const utiles = t.filter(x => !VACIAS.has(x));
    return [...new Set(utiles.length ? utiles : t)];
  }

  /** ¿Se pasa de una palabra a otra con una sola errata (cambiar, quitar, añadir o intercambiar una letra)? */
  function casiIgual(a, b) {
    if (a === b) return true;
    const d = a.length - b.length;
    if (Math.abs(d) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (d === 0) {
      if (a.slice(i + 1) === b.slice(i + 1)) return true;
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
    }
    return d > 0 ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  /** 3 = palabra entera, 2 = comienzo de palabra, 1 = dentro de una palabra, 0.5 = con una errata, 0 = no está. */
  function encaje(texto, t, errata) {
    const i = texto.indexOf(' ' + t);
    if (i >= 0) {
      const fin = texto[i + 1 + t.length];
      if (fin === undefined || fin === ' ' || (texto + ' ').includes(' ' + t + ' ')) return 3;
      return 2;
    }
    if (t.length >= 4 && texto.includes(t)) return 1;
    if (errata && t.length >= MIN_ERRATA && texto.split(' ').some(p => p.length >= MIN_ERRATA - 1 && casiIgual(t, p))) return 0.5;
    return 0;
  }

  /** Suma de cada término en su mejor campo; 0 si falta alguno. `campos` = [[texto, peso], …]. */
  function puntuar(campos, ts, frase, errata) {
    let total = 0;
    for (const t of ts) {
      let mejor = 0;
      for (const [texto, peso, sinErrata] of campos) mejor = Math.max(mejor, encaje(texto, t, errata && !sinErrata) * peso);
      if (!mejor) return 0;
      total += mejor;
    }
    // La frase tal cual vale más que las mismas palabras sueltas; y si es el título entero, más todavía.
    for (const [texto, peso] of campos) {
      if (texto === frase) total += 6 * peso;
      else if (ts.length > 1 && texto.includes(frase)) total += 3 * peso;
    }
    return total;
  }

  const cacheLibro = new WeakMap(), cacheLec = new WeakMap();
  function camposLibro(l, es) {
    let c = cacheLibro.get(l);
    if (!c || c.es !== es) {
      const principal = campo(String(l.titulo || '').split(':')[0]);
      c = { es, v: [[principal, 10], [campo(es), 10], [campo(l.titulo), 8], [campo(l.autor), 7], [campo(`${l.eje_principal || ''} ${l.sub_eje || ''} ${l.eje || ''}`), 2, true]] };
      cacheLibro.set(l, c);
    }
    return c.v;
  }
  function camposLec(l) {
    let c = cacheLec.get(l);
    if (!c || c.cuerpo !== l.cuerpo) {   // el texto completo puede llegar después (carga por fases)
      c = { cuerpo: l.cuerpo, v: [[campo(l.titulo), 6], [campo(l.idea_clave), 3, true], [campo(l.cuerpo), 1, true], [campo(l.aplicacion_practica), 1, true]] };
      cacheLec.set(l, c);
    }
    return c.v;
  }

  function buscar(lista, consulta, camposDe) {
    const ts = terminos(consulta);
    if (!ts.length) return [];
    const frase = campo(consulta);
    for (const errata of [false, true]) {
      const r = [];
      lista.forEach((x, i) => { const p = puntuar(camposDe(x), ts, frase, errata); if (p) r.push({ x, p, i }); });
      if (r.length) return r.sort((a, b) => b.p - a.p || a.i - b.i).map(e => e.x);
    }
    return [];
  }

  /** Libros que encajan, del mejor al peor. `titulosEs`: {idLibro: título en español}. */
  const libros = (lista, consulta, titulosEs = {}) => buscar(lista || [], consulta, l => camposLibro(l, titulosEs[l.id] || ''));

  /** Lecciones que encajan, de la mejor a la peor. */
  const lecciones = (lista, consulta) => buscar(lista || [], consulta, camposLec);

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /** Tramos [inicio, fin) del texto original que corresponden a lo buscado, aunque cambien tildes o mayúsculas. */
  function tramos(texto, consulta) {
    const s = String(texto == null ? '' : texto);
    let p = '';
    const pos = [];
    for (let i = 0; i < s.length; i++) for (const ch of plano(s[i]) || '') { p += ch; pos.push(i); }
    const r = [];
    for (const t of terminos(consulta)) {
      for (let i = p.indexOf(t); i >= 0; i = p.indexOf(t, i + t.length)) {
        const comienza = i === 0 || !/[a-z0-9]/.test(p[i - 1]);
        if (comienza || t.length >= 4) r.push([pos[i], pos[i + t.length - 1] + 1]);
      }
    }
    r.sort((a, b) => a[0] - b[0]);
    const u = [];
    for (const [a, b] of r) { const z = u[u.length - 1]; if (z && a <= z[1]) z[1] = Math.max(z[1], b); else u.push([a, b]); }
    return u;
  }

  /** HTML seguro con lo buscado marcado. */
  function resaltar(texto, consulta) {
    const s = String(texto == null ? '' : texto);
    let out = '', i = 0;
    for (const [a, b] of tramos(s, consulta)) { out += esc(s.slice(i, a)) + '<mark class="hl">' + esc(s.slice(a, b)) + '</mark>'; i = b; }
    return out + esc(s.slice(i));
  }

  /** Trozo de texto alrededor de la primera coincidencia ('' si no hay ninguna). */
  function fragmento(texto, consulta, antes = 60, despues = 120) {
    const s = String(texto == null ? '' : texto), t = tramos(s, consulta);
    if (!t.length) return '';
    let a = Math.max(0, t[0][0] - antes), b = Math.min(s.length, t[0][1] + despues);
    while (a > 0 && a < t[0][0] && /\S/.test(s[a - 1])) a++;      // sin partir palabras
    while (b < s.length && b > t[0][1] && /\S/.test(s[b])) b--;
    return (a > 0 ? '…' : '') + s.slice(a, b).trim() + (b < s.length ? '…' : '');
  }

  return { plano, terminos, casiIgual, libros, lecciones, resaltar, fragmento };
});
