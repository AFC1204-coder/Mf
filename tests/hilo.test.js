import { describe, it, expect } from 'vitest';
import Hilo from '../lib/hilo.js';

const libros = [
  { id: 'K', titulo: 'La magia del orden', autor: 'Marie Kondo' },
  { id: 'C', titulo: 'Atomic Habits', autor: 'James Clear' },
  { id: 'B', titulo: 'Four Thousand Weeks', autor: 'Oliver Burkeman' },
  { id: 'S1', titulo: 'La riqueza de las naciones', autor: 'Adam Smith' },
  { id: 'S2', titulo: 'Rationality in Economics', autor: 'Vernon L. Smith' },
  { id: 'H', titulo: 'Libro oculto', autor: 'Autor Oculto', publico: false }
];
const L = (id, libro_id, dom, extra) => Object.assign({ id, libro_id, titulo: 'T' + id, idea_clave: 'Idea ' + id, dominio_aplicacion: dom }, extra || {});
const ancla = L('k1', 'K', ['hábitos', 'vida cotidiana'], {
  conexion_cruzada: 'Esto conecta con Clear (Hábitos Atómicos) y puede leerse junto a Burkeman.',
  autores_relacionados: ['Clear', 'Burkeman']
});
const lecs = [ancla,
  L('c1', 'C', ['trabajo']), L('c2', 'C', ['Hábitos', 'aprendizaje']),
  L('b1', 'B', ['vida cotidiana']), L('b2', 'B', ['productividad'])];

describe('Hilo.elegir', () => {
  it('parte de la lección con conexión y elige la voz más cercana de cada autor', () => {
    const h = Hilo.elegir({ lecs, libros, dia: '2026-12-12' });
    expect(h.ancla.lec.id).toBe('k1');
    expect(h.voces.map(v => v.lec.id)).toEqual(['c2', 'b1']);   // comparten tema (sin distinguir mayúsculas)
    expect(h.cruce).toContain('Clear');
    expect(['hábitos', 'vida cotidiana']).toContain(h.tema);
  });

  it('es estable en el mismo día', () => {
    const a = Hilo.elegir({ lecs, libros, dia: '2026-12-12' });
    const b = Hilo.elegir({ lecs, libros, dia: '2026-12-12' });
    expect(a.voces.map(v => v.lec.id)).toEqual(b.voces.map(v => v.lec.id));
  });

  it('sin dos voces con tema en común no hay hilo', () => {
    const sinTema = lecs.map(l => (l.id === 'b1' ? Object.assign({}, l, { dominio_aplicacion: ['otro'] }) : l));
    expect(Hilo.elegir({ lecs: sinTema, libros, dia: '2026-12-12' })).toBeNull();
  });

  it('no usa libros ocultos ni lecciones sin idea clave', () => {
    const a2 = Object.assign({}, ancla, { autores_relacionados: ['Oculto', 'Clear'] });
    const r = Hilo.elegir({ lecs: [a2, L('h1', 'H', ['hábitos']), L('c2', 'C', ['hábitos'])], libros, dia: 'x' });
    expect(r).toBeNull();
    const sinIdea = lecs.map(l => (l.id === 'c2' ? Object.assign({}, l, { idea_clave: '' }) : l));
    expect(Hilo.elegir({ lecs: sinIdea, libros, dia: 'x' })).toBeNull();
  });

  it('prefiere como punto de partida una lección que no has leído', () => {
    const otra = Object.assign({}, ancla, { id: 'k2' });
    const h = Hilo.elegir({ lecs: lecs.concat(otra), libros, dia: '2026-12-12', leidas: new Set(['k1']) });
    expect(h.ancla.lec.id).toBe('k2');
  });
});

describe('Hilo.librosDeAutor', () => {
  it('apellido ambiguo: solo vale si el texto cita el título', () => {
    expect(Hilo.librosDeAutor('Smith', 'Conecta con Smith.', libros)).toEqual([]);
    expect(Hilo.librosDeAutor('Smith', 'Conecta con Smith (La riqueza de las naciones).', libros).map(b => b.id)).toEqual(['S1']);
  });
  it('si el texto nombra uno de los libros del autor, solo ese', () => {
    const bs = libros.concat({ id: 'C2', titulo: 'Otro libro de Clear', autor: 'James Clear' });
    expect(Hilo.librosDeAutor('Clear', 'Conecta con Clear (Atomic Habits).', bs).map(b => b.id)).toEqual(['C']);
    expect(Hilo.librosDeAutor('Clear', 'Conecta con Clear.', bs).map(b => b.id)).toEqual(['C', 'C2']);
  });
  it('sin acentos ni mayúsculas y por palabra completa', () => {
    expect(Hilo.librosDeAutor('clear', '', libros).map(b => b.id)).toEqual(['C']);
    expect(Hilo.librosDeAutor('Cle', '', libros)).toEqual([]);
  });
});
