import { describe, it, expect } from 'vitest';
import Estado from '../tools/audio/estado.js';
import Audio from '../lib/audio.js';

const lec = (id, cuerpo = 'texto') => ({ id, orden: 2, titulo: 'T', cuerpo, autocorreccion: 'M' });

describe('estado de los audios', () => {
  it('separa las lecciones sin audio de las que cambiaron después de grabarse', () => {
    const ok = lec('a'), nueva = lec('b'), cambiada = lec('c', 'texto nuevo');
    const indice = { lecciones: { a: { h: Audio.huella(ok) }, c: { h: Audio.huella(lec('c', 'texto viejo')) } } };
    const r = Estado.clasificar([ok, nueva, cambiada], indice);
    expect(r.sin.map(l => l.id)).toEqual(['b']);
    expect(r.caducadas.map(l => l.id)).toEqual(['c']);
  });
  it('lee número, título, cuerpo y matiz, sin huecos si falta algo', () => {
    expect(Estado.guion(lec('a'))).toBe('Lección 2: T.\n\ntexto\n\nM');
    expect(Estado.guion({ ...lec('a'), autocorreccion: null })).toBe('Lección 2: T.\n\ntexto');
  });
});
