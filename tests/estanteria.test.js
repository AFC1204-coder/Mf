import { describe, it, expect } from 'vitest';
import E from '../lib/estanteria.js';
const libros = [{ id: 'a', titulo: 'Zeta', autor: 'A. Uno' }, { id: 'b', titulo: 'Alfa', autor: 'B. Dos' }];
describe('estantería', () => {
  it('pone, cambia y quita marcas sin tocar las demás', () => {
    let m = E.papel({}, 'a', 'quiero');
    m = E.dejar(m, 'a', true);
    expect(m).toEqual({ a: { d: 1, p: 'quiero' } });
    m = E.papel(m, 'a', 'regalo', '  Marta ');
    expect(m.a).toEqual({ d: 1, p: 'regalo', n: 'Marta' });
    m = E.papel(m, 'a', null);
    expect(E.dejados(m)).toEqual(['a']);
    expect(E.dejar(m, 'a', false)).toEqual({});
  });
  it('limpia lo que no reconoce', () => {
    expect(E.normalizar({ a: { p: 'constructor' }, b: null, c: { p: 'tengo', n: 'x' } })).toEqual({ c: { p: 'tengo' } });
    expect(E.normalizar([1])).toEqual({});
  });
  it('la lista compartida no dice para quién es ni qué se ha leído', () => {
    const e = E.estantes({ a: { p: 'regalo', n: 'Marta', d: 1 }, b: { p: 'regalo' }, z: { p: 'tengo' } }, libros);
    expect(e.regalo.map(x => x.libro.id)).toEqual(['b', 'a']);
    expect(e.tengo).toEqual([]);
    const t = E.texto(e.regalo, { a: 'Zeta en español' });
    expect(t).toBe('· Alfa — B. Dos\n· Zeta en español — A. Uno');
  });
  it('enlaza por ISBN solo si es válido', () => {
    expect(E.enlace(libros[0], '978-84-206-7421-1')).toBe('https://www.todostuslibros.com/busquedas?keyword=Zeta%20A.%20Uno');
    expect(E.isbnValido('9788449342028')).toBe(true);
    expect(E.enlace(libros[0], '9788449342028')).toContain('busquedas?keyword=9788449342028');
  });
});
