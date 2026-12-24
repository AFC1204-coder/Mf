import { describe, it, expect } from 'vitest';
import C from '../lib/corpus.js';

describe('Corpus.ordenEstable', () => {
  it('desempata por id un orden que se repite', () => {
    expect(C.ordenEstable('lecciones?select=id&order=orden.asc')).toBe('lecciones?select=id&order=orden.asc,id.asc');
  });
  it('ordena por id si la consulta no pide orden', () => {
    expect(C.ordenEstable('preguntas?select=*&activa=eq.true')).toBe('preguntas?select=*&activa=eq.true&order=id.asc');
    expect(C.ordenEstable('preguntas')).toBe('preguntas?order=id.asc');
  });
  it('no repite id si ya está', () => {
    expect(C.ordenEstable('x?order=id.desc')).toBe('x?order=id.desc');
    expect(C.ordenEstable('x?order=fecha.asc,id.asc&a=1')).toBe('x?order=fecha.asc,id.asc&a=1');
  });
});
