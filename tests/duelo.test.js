import { describe, it, expect } from 'vitest';
import Duelo from '../lib/duelo.js';

const F = Duelo.fraseContraste;

describe('Duelo.fraseContraste', () => {
  it('acepta construcciones de contraste con el autor', () => {
    expect(F('Esto conecta con Tetlock. Puede contrastarse con Kurzweil, cuya visión es mucho más optimista.', 'Kurzweil')).toMatch(/^Puede contrastarse/);
    expect(F('Puede leerse en contraste con Fitzpatrick (The Mom Test) y Ries (Lean Startup), que piden comprobar.', 'Ries')).toBeTruthy();
    expect(F('A diferencia de Daniel Kahneman, el libro confía en la intuición.', 'Kahneman')).toBeTruthy();
    expect(F('Esto conecta con Clear (Hábitos Atómicos), que apuesta por cambios pequeños: el planteamiento de Kondo va en sentido contrario al comienzo.', 'Clear')).toBeTruthy();
    expect(F('Puede contrastarse con Pinker, de talante más optimista sobre el progreso.', 'Pinker')).toBeTruthy();
  });

  it('rechaza falsos contrastes', () => {
    // el optimismo es de Deutsch, no de Taleb
    const t = 'Puede leerse junto a Taleb, que insiste en la humildad frente a lo que no sabemos, y con Deutsch, más optimista sobre las explicaciones.';
    expect(F(t, 'Taleb')).toBeNull();
    expect(F(t, 'Deutsch')).toBeTruthy();
    // «contrastar hipótesis», no autores
    expect(F('Recuerda que las hipótesis se contrastan con registros incompletos, y con Henrich, por su uso de comparaciones.', 'Henrich')).toBeNull();
    // «la diferencia de», «el polo contrario»
    expect(F('La diferencia de método es instructiva: Watts describe, Burns entrena.', 'Burns')).toBeNull();
    expect(F('Puede leerse junto a Storr, cuyo análisis muestra el polo contrario.', 'Storr')).toBeNull();
    // el texto dice que no es un choque
    expect(F('Puede leerse frente a Pinker (The Better Angels), que trata la violencia; no es una contradicción directa.', 'Pinker')).toBeNull();
    // simple mención
    expect(F('Esto conecta con Kahneman, que describe dos sistemas.', 'Kahneman')).toBeNull();
  });

  it('apellido como palabra completa', () => {
    expect(F('Puede contrastarse con Clearwater, que opina otra cosa.', 'Clear')).toBeNull();
  });
});

describe('Duelo.elegir', () => {
  const libros = [
    { id: 'K', titulo: 'La magia del orden', autor: 'Marie Kondo' },
    { id: 'C', titulo: 'Atomic Habits', autor: 'James Clear' }
  ];
  const a = { id: 'k1', libro_id: 'K', titulo: 'Ordenar de una vez', idea_clave: 'Ordena una sola vez y a fondo.', dominio_aplicacion: ['hábitos'],
    conexion_cruzada: 'Puede contrastarse con Clear, que apuesta por cambios pequeños y sostenidos.', autores_relacionados: ['Clear'] };
  const c = { id: 'c1', libro_id: 'C', titulo: 'Sistemas', idea_clave: 'Mejora un 1 % cada día.', dominio_aplicacion: ['Hábitos'] };

  it('enfrenta la lección con el autor en contraste y enlaza su lección cercana', () => {
    const d = Duelo.elegir({ lecs: [a, c], libros, dia: '2026-12-12' });
    expect(d.a.lec.id).toBe('k1');
    expect(d.b.autor).toBe('Clear');
    expect(d.b.frase).toMatch(/contrastarse con Clear/);
    expect(d.b.lec.id).toBe('c1');
  });
  it('sin lección de tema cercano, enlaza su libro', () => {
    const c2 = Object.assign({}, c, { dominio_aplicacion: ['otro'] });
    const d = Duelo.elegir({ lecs: [a, c2], libros, dia: 'x' });
    expect(d.b.lec).toBeUndefined();
    expect(d.b.libro.id).toBe('C');
  });
  it('sin contraste no hay duelo; no se enfrenta a un autor consigo mismo', () => {
    const sin = Object.assign({}, a, { conexion_cruzada: 'Esto conecta con Clear, que trata los hábitos.' });
    expect(Duelo.elegir({ lecs: [sin, c], libros, dia: 'x' })).toBeNull();
    const yo = Object.assign({}, a, { conexion_cruzada: 'Puede contrastarse con Kondo, en otra obra.', autores_relacionados: ['Kondo'] });
    expect(Duelo.elegir({ lecs: [yo], libros, dia: 'x' })).toBeNull();
  });
  it('prefiere duelos no vistos', () => {
    const a2 = Object.assign({}, a, { id: 'k2' });
    expect(Duelo.elegir({ lecs: [a, a2, c], libros, dia: 'x', vistos: new Set(['k1']) }).a.lec.id).toBe('k2');
  });
});
