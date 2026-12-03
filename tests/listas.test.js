import { describe, it, expect } from 'vitest';
import Listas from '../lib/listas.js';

const libros = [
  { id: 'B1', titulo: 'Libro <Uno>', autor: 'Ana', descripcion_breve: 'Un libro.' },
  { id: 'B2', titulo: 'Libro Dos', autor: 'Beto' }
];
const lec = (id, libro, orden, extra) => Object.assign({ id, libro_id: libro, orden, titulo: 'Lección ' + id, cuerpo: 'Primer párrafo.\n\nSegundo & párrafo.', idea_clave: 'Idea ' + id }, extra || {});
const lecs = [lec('a', 'B1', 2), lec('b', 'B1', 1), lec('c', 'B2', 1, { autocorreccion: 'Matiz', aplicacion_practica: 'Haz algo', cita_memorable: 'Frase' })];

const con = (nombre, items) => {
  const { listas, lista } = Listas.crear([], nombre, 1000, 0.5);
  return { listas: items.reduce((ls, [t, id]) => Listas.anadir(ls, lista.id, t, id, 2000), listas), id: lista.id };
};

describe('Listas · crear y editar', () => {
  it('crea una lista con nombre limpio y rechaza nombres vacíos', () => {
    const r = Listas.crear([], '  Para   Marta  ', 1000, 0.1);
    expect(r.lista.nombre).toBe('Para Marta');
    expect(r.listas).toHaveLength(1);
    expect(Listas.crear([], '   ', 1000, 0.1).lista).toBeNull();
  });
  it('no deja pasar de 50 listas', () => {
    let ls = [];
    for (let i = 0; i < Listas.MAX_LISTAS; i++) ls = Listas.crear(ls, 'L' + i, i, i / 100).listas;
    expect(ls).toHaveLength(Listas.MAX_LISTAS);
    expect(Listas.crear(ls, 'Una más', 99, 0.9).lista).toBeNull();
  });
  it('añade sin repetir y rechaza tipos raros', () => {
    const { listas, id } = con('X', [['libro', 'B1'], ['libro', 'B1'], ['leccion', 'c'], ['cosa', 'z']]);
    expect(listas.find(l => l.id === id).items).toEqual([{ t: 'libro', id: 'B1' }, { t: 'leccion', id: 'c' }]);
  });
  it('renombra, pone nota y borra', () => {
    let { listas, id } = con('X', [['libro', 'B1']]);
    listas = Listas.renombrar(listas, id, 'Nuevo nombre', 3000);
    listas = Listas.ponerNota(listas, id, '  Léelo  con calma ', 3000);
    expect(listas[0]).toMatchObject({ nombre: 'Nuevo nombre', nota: 'Léelo con calma', ts: 3000 });
    expect(Listas.renombrar(listas, id, '   ', 4000)[0].nombre).toBe('Nuevo nombre');
    expect(Listas.borrar(listas, id)).toEqual([]);
  });
  it('mueve elementos y no se sale de los extremos', () => {
    let { listas, id } = con('X', [['libro', 'B1'], ['libro', 'B2'], ['leccion', 'c']]);
    listas = Listas.mover(listas, id, 'leccion', 'c', -1, 5);
    expect(listas[0].items.map(i => i.id)).toEqual(['B1', 'c', 'B2']);
    listas = Listas.mover(listas, id, 'libro', 'B1', -1, 6);
    expect(listas[0].items.map(i => i.id)).toEqual(['B1', 'c', 'B2']);
    listas = Listas.mover(listas, id, 'libro', 'B2', 1, 7);
    expect(listas[0].items.map(i => i.id)).toEqual(['B1', 'c', 'B2']);
  });
  it('quita y anota elementos', () => {
    let { listas, id } = con('X', [['libro', 'B1'], ['leccion', 'c']]);
    listas = Listas.ponerNotaItem(listas, id, 'leccion', 'c', ' Empieza por aquí ', 5);
    expect(listas[0].items[1]).toEqual({ t: 'leccion', id: 'c', nota: 'Empieza por aquí' });
    listas = Listas.quitar(listas, id, 'libro', 'B1', 6);
    expect(listas[0].items).toEqual([{ t: 'leccion', id: 'c', nota: 'Empieza por aquí' }]);
  });
  it('dice en qué listas está un elemento', () => {
    const a = Listas.crear([], 'A', 1, 0.1), b = Listas.crear(a.listas, 'B', 2, 0.2);
    let ls = Listas.anadir(b.listas, a.lista.id, 'libro', 'B1', 3);
    expect(Listas.listasCon(ls, 'libro', 'B1')).toEqual([a.lista.id]);
    expect(Listas.listasCon(ls, 'leccion', 'B1')).toEqual([]);
  });
});

describe('Listas · normalizar lo guardado', () => {
  it('descarta lo que no sea una lista válida', () => {
    expect(Listas.normalizar(null)).toEqual([]);
    expect(Listas.normalizar('x')).toEqual([]);
    const ok = { id: 'l1', nombre: 'Ok', nota: '', ts: 1, items: [{ t: 'libro', id: 'B1' }, { t: 'libro', id: 'B1' }, { t: 'rara', id: 'q' }, { t: 'leccion' }, null] };
    const r = Listas.normalizar([ok, { id: 'l1', nombre: 'Repe' }, { id: 'l2', nombre: '  ' }, { nombre: 'sin id' }, 7]);
    expect(r).toHaveLength(1);
    expect(r[0].items).toEqual([{ t: 'libro', id: 'B1' }]);
  });
});

describe('Listas · resolver', () => {
  it('un libro se despliega en sus lecciones por orden y una lección repetida sale una vez', () => {
    const { listas, id } = con('X', [['leccion', 'a'], ['libro', 'B1'], ['libro', 'B2']]);
    const r = Listas.resolver(listas.find(l => l.id === id), libros, lecs);
    expect(r.entradas.map(e => [e.tipo, e.lecciones.map(l => l.id)])).toEqual([
      ['leccion', ['a']], ['libro', ['b']], ['libro', ['c']]
    ]);
    expect(Listas.resumen(r)).toEqual({ libros: 2, lecciones: 3 });
  });
  it('cuenta lo que ya no existe como perdido', () => {
    const { listas, id } = con('X', [['libro', 'ZZ'], ['leccion', 'nope'], ['libro', 'B2']]);
    const r = Listas.resolver(listas.find(l => l.id === id), libros, lecs);
    expect(r.perdidos).toBe(2);
    expect(r.entradas).toHaveLength(1);
  });
});

describe('Listas · archivo autónomo', () => {
  const { listas, id } = con('Para <Marta>', [['libro', 'B1'], ['leccion', 'c']]);
  const lista = Object.assign({}, listas.find(l => l.id === id), { nota: 'Con "cariño"' });
  const html = Listas.htmlAutonomo(lista, Listas.resolver(lista, libros, lecs), { fecha: '3 dic 2026' });

  it('es un documento completo y lleva solo lo elegido', () => {
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('Lección a');
    expect(html).toContain('Lección b');
    expect(html).toContain('Lección c');
    expect(html).toContain('2 libros · 3 lecciones · 3 dic 2026');
    expect(html).toContain('Matiz');
    expect(html).toContain('Haz algo');
    expect(html).toContain('Frase');
  });
  it('escapa el texto y no mete scripts ni recursos externos', () => {
    expect(html).toContain('Para &lt;Marta&gt;');
    expect(html).toContain('Libro &lt;Uno&gt;');
    expect(html).toContain('Segundo &amp; párrafo.');
    expect(html).toContain('Con &quot;cariño&quot;');
    expect(html).not.toMatch(/<script|src=|href="http|<link|@import|url\(/i);
  });
  it('no contiene lecciones que no están en la lista', () => {
    const solo = Object.assign({}, lista, { items: [{ t: 'leccion', id: 'c' }] });
    const h = Listas.htmlAutonomo(solo, Listas.resolver(solo, libros, lecs), {});
    expect(h).not.toContain('Lección a');
    expect(h).not.toContain('Lección b');
    expect(h).toContain('1 libro · 1 lección');
  });
  it('nombre de archivo seguro', () => {
    expect(Listas.nombreArchivo({ nombre: 'Para Mª José: ¡lo mejor!' })).toBe('mente-fria-para-m-jose-lo-mejor.html');
    expect(Listas.nombreArchivo({ nombre: '???' })).toBe('mente-fria-lista.html');
  });
});
