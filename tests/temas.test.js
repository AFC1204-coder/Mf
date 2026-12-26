import { describe, it, expect } from 'vitest';
import fs from 'fs';
import Temas from '../lib/temas.js';

const d = { temas: [{ id: 'sueno', nombre: 'Sueño', ini: ['b', 'x'] }, { id: 'azar', nombre: 'Azar', ini: [] }], lecciones: { a: [1, 0], b: [0], c: [0], e: [0], x: [0] } };
const lecs = [{ id: 'a', libro_id: 'L1', orden: 1 }, { id: 'b', libro_id: 'L2', orden: 2 }, { id: 'c', libro_id: 'L2', orden: 1 }, { id: 'e', libro_id: 'L3', orden: 1 }];

describe('Temas', () => {
  it('las lecciones de un tema: principales primero y solo las que están en la biblioteca', () => {
    expect(Temas.lecciones(d, 'sueno', lecs).map(l => l.id)).toEqual(['b', 'c', 'e', 'a']);
    expect(Temas.lecciones(d, 'nada', lecs)).toEqual([]);
  });
  it('índice alfabético con leídas y sin temas vacíos', () => {
    expect(Temas.indice(d, lecs, new Set(['b']))).toEqual([{ id: 'azar', nombre: 'Azar', total: 1, leidas: 0 }, { id: 'sueno', nombre: 'Sueño', total: 4, leidas: 1 }]);
    expect(Temas.indice(d, [lecs[1]], null).map(t => t.id)).toEqual(['sueno']);
  });
  it('temas de una lección y agrupación por libro', () => {
    expect(Temas.deLeccion(d, 'a').map(t => t.id)).toEqual(['azar', 'sueno']);
    expect(Temas.deLeccion(d, 'zz')).toEqual([]);
    expect(Temas.porLibro(Temas.lecciones(d, 'sueno', lecs))[0]).toMatchObject({ libro_id: 'L2', lecs: [{ id: 'c' }, { id: 'b' }] });
  });
  it('escuchar: entrada, luego un libro distinto cada vez y sin lo ya leído', () => {
    expect(Temas.paraEscuchar(d, 'sueno', lecs, new Set(['e']))).toEqual(['b', 'a']);
    expect(Temas.paraEscuchar(d, 'sueno', lecs, null, 2)).toEqual(['b', 'e']);
  });
});

describe('datos/temas.json', () => {
  const j = JSON.parse(fs.readFileSync('datos/temas.json', 'utf8'));
  it('cada lección tiene de 1 a 3 temas y ningún tema baja de 20', () => {
    const n = j.temas.map(() => 0);
    Object.values(j.lecciones).forEach(t => { expect(t.length >= 1 && t.length <= 3).toBe(true); t.forEach(i => { n[i]++; }); });
    expect(Math.min(...n)).toBeGreaterThanOrEqual(20);
  });
  it('las lecciones de entrada y los desacuerdos existen', () => {
    j.temas.forEach(t => {
      expect(t.ini.length).toBe(3);
      t.ini.forEach(id => expect(j.lecciones[id]).toBeTruthy());
      if (t.choque) { expect(t.choque.a.id).not.toBe(t.choque.b.id); [t.choque.a, t.choque.b].forEach(x => { expect(j.lecciones[x.id]).toBeTruthy(); expect(x.t.length).toBeGreaterThan(20); }); }
    });
  });
});
