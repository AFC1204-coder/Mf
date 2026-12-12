/**
 * «Lo que te llevaste» — resumen semanal de contenido (no de cifras): las ideas que guardaste, las lecciones
 * que leíste, lo que fallaste en el repaso (con la respuesta) y una idea de la semana.
 * Fuentes: `prog` (lecciones leídas, sincronizado con la base) y un registro local de lo que pasa en el
 * dispositivo («Me quedo con esto» y respuestas de repaso).
 * Lógica pura (sin red ni DOM). UMD: window.Semana en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Semana = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX = 400;            // entradas como mucho en el registro local
  const GUARDAR_DIAS = 63;    // nueve semanas: basta para ver esta y la anterior con margen
  const MAX_FALLOS = 6;

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /** Suma días a un YYYY-MM-DD. */
  function mover(dia, n) {
    const d = new Date(dia + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return iso(d);
  }

  /** Añade una entrada al registro: { t:'guardada', lec } | { t:'respuesta', ok, preg, resp, expl, lec_titulo, libro }. */
  function apuntar(log, e, ahora) {
    const ts = ahora || new Date().toISOString();
    const lim = Date.parse(ts) - GUARDAR_DIAS * 864e5;
    const prev = (Array.isArray(log) ? log : []).filter(x => x && x.ts && Date.parse(x.ts) >= lim);
    if (!e || !e.t) return prev.slice(-MAX);
    return prev.concat(Object.assign({}, e, { ts })).slice(-MAX);
  }

  const texto = s => String(s || '').trim();

  /**
   * o: { prog, log, lecs, libros, ini (lunes YYYY-MM-DD), diaDe (fecha ISO → día lógico YYYY-MM-DD) }
   */
  function resumir(o) {
    const ini = o.ini, fin = mover(ini, 7);
    const diaDe = o.diaDe || (f => String(f).slice(0, 10));
    const enSemana = f => { if (!f) return false; const d = diaDe(f); return d >= ini && d < fin; };
    const porId = new Map((o.lecs || []).map(l => [l.id, l]));
    const librosPorId = new Map((o.libros || []).map(b => [b.id, b]));
    const conLibro = l => Object.assign({}, l, { libro: librosPorId.get(l.libro_id) || null });
    const recientes = (arr, fecha) => arr.slice().sort((a, b) => String(fecha(b)).localeCompare(String(fecha(a))));

    const vistos = new Set();
    const leidas = [];
    recientes((o.prog || []).filter(p => p && p.tipo === 'leccion' && enSemana(p.fecha)), p => p.fecha).forEach(p => {
      if (vistos.has(p.item_id)) return;
      vistos.add(p.item_id);
      const l = porId.get(p.item_id);
      if (l) leidas.push(conLibro(l));
    });

    const log = (o.log || []).filter(x => x && enSemana(x.ts));
    const vg = new Set();
    const guardadas = [];
    recientes(log.filter(x => x.t === 'guardada'), x => x.ts).forEach(x => {
      if (vg.has(x.lec)) return;
      vg.add(x.lec);
      const l = porId.get(x.lec);
      if (l) guardadas.push(conLibro(l));
    });

    const resp = log.filter(x => x.t === 'respuesta');
    const aciertos = resp.filter(x => x.ok).length;
    const vf = new Set();
    const fallos = [];
    recientes(resp.filter(x => !x.ok && texto(x.preg)), x => x.ts).forEach(x => {
      const k = texto(x.preg);
      if (vf.has(k)) return;
      vf.add(k);
      fallos.push({ preg: k, resp: texto(x.resp), expl: texto(x.expl), lec_titulo: texto(x.lec_titulo), libro: texto(x.libro) });
    });

    // Idea de la semana: lo último que guardaste; si no, lo último que leíste. Solo si tiene idea clave.
    const idea = guardadas.concat(leidas).find(l => texto(l.idea_clave)) || null;

    return {
      ini, fin: mover(ini, 6), idea, guardadas, leidas,
      aciertos, nFallos: resp.length - aciertos, fallos: fallos.slice(0, MAX_FALLOS),
      vacia: !leidas.length && !guardadas.length && !resp.length
    };
  }

  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  /** «8–14 dic» o «29 dic – 4 ene». */
  function rango(ini) {
    const a = new Date(ini + 'T12:00:00'), b = new Date(mover(ini, 6) + 'T12:00:00');
    return a.getMonth() === b.getMonth()
      ? `${a.getDate()}–${b.getDate()} ${MESES[b.getMonth()]}`
      : `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]}`;
  }

  return { MAX, GUARDAR_DIAS, mover, apuntar, resumir, rango };
});
