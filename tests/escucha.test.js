import { describe, it, expect } from 'vitest';
import E from '../lib/escucha.js';
describe('cola de escucha', () => {
  it('añade sin repetir, ordena, quita y sabe cuál sigue', () => {
    let c = E.anadir(['a'], ['b', 'a', 'c', null]);
    expect(c).toEqual(['a', 'b', 'c']);
    c = E.mover(c, 'c', -1);
    expect(c).toEqual(['a', 'c', 'b']);
    expect(E.mover(c, 'a', -1)).toEqual(c);
    expect(E.siguiente(c, 'a')).toBe('c');
    expect(E.siguiente(c, 'b')).toBe(null);
    expect(E.siguiente(c, 'x')).toBe(null);
    expect(E.quitar(c, 'c')).toEqual(['a', 'b']);
  });
  it('«a medias» da la lección que toca de cada libro, el más reciente primero', () => {
    const lecs = ['x', 'y', 'z'].flatMap(b => [1, 2, 3].map(n => ({ id: b + n, libro_id: b, orden: n })));
    const leidas = ['y1', 'x1', 'x2', 'z1', 'z2', 'z3'];
    expect(E.aMedias({ lecs, leidas })).toEqual(['y2', 'x3']);
    expect(E.aMedias({ lecs, leidas, dejados: ['y'] })).toEqual(['x3']);
    expect(E.aMedias({ lecs, leidas, conAudio: l => l.id !== 'x3' })).toEqual(['y2']);
  });
  it('sigue donde se quedó salvo al principio, al final o en otra lección', () => {
    expect(E.reanudar({ id: 'a', s: 90 }, 'a', 200)).toBe(90);
    expect(E.reanudar({ id: 'a', s: 4 }, 'a', 200)).toBe(0);
    expect(E.reanudar({ id: 'a', s: 195 }, 'a', 200)).toBe(0);
    expect(E.reanudar({ id: 'b', s: 90 }, 'a', 200)).toBe(0);
  });
  it('los saltos no cuentan como escuchado', () => {
    expect(E.sonado(10, 10.25)).toBeCloseTo(0.25);
    expect(E.sonado(10, 40)).toBe(0);
    expect(E.sonado(40, 10)).toBe(0);
    expect(E.oida(85, 100)).toBe(true);
    expect(E.oida(50, 100)).toBe(false);
  });
  it('el temporizador apaga a la hora o al acabar la lección', () => {
    expect(E.apagar(1000, 999)).toBe(false);
    expect(E.apagar(1000, 1000)).toBe(true);
    expect(E.apagar('leccion', 0, false)).toBe(false);
    expect(E.apagar('leccion', 0, true)).toBe(true);
    expect(E.apagar(null, 5, true)).toBe(false);
  });
});
