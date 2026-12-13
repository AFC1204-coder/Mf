import { describe, it, expect } from 'vitest';
const S = require('../lib/srs-estad.js');
const Dia = require('../lib/dia.js');

const HOY = '2026-12-13';
const logico = f => Dia.logico(f);
const local = (dia, h) => new Date(`${dia}T${String(h).padStart(2, '0')}:00:00`).toISOString();
const ejes = { a: 'Mente', b: 'Economía' };

describe('SrsEstad', () => {
  it('días: suma y día de la semana (lunes = 0)', () => {
    expect(S.sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(S.sumarDias('2026-03-28', 2)).toBe('2026-03-30');   // cambio de hora
    expect(S.diaSemana('2026-12-14')).toBe(0);
    expect(S.diaSemana('2026-12-13')).toBe(6);
  });
  it('cuenta lo de hoy (con lo atrasado) y cada uno de los 7 días siguientes', () => {
    const items = [
      { proxima_revision: local('2026-12-10', 12) },             // atrasada
      { proxima_revision: local('2026-12-13', 20) },             // hoy
      { proxima_revision: local('2026-12-14', 2) },              // 02:00 del 14 = aún día lógico 13
      { proxima_revision: local('2026-12-14', 9) },              // mañana
      { proxima_revision: local('2026-12-20', 9) },              // día 7
      { proxima_revision: local('2026-12-21', 9) },              // fuera de la ventana
      { proxima_revision: local('2026-12-14', 9), estado: 'dormida' }, // no programada
    ];
    const r = S.calcular({ items, hoy: HOY, logico, ejeDe: () => null });
    expect(r.hoy).toBe(3);
    expect(r.atrasadas).toBe(1);
    expect(r.activas).toBe(6);
    expect(r.proximos.map(p => p.dia)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
    expect(r.proximos.map(p => p.n)).toEqual([1, 0, 0, 0, 0, 0, 1]);
    expect(r.totalProximos).toBe(2);
  });
  it('retención por eje = aciertos / (aciertos + fallos), ordenada por respuestas', () => {
    const items = [
      { libro: 'a', veces_correcta: 3, veces_incorrecta: 1 },
      { libro: 'a', veces_correcta: 4, veces_incorrecta: 0 },
      { libro: 'b', veces_correcta: 1, veces_incorrecta: 2 },
      { libro: 'b', veces_correcta: 0, veces_incorrecta: 0 },   // sin respuestas: no cuenta
      { libro: 'x', veces_correcta: 1, veces_incorrecta: 0 },
    ];
    const r = S.calcular({ items, hoy: HOY, logico, ejeDe: i => ejes[i.libro] || null });
    expect(r.retencion).toEqual([
      { eje: 'Mente', aciertos: 7, fallos: 1, tarjetas: 2, respuestas: 8, pct: 88 },
      { eje: 'Economía', aciertos: 1, fallos: 2, tarjetas: 1, respuestas: 3, pct: 33 },
      { eje: 'Sin eje', aciertos: 1, fallos: 0, tarjetas: 1, respuestas: 1, pct: 100 },
    ]);
    expect(r.total).toEqual({ aciertos: 9, fallos: 3, respuestas: 12, pct: 75 });
  });
  it('sin datos no rompe', () => {
    const r = S.calcular({ items: [], hoy: HOY, logico, ejeDe: () => null });
    expect(r).toMatchObject({ hoy: 0, atrasadas: 0, totalProximos: 0, retencion: [], total: { pct: null } });
  });
});
