/**
 * Estadísticas del repaso espaciado a partir de las filas de «repaso»: lo que toca hoy (con lo atrasado),
 * los vencimientos de cada uno de los próximos días y la retención por eje (aciertos / (aciertos + fallos),
 * con los contadores que actualiza registrar_repaso: «correcto»/«integrado» suman acierto y «fallo» suma fallo;
 * «dudoso» y «pendiente» no cuentan).
 * UMD: window.SrsEstad en el navegador, module.exports en tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SrsEstad = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /** Día YYYY-MM-DD desplazado n días. */
  function sumarDias(dia, n) {
    const d = new Date(dia + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  /** 0 = lunes … 6 = domingo. */
  function diaSemana(dia) { return (new Date(dia + 'T12:00:00').getDay() + 6) % 7; }

  /**
   * o.items: filas de repaso; o.hoy: día lógico de hoy (YYYY-MM-DD); o.logico(fecha) → día lógico;
   * o.ejeDe(fila) → eje o null; o.dias: días siguientes a contar (7).
   * Solo las tarjetas activas tienen fecha de repaso; la retención usa todas.
   */
  function calcular(o) {
    const dias = o.dias || 7;
    const proximos = Array.from({ length: dias }, (_, i) => ({ dia: sumarDias(o.hoy, i + 1), n: 0 }));
    const idx = new Map(proximos.map((p, i) => [p.dia, i]));
    let hoy = 0, atrasadas = 0, activas = 0;
    const porEje = new Map();
    let aciertos = 0, fallos = 0;
    for (const r of o.items || []) {
      if (!r) continue;
      if ((r.estado || 'activa') === 'activa' && r.proxima_revision) {
        activas++;
        const d = o.logico(r.proxima_revision);
        if (d && d <= o.hoy) { hoy++; if (d < o.hoy) atrasadas++; }
        else if (d && idx.has(d)) proximos[idx.get(d)].n++;
      }
      const a = Math.max(0, +r.veces_correcta || 0), f = Math.max(0, +r.veces_incorrecta || 0);
      if (!a && !f) continue;
      aciertos += a; fallos += f;
      const eje = o.ejeDe(r) || 'Sin eje';
      const e = porEje.get(eje) || { eje, aciertos: 0, fallos: 0, tarjetas: 0 };
      e.aciertos += a; e.fallos += f; e.tarjetas++;
      porEje.set(eje, e);
    }
    const pct = (a, f) => (a + f ? Math.round(a / (a + f) * 100) : null);
    const retencion = [...porEje.values()]
      .map(e => ({ ...e, respuestas: e.aciertos + e.fallos, pct: pct(e.aciertos, e.fallos) }))
      .sort((x, y) => y.respuestas - x.respuestas || x.eje.localeCompare(y.eje, 'es'));
    return {
      hoy, atrasadas, activas,
      proximos, totalProximos: proximos.reduce((s, p) => s + p.n, 0),
      retencion, total: { aciertos, fallos, respuestas: aciertos + fallos, pct: pct(aciertos, fallos) },
    };
  }

  return { calcular, sumarDias, diaSemana };
});
