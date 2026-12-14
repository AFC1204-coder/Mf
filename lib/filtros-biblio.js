/**
 * Filtros combinables de la Biblioteca: eje, sub-eje, estado de lectura, duración total, novedades y orden.
 * Funciones puras (sin DOM): la interfaz les pasa los datos ya calculados.
 * UMD: window.FiltrosBiblio en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FiltrosBiblio = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ESTADOS = [
    { id: '', etiqueta: 'Cualquier estado' },
    { id: 'sin', etiqueta: 'Sin empezar' },
    { id: 'curso', etiqueta: 'En curso' },
    { id: 'fin', etiqueta: 'Terminados' },
  ];
  // Tramos según el reparto real del corpus (de 6 a 65 min por libro, mediana ≈ 14).
  const DURACIONES = [
    { id: '', etiqueta: 'Cualquier duración' },
    { id: 'corta', etiqueta: 'Menos de 15 min', min: 0, max: 15 },
    { id: 'media', etiqueta: '15–30 min', min: 15, max: 30 },
    { id: 'larga', etiqueta: 'Más de 30 min', min: 30, max: Infinity },
  ];
  const ORDENES = [
    { id: '', etiqueta: 'Orden habitual' },
    { id: 'recientes', etiqueta: 'Añadidos recientemente' },
  ];
  const VACIO = { eje: '', sub: '', estado: '', dur: '', orden: '', nuevos: false };

  /** 'sin' | 'curso' | 'fin' según las lecciones leídas de un libro. */
  function estadoLibro(total, hechas) {
    if (!total || !hechas) return 'sin';
    return hechas >= total ? 'fin' : 'curso';
  }

  /** Tramo de duración ('corta' | 'media' | 'larga') para unos minutos totales. */
  function tramoDuracion(min) {
    const m = +min || 0;
    for (const d of DURACIONES) if (d.id && m >= d.min && m < d.max) return d.id;
    return 'larga';
  }

  /** Normaliza lo guardado (sessionStorage) o recibido: solo valores conocidos. */
  function normalizar(o) {
    const s = o && typeof o === 'object' ? o : {};
    const val = (lista, v) => (lista.some(x => x.id === v) ? v : '');
    return {
      eje: typeof s.eje === 'string' ? s.eje : '',
      sub: typeof s.sub === 'string' && s.eje ? s.sub : '',
      estado: val(ESTADOS, s.estado),
      dur: val(DURACIONES, s.dur),
      orden: val(ORDENES, s.orden),
      nuevos: s.nuevos === true,
    };
  }

  /** ¿Hay algún filtro aparte del eje (que ya tiene su propio «Todos»)? */
  function hayExtras(f) {
    return !!(f.estado || f.dur || f.orden || f.nuevos);
  }

  /**
   * Aplica los filtros a la lista de libros. ctx da los datos de cada libro:
   *   eje(l), sub(l), progreso(l) → {total, hechas}, minutos(l), esNuevo(l), fecha(l) → ms.
   * Con «nuevos» o el orden «recientes», ordena por fecha de alta (más reciente primero; empate por título).
   */
  function aplicar(libros, filtros, ctx) {
    const f = normalizar(filtros);
    let r = (libros || []).filter(l => {
      if (f.eje && ctx.eje(l) !== f.eje) return false;
      if (f.sub && ctx.sub(l) !== f.sub) return false;
      if (f.nuevos && !ctx.esNuevo(l)) return false;
      if (f.estado) { const p = ctx.progreso(l); if (estadoLibro(p.total, p.hechas) !== f.estado) return false; }
      if (f.dur && tramoDuracion(ctx.minutos(l)) !== f.dur) return false;
      return true;
    });
    if (f.orden === 'recientes' || f.nuevos) {
      const fecha = l => { const t = ctx.fecha(l); return Number.isFinite(t) ? t : -Infinity; };
      r = r.slice().sort((a, b) => fecha(b) - fecha(a) || String(a.titulo || '').localeCompare(String(b.titulo || ''), 'es'));
    }
    return r;
  }

  return { ESTADOS, DURACIONES, ORDENES, VACIO, estadoLibro, tramoDuracion, normalizar, hayExtras, aplicar };
});
