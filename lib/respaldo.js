/**
 * Copia de seguridad del progreso personal en JSON: lecciones leídas y respuestas (progreso), repaso espaciado (repaso),
 * favoritos e ideas guardadas (favoritos_usuario), notas y listas.
 * Funciones puras: construir el archivo, validarlo y planificar la importación (qué se añade y qué se sobrescribe).
 * La importación combina: nunca borra nada de la cuenta.
 * UMD: window.Respaldo en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Respaldo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FORMATO = 'mente-fria-respaldo';
  const VERSION = 1;
  const MAX_FILAS = 200000;
  const MAX_NOTA = 20000;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const TIPOS_PROG = ['leccion', 'pregunta', 'relectura'];
  const RESULTADOS = ['correcta', 'incorrecta', null];   // hay filas antiguas sin resultado
  const TIPOS_FAV = ['libro', 'leccion', 'cita'];
  const MODOS = ['quiz', 'reflexion'];
  const ESTADOS = ['activa', 'dormida', 'asentada'];

  const esUuid = v => typeof v === 'string' && UUID.test(v);
  const fechaIso = v => { if (v == null || v === '') return null; const t = Date.parse(v); return Number.isFinite(t) ? new Date(t).toISOString() : undefined; };
  const entero = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

  /** Archivo de respaldo a partir de las filas leídas de la cuenta. */
  function construir(o) {
    const d = o || {};
    const prog = (d.progreso || []).map(r => ({ tipo: r.tipo, item_id: r.item_id, resultado: r.resultado == null ? null : r.resultado, fecha: r.fecha }));
    const rep = (d.repaso || []).map(r => ({
      modo: r.modo, pregunta_id: r.pregunta_id || null, leccion_id: r.leccion_id || null, nivel: r.nivel,
      proxima_revision: r.proxima_revision, ultima_revision: r.ultima_revision || null,
      veces_correcta: r.veces_correcta || 0, veces_incorrecta: r.veces_incorrecta || 0, estado: r.estado || 'activa', created_at: r.created_at || null,
    }));
    return {
      formato: FORMATO, version: VERSION,
      creado: new Date(d.ahora == null ? Date.now() : d.ahora).toISOString(),
      usuario: d.usuario || '',
      datos: {
        progreso: prog,
        repaso: rep,
        favoritos: (d.favoritos || []).map(r => ({ tipo: r.tipo, item_id: r.item_id })),
        notas: (d.notas || []).map(r => ({ leccion_id: r.leccion_id, texto: r.texto || '', updated_at: r.updated_at || null })),
        listas: Array.isArray(d.listas) ? d.listas : [],
      },
    };
  }

  /**
   * Comprueba el archivo y devuelve solo lo válido. Un archivo con otro formato, otra versión o sin datos
   * se rechaza entero; las filas sueltas incorrectas se descartan y se cuentan en «descartadas».
   * normalizarListas (opcional) limpia las listas con las mismas reglas que la app (lib/listas.js).
   */
  function validar(obj, normalizarListas) {
    const errores = [];
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, errores: ['El archivo no es un respaldo de Mente fría.'] };
    if (obj.formato !== FORMATO) return { ok: false, errores: ['El archivo no es un respaldo de Mente fría.'] };
    if (obj.version !== VERSION) return { ok: false, errores: [`Versión de respaldo no admitida (${String(obj.version)}).`] };
    const d = obj.datos;
    if (!d || typeof d !== 'object') return { ok: false, errores: ['El respaldo no trae datos.'] };
    const arr = k => (Array.isArray(d[k]) ? d[k] : (d[k] == null ? [] : null));
    const brutos = {};
    for (const k of ['progreso', 'repaso', 'favoritos', 'notas', 'listas']) {
      brutos[k] = arr(k);
      if (brutos[k] === null) errores.push(`«${k}» debería ser una lista.`);
      else if (brutos[k].length > MAX_FILAS) errores.push(`«${k}» tiene demasiadas filas.`);
    }
    if (errores.length) return { ok: false, errores };

    const descartadas = { progreso: 0, repaso: 0, favoritos: 0, notas: 0, listas: 0 };
    const progreso = [];
    for (const r of brutos.progreso) {
      const f = r && fechaIso(r.fecha);
      if (!r || !TIPOS_PROG.includes(r.tipo) || !esUuid(r.item_id) || !RESULTADOS.includes(r.resultado === undefined ? null : r.resultado) || !f) { descartadas.progreso++; continue; }
      progreso.push({ tipo: r.tipo, item_id: r.item_id.toLowerCase(), resultado: r.resultado == null ? null : r.resultado, fecha: f });
    }
    const repaso = [], vistosRep = new Set();
    for (const r of brutos.repaso) {
      const ok = r && MODOS.includes(r.modo) && entero(r.nivel, 0, 4)
        && (r.modo === 'quiz' ? esUuid(r.pregunta_id) && !r.leccion_id : esUuid(r.leccion_id) && !r.pregunta_id)
        && fechaIso(r.proxima_revision) && fechaIso(r.ultima_revision) !== undefined && fechaIso(r.created_at) !== undefined
        && entero(r.veces_correcta || 0, 0, 1e6) && entero(r.veces_incorrecta || 0, 0, 1e6)
        && ESTADOS.includes(r.estado || 'activa');
      const k = ok && (r.modo === 'quiz' ? 'p:' + r.pregunta_id.toLowerCase() : 'l:' + r.leccion_id.toLowerCase());
      if (!ok || vistosRep.has(k)) { descartadas.repaso++; continue; }
      vistosRep.add(k);
      repaso.push({
        modo: r.modo, pregunta_id: r.modo === 'quiz' ? r.pregunta_id.toLowerCase() : null, leccion_id: r.modo === 'reflexion' ? r.leccion_id.toLowerCase() : null,
        nivel: r.nivel, proxima_revision: fechaIso(r.proxima_revision), ultima_revision: fechaIso(r.ultima_revision),
        veces_correcta: r.veces_correcta || 0, veces_incorrecta: r.veces_incorrecta || 0, estado: r.estado || 'activa',
        ...(fechaIso(r.created_at) ? { created_at: fechaIso(r.created_at) } : {}),
      });
    }
    const favoritos = [], vistosFav = new Set();
    for (const r of brutos.favoritos) {
      const ok = r && TIPOS_FAV.includes(r.tipo) && typeof r.item_id === 'string' && r.item_id.length > 0 && r.item_id.length <= 500;
      const k = ok && r.tipo + ':' + r.item_id;
      if (!ok || vistosFav.has(k)) { descartadas.favoritos++; continue; }
      vistosFav.add(k);
      favoritos.push({ tipo: r.tipo, item_id: r.item_id });
    }
    const notas = [], vistosNota = new Set();
    for (const r of brutos.notas) {
      const ok = r && esUuid(r.leccion_id) && typeof r.texto === 'string' && r.texto.length <= MAX_NOTA && fechaIso(r.updated_at) !== undefined;
      if (!ok || vistosNota.has(r.leccion_id.toLowerCase())) { descartadas.notas++; continue; }
      vistosNota.add(r.leccion_id.toLowerCase());
      notas.push({ leccion_id: r.leccion_id.toLowerCase(), texto: r.texto, updated_at: fechaIso(r.updated_at) || null });
    }
    const listas = typeof normalizarListas === 'function' ? normalizarListas(brutos.listas) : brutos.listas.filter(l => l && typeof l.id === 'string' && typeof l.nombre === 'string');
    descartadas.listas = brutos.listas.length - listas.length;

    const datos = { progreso, repaso, favoritos, notas, listas };
    const total = progreso.length + repaso.length + favoritos.length + notas.length + listas.length;
    if (!total) return { ok: false, errores: ['El respaldo no contiene nada que importar.'], descartadas };
    return { ok: true, errores: [], datos, descartadas, creado: fechaIso(obj.creado) || null, usuario: typeof obj.usuario === 'string' ? obj.usuario : '' };
  }

  const claveProg = r => r.tipo + '|' + String(r.item_id).toLowerCase() + '|' + r.resultado + '|' + fechaIso(r.fecha);
  const claveRep = r => (r.modo === 'quiz' ? 'p:' + String(r.pregunta_id).toLowerCase() : 'l:' + String(r.leccion_id).toLowerCase());

  /**
   * Qué hará la importación frente a lo que ya hay en la cuenta (actual: mismas claves que «datos»).
   * - progreso: añade los registros que no estén (mismo tipo, elemento, resultado y fecha).
   * - repaso y notas: añade las nuevas y SOBRESCRIBE las que ya existan con los valores del archivo.
   * - favoritos: añade los que falten.
   * - listas: añade las nuevas y sobrescribe las del mismo identificador.
   */
  function planificar(datos, actual) {
    const a = actual || {};
    const hayProg = new Set((a.progreso || []).map(claveProg));
    const progreso = datos.progreso.filter(r => !hayProg.has(claveProg(r)));
    const repActual = new Map((a.repaso || []).map(r => [claveRep(r), r]));
    const repaso = datos.repaso;
    const repSobrescribe = repaso.filter(r => {
      const x = repActual.get(claveRep(r));
      return x && (x.nivel !== r.nivel || fechaIso(x.proxima_revision) !== r.proxima_revision || (x.estado || 'activa') !== r.estado
        || (x.veces_correcta || 0) !== r.veces_correcta || (x.veces_incorrecta || 0) !== r.veces_incorrecta);
    }).length;
    const repNuevas = repaso.filter(r => !repActual.has(claveRep(r))).length;
    const hayFav = new Set((a.favoritos || []).map(r => r.tipo + ':' + r.item_id));
    const favoritos = datos.favoritos.filter(r => !hayFav.has(r.tipo + ':' + r.item_id));
    const notasActual = new Map((a.notas || []).map(r => [String(r.leccion_id).toLowerCase(), r.texto || '']));
    const notas = datos.notas.filter(r => notasActual.get(r.leccion_id) !== r.texto);
    const notasSobrescribe = notas.filter(r => notasActual.has(r.leccion_id) && notasActual.get(r.leccion_id) !== '').length;
    const listasActual = new Map((a.listas || []).map(l => [l.id, JSON.stringify(l)]));
    const listasCambian = datos.listas.filter(l => listasActual.get(l.id) !== JSON.stringify(l));
    const listasSobrescribe = listasCambian.filter(l => listasActual.has(l.id)).length;
    // Listas resultantes: las actuales (con las del archivo encima, mismo id) y las nuevas al final.
    const porId = new Map(datos.listas.map(l => [l.id, l]));
    const listas = (a.listas || []).map(l => porId.get(l.id) || l).concat(datos.listas.filter(l => !listasActual.has(l.id)));
    return {
      escribir: { progreso, repaso, favoritos, notas, listas, cambiaListas: listasCambian.length > 0 },
      resumen: {
        leccionesNuevas: new Set(progreso.filter(r => r.tipo === 'leccion' && r.resultado === 'correcta').map(r => r.item_id)).size,
        progresoNuevo: progreso.length,
        repasoNuevas: repNuevas, repasoSobrescribe: repSobrescribe,
        favoritosNuevos: favoritos.filter(r => r.tipo !== 'cita').length, ideasNuevas: favoritos.filter(r => r.tipo === 'cita').length,
        notasNuevas: notas.length - notasSobrescribe, notasSobrescribe,
        listasNuevas: listasCambian.length - listasSobrescribe, listasSobrescribe,
      },
    };
  }

  /** Texto de confirmación en español a partir del resumen. */
  function textoConfirmacion(r) {
    const n = (k, s, p) => `${k} ${k === 1 ? s : p}`;
    const anade = [];
    if (r.leccionesNuevas) anade.push(n(r.leccionesNuevas, 'lección leída', 'lecciones leídas'));
    if (r.progresoNuevo - r.leccionesNuevas > 0) anade.push(n(r.progresoNuevo - r.leccionesNuevas, 'respuesta o relectura', 'respuestas y relecturas'));
    if (r.repasoNuevas) anade.push(n(r.repasoNuevas, 'tarjeta de repaso', 'tarjetas de repaso'));
    if (r.favoritosNuevos) anade.push(n(r.favoritosNuevos, 'favorito', 'favoritos'));
    if (r.ideasNuevas) anade.push(n(r.ideasNuevas, 'idea guardada', 'ideas guardadas'));
    if (r.notasNuevas) anade.push(n(r.notasNuevas, 'nota', 'notas'));
    if (r.listasNuevas) anade.push(n(r.listasNuevas, 'lista', 'listas'));
    const sobre = [];
    if (r.repasoSobrescribe) sobre.push(n(r.repasoSobrescribe, 'tarjeta de repaso', 'tarjetas de repaso'));
    if (r.notasSobrescribe) sobre.push(n(r.notasSobrescribe, 'nota', 'notas'));
    if (r.listasSobrescribe) sobre.push(n(r.listasSobrescribe, 'lista', 'listas'));
    if (!anade.length && !sobre.length) return '';
    let t = '';
    if (anade.length) t += `Se añadirán: ${anade.join(', ')}.\n`;
    if (sobre.length) t += `Se SOBRESCRIBIRÁN con lo del archivo: ${sobre.join(', ')}.\n`;
    return t + 'No se borra nada de tu cuenta.';
  }

  return { FORMATO, VERSION, construir, validar, planificar, textoConfirmacion };
});
