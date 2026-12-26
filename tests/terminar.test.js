import { describe, it, expect } from 'vitest';
import T from '../lib/terminar.js';
const libro = id => ({ id, titulo: id });
const lecsDe = (b, n) => Array.from({ length: n }, (_, i) => ({ id: b + i, libro_id: b, orden: i + 1, titulo: 'L' + i, idea_clave: i % 2 ? '' : 'Idea ' + i }));
const lecs = [...lecsDe('a', 8), ...lecsDe('b', 9), ...lecsDe('c', 9), ...lecsDe('d', 3)];
const leidas = new Set([...lecs.filter(l => l.libro_id === 'a').slice(0, 7), ...lecs.filter(l => l.libro_id === 'b').slice(0, 7), lecs.find(l => l.id === 'c0'), lecs.find(l => l.id === 'd0')].map(l => l.id));
const base = { libros: ['a', 'b', 'c', 'd'].map(libro), lecs, leidas, minutos: () => 3 };
describe('terminar', () => {
  it('ofrece los que están casi acabados, el más cercano primero, con sus minutos', () => {
    const r = T.casi(base);
    expect(r.map(x => x.libro.id)).toEqual(['a', 'b']);      // c lleva 1 de 9; d lleva 1 de 3 y le falta más de lo hecho
    expect(r[1]).toMatchObject({ faltan: 2, hechas: 7, total: 9, minutos: 6 });
    expect(r[0].siguiente.id).toBe('a7');
  });
  it('un libro dejado no vuelve a salir', () => {
    expect(T.casi({ ...base, dejados: ['a'] }).map(x => x.libro.id)).toEqual(['b']);
  });
  it('sabe cuándo se acaba un libro', () => {
    const ult = lecs.find(l => l.id === 'a7');
    expect(T.acaba(ult, lecs, leidas)).toBe(false);
    expect(T.acaba(ult, lecs, new Set([...leidas, 'a7']))).toBe(true);
    expect(T.acaba(null, lecs, leidas)).toBe(false);
  });
  it('el cierre lleva las ideas en orden y tres preguntas de lecciones distintas', () => {
    const preguntas = [0, 0, 1, 2, 3].map((n, i) => ({ id: 'p' + i, libro_id: 'a', leccion_id: 'a' + n, opciones: ['x', 'y'], correcta: 0 }))
      .concat({ id: 'mala', libro_id: 'a', leccion_id: 'a5', opciones: ['x'], correcta: 0 }, { id: 'otro', libro_id: 'b', leccion_id: 'b1', opciones: ['x', 'y'], correcta: 0 });
    const c = T.cierre({ libro: libro('a'), lecs, preguntas, azar: () => 0.5 });
    expect(c.ideas.map(i => i.id)).toEqual(['a0', 'a2', 'a4', 'a6']);
    expect(c.preguntas).toHaveLength(3);
    expect(new Set(c.preguntas.map(p => p.leccion_id)).size).toBe(3);
    expect(c.preguntas.every(p => p.libro_id === 'a' && p.id !== 'mala')).toBe(true);
  });
});
