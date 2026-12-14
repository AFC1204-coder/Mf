import { describe, it, expect } from 'vitest';
const F = require('../lib/filtros-biblio.js');

const libros = [
  { id: 'a', titulo: 'Alfa', eje: 'Mente', sub: 'Sesgos', total: 10, hechas: 0, min: 10, fecha: '2026-12-10T00:00:00Z', nuevo: true },
  { id: 'b', titulo: 'Beta', eje: 'Mente', sub: 'Hábitos', total: 8, hechas: 3, min: 20, fecha: '2026-11-01T00:00:00Z', nuevo: false },
  { id: 'c', titulo: 'Gamma', eje: 'Economía', sub: 'Mercados', total: 5, hechas: 5, min: 40, fecha: '2026-12-12T00:00:00Z', nuevo: true },
  { id: 'd', titulo: 'Delta', eje: 'Economía', sub: 'Mercados', total: 6, hechas: 0, min: 15, fecha: null, nuevo: false },
];
const ctx = {
  eje: l => l.eje, sub: l => l.sub, progreso: l => ({ total: l.total, hechas: l.hechas }),
  minutos: l => l.min, esNuevo: l => l.nuevo, fecha: l => Date.parse(l.fecha),
};
const ids = r => r.map(l => l.id).join('');

describe('FiltrosBiblio', () => {
  it('estado de lectura', () => {
    expect(F.estadoLibro(10, 0)).toBe('sin');
    expect(F.estadoLibro(0, 0)).toBe('sin');
    expect(F.estadoLibro(10, 4)).toBe('curso');
    expect(F.estadoLibro(10, 10)).toBe('fin');
  });
  it('tramos de duración (límite inferior incluido)', () => {
    expect(F.tramoDuracion(6)).toBe('corta');
    expect(F.tramoDuracion(14)).toBe('corta');
    expect(F.tramoDuracion(15)).toBe('media');
    expect(F.tramoDuracion(29)).toBe('media');
    expect(F.tramoDuracion(30)).toBe('larga');
    expect(F.tramoDuracion(undefined)).toBe('corta');
  });
  it('sin filtros devuelve todo en el orden original', () => {
    expect(ids(F.aplicar(libros, {}, ctx))).toBe('abcd');
  });
  it('combina eje, estado y duración', () => {
    expect(ids(F.aplicar(libros, { eje: 'Economía' }, ctx))).toBe('cd');
    expect(ids(F.aplicar(libros, { eje: 'Economía', estado: 'sin' }, ctx))).toBe('d');
    expect(ids(F.aplicar(libros, { estado: 'curso' }, ctx))).toBe('b');
    expect(ids(F.aplicar(libros, { dur: 'media' }, ctx))).toBe('bd');
    expect(ids(F.aplicar(libros, { eje: 'Mente', dur: 'larga' }, ctx))).toBe('');
    expect(ids(F.aplicar(libros, { eje: 'Mente', sub: 'Hábitos' }, ctx))).toBe('b');
  });
  it('orden por fecha de alta: más reciente primero, sin fecha al final', () => {
    expect(ids(F.aplicar(libros, { orden: 'recientes' }, ctx))).toBe('cabd');
  });
  it('novedades: solo nuevos y por fecha', () => {
    expect(ids(F.aplicar(libros, { nuevos: true }, ctx))).toBe('ca');
    expect(ids(F.aplicar(libros, { nuevos: true, estado: 'fin' }, ctx))).toBe('c');
  });
  it('normaliza lo guardado: descarta valores desconocidos', () => {
    expect(F.normalizar({ estado: 'raro', dur: 'larga', orden: 'x', nuevos: 'si', sub: 'S' })).toEqual({ eje: '', sub: '', estado: '', dur: 'larga', orden: '', nuevos: false });
    expect(F.normalizar(null)).toEqual(F.VACIO);
    expect(F.hayExtras(F.normalizar({ eje: 'Mente' }))).toBe(false);
    expect(F.hayExtras(F.normalizar({ nuevos: true }))).toBe(true);
  });
});
