import { describe, it, expect } from 'vitest';
import Semana from '../lib/semana.js';

const lecs = [
  { id: 'a', libro_id: 'B1', titulo: 'A', idea_clave: 'Idea A' },
  { id: 'b', libro_id: 'B1', titulo: 'B', idea_clave: '' },
  { id: 'c', libro_id: 'B2', titulo: 'C', idea_clave: 'Idea C' }
];
const libros = [{ id: 'B1', titulo: 'Libro 1' }, { id: 'B2', titulo: 'Libro 2' }];
const ini = '2026-12-07';   // lunes

describe('Semana.resumir', () => {
  it('solo cuenta lo de la semana pedida y sin repetir lecciones', () => {
    const prog = [
      { tipo: 'leccion', item_id: 'a', fecha: '2026-12-08T10:00:00Z' },
      { tipo: 'leccion', item_id: 'a', fecha: '2026-12-09T10:00:00Z' },
      { tipo: 'leccion', item_id: 'c', fecha: '2026-12-01T10:00:00Z' },   // semana anterior
      { tipo: 'pregunta', item_id: 'b', fecha: '2026-12-08T10:00:00Z' }
    ];
    const r = Semana.resumir({ prog, log: [], lecs, libros, ini });
    expect(r.leidas.map(l => l.id)).toEqual(['a']);
    expect(r.leidas[0].libro.titulo).toBe('Libro 1');
    expect(r.fin).toBe('2026-12-13');
  });

  it('la idea de la semana es lo último guardado con idea clave; si no, lo leído', () => {
    const log = [
      { t: 'guardada', lec: 'b', ts: '2026-12-10T10:00:00Z' },   // sin idea clave: no vale
      { t: 'guardada', lec: 'c', ts: '2026-12-09T10:00:00Z' }
    ];
    const prog = [{ tipo: 'leccion', item_id: 'a', fecha: '2026-12-11T10:00:00Z' }];
    expect(Semana.resumir({ prog, log, lecs, libros, ini }).idea.id).toBe('c');
    expect(Semana.resumir({ prog, log: [], lecs, libros, ini }).idea.id).toBe('a');
  });

  it('respuestas: cuenta aciertos y fallos y lista los fallos sin repetir', () => {
    const f = (ok, preg, ts) => ({ t: 'respuesta', ok, preg, resp: 'R', expl: 'E', ts });
    const log = [f(true, 'P1', '2026-12-08T09:00:00Z'), f(false, 'P2', '2026-12-08T10:00:00Z'), f(false, 'P2', '2026-12-09T10:00:00Z'), f(false, 'P3', '2026-11-30T10:00:00Z')];
    const r = Semana.resumir({ prog: [], log, lecs, libros, ini });
    expect(r.aciertos).toBe(1);
    expect(r.nFallos).toBe(2);
    expect(r.fallos.map(x => x.preg)).toEqual(['P2']);
    expect(r.vacia).toBe(false);
  });

  it('semana vacía y lecciones que ya no existen', () => {
    const r = Semana.resumir({ prog: [{ tipo: 'leccion', item_id: 'zz', fecha: '2026-12-08T10:00:00Z' }], log: [], lecs, libros, ini });
    expect(r.leidas).toEqual([]);
    expect(r.idea).toBeNull();
    expect(r.vacia).toBe(true);
  });

  it('usa el día lógico que se le pasa (corte a las 04:00)', () => {
    const prog = [{ tipo: 'leccion', item_id: 'a', fecha: '2026-12-07T02:00:00' }];   // lunes de madrugada = domingo
    const diaDe = f => (f.startsWith('2026-12-07T02') ? '2026-12-06' : f.slice(0, 10));
    expect(Semana.resumir({ prog, log: [], lecs, libros, ini, diaDe }).leidas).toEqual([]);
  });
});

describe('Semana.apuntar', () => {
  it('añade con fecha, olvida lo de hace más de nueve semanas y tiene tope', () => {
    const viejo = { t: 'guardada', lec: 'a', ts: '2026-09-01T00:00:00Z' };
    const log = Semana.apuntar([viejo], { t: 'guardada', lec: 'c' }, '2026-12-12T10:00:00Z');
    expect(log).toEqual([{ t: 'guardada', lec: 'c', ts: '2026-12-12T10:00:00Z' }]);
    let l = [];
    for (let i = 0; i < Semana.MAX + 20; i++) l = Semana.apuntar(l, { t: 'respuesta', ok: true, preg: 'p' + i }, '2026-12-12T10:00:00Z');
    expect(l.length).toBe(Semana.MAX);
    expect(l[l.length - 1].preg).toBe('p' + (Semana.MAX + 19));
  });
  it('tolera un registro estropeado', () => {
    expect(Semana.apuntar(null, { t: 'guardada', lec: 'a' }, '2026-12-12T10:00:00Z').length).toBe(1);
    expect(Semana.apuntar([null, 3], null, '2026-12-12T10:00:00Z')).toEqual([]);
  });
});

describe('Semana.rango', () => {
  it('mismo mes y cambio de mes', () => {
    expect(Semana.rango('2026-12-07')).toBe('7–13 dic');
    expect(Semana.rango('2026-12-28')).toBe('28 dic – 3 ene');
  });
});
