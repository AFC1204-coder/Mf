import { describe, it, expect } from 'vitest';
const R = require('../lib/respaldo.js');
const Listas = require('../lib/listas.js');

const U = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const base = () => R.construir({
  usuario: 'prueba', ahora: Date.parse('2026-12-13T10:00:00Z'),
  progreso: [
    { id: 'x', usuario_id: 'prueba', tipo: 'leccion', item_id: U(1), resultado: 'correcta', fecha: '2026-12-01T10:00:00Z' },
    { tipo: 'pregunta', item_id: U(2), resultado: 'incorrecta', fecha: '2026-12-02T10:00:00+00:00' },
    { tipo: 'leccion', item_id: U(3), resultado: null, fecha: '2026-12-03T10:00:00Z' },
  ],
  repaso: [
    { id: 'r1', usuario_id: 'prueba', modo: 'quiz', pregunta_id: U(2), leccion_id: null, nivel: 2, proxima_revision: '2026-12-15T00:00:00Z', ultima_revision: '2026-12-10T00:00:00Z', veces_correcta: 3, veces_incorrecta: 1, estado: 'activa', created_at: '2026-11-01T00:00:00Z' },
    { modo: 'reflexion', pregunta_id: null, leccion_id: U(1), nivel: 0, proxima_revision: '2026-12-14T00:00:00Z', ultima_revision: null, estado: 'dormida' },
  ],
  favoritos: [{ tipo: 'libro', item_id: U(9) }, { tipo: 'cita', item_id: 'q:abc' }],
  notas: [{ leccion_id: U(1), texto: 'Mi nota', updated_at: '2026-12-01T00:00:00Z' }],
  listas: [{ id: 'l1', nombre: 'Para leer', nota: '', ts: 1, items: [{ t: 'libro', id: U(9) }] }],
});

describe('Respaldo · construir y validar', () => {
  it('construye el archivo sin ids internos ni usuario de las filas', () => {
    const f = base();
    expect(f.formato).toBe(R.FORMATO);
    expect(f.version).toBe(1);
    expect(f.creado).toBe('2026-12-13T10:00:00.000Z');
    expect(f.datos.progreso[0]).toEqual({ tipo: 'leccion', item_id: U(1), resultado: 'correcta', fecha: '2026-12-01T10:00:00Z' });
    expect(f.datos.repaso[0].id).toBeUndefined();
    expect(f.datos.repaso[0].usuario_id).toBeUndefined();
  });
  it('un archivo propio, pasado por JSON, valida entero', () => {
    const v = R.validar(JSON.parse(JSON.stringify(base())), Listas.normalizar);
    expect(v.ok).toBe(true);
    expect(v.datos.progreso).toHaveLength(3);
    expect(v.datos.repaso).toHaveLength(2);
    expect(v.datos.favoritos).toHaveLength(2);
    expect(v.datos.notas).toHaveLength(1);
    expect(v.datos.listas).toHaveLength(1);
    expect(Object.values(v.descartadas).every(n => n === 0)).toBe(true);
  });
  it('rechaza archivos ajenos, de otra versión o vacíos', () => {
    expect(R.validar(null).ok).toBe(false);
    expect(R.validar([]).ok).toBe(false);
    expect(R.validar({ formato: 'otro' }).ok).toBe(false);
    expect(R.validar({ ...base(), version: 2 }).errores[0]).toMatch(/Versión/);
    expect(R.validar({ ...base(), datos: { progreso: 'no' } }).ok).toBe(false);
    expect(R.validar({ ...base(), datos: {} }).errores[0]).toMatch(/nada que importar/);
  });
  it('acepta los niveles 0 a 6 (los de registrar_repaso)', () => {
    const f = base();
    f.datos.repaso = [5, 6].map((nivel, i) => ({ modo: 'reflexion', leccion_id: U(20 + i), nivel, proxima_revision: '2027-02-01T00:00:00Z' }));
    expect(R.validar(f).datos.repaso.map(r => r.nivel)).toEqual([5, 6]);
  });
  it('descarta filas incorrectas y duplicadas sin rechazar el resto', () => {
    const f = base();
    f.datos.progreso.push({ tipo: 'leccion', item_id: 'no-uuid', resultado: 'correcta', fecha: '2026-12-01' });
    f.datos.progreso.push({ tipo: 'leccion', item_id: U(4), resultado: 'correcta', fecha: 'nunca' });
    f.datos.repaso.push({ modo: 'quiz', pregunta_id: U(2), nivel: 1, proxima_revision: '2026-12-20T00:00:00Z' }); // duplicada
    f.datos.repaso.push({ modo: 'quiz', pregunta_id: U(5), nivel: 7, proxima_revision: '2026-12-20T00:00:00Z' });   // nivel fuera de rango
    f.datos.repaso.push({ modo: 'quiz', pregunta_id: U(6), leccion_id: U(1), nivel: 1, proxima_revision: '2026-12-20T00:00:00Z' }); // dos fuentes
    f.datos.favoritos.push({ tipo: 'autor', item_id: 'x' });
    f.datos.notas.push({ leccion_id: U(7), texto: 'x'.repeat(20001) });
    const v = R.validar(f);
    expect(v.ok).toBe(true);
    expect(v.descartadas).toMatchObject({ progreso: 2, repaso: 3, favoritos: 1, notas: 1 });
  });
});

describe('Respaldo · planificar la importación', () => {
  it('en una cuenta vacía lo añade todo y no sobrescribe nada', () => {
    const v = R.validar(base(), Listas.normalizar);
    const p = R.planificar(v.datos, {});
    expect(p.resumen).toMatchObject({ leccionesNuevas: 1, progresoNuevo: 3, repasoNuevas: 2, repasoSobrescribe: 0, favoritosNuevos: 1, ideasNuevas: 1, notasNuevas: 1, notasSobrescribe: 0, listasNuevas: 1, listasSobrescribe: 0 });
    expect(R.textoConfirmacion(p.resumen)).toMatch(/Se añadirán: 1 lección leída/);
    expect(R.textoConfirmacion(p.resumen)).not.toMatch(/SOBRESCRIBIRÁN/);
  });
  it('reimportar sobre la misma cuenta no duplica nada', () => {
    const f = base();
    const v = R.validar(f, Listas.normalizar);
    const p = R.planificar(v.datos, v.datos);
    expect(p.escribir.progreso).toHaveLength(0);
    expect(p.escribir.favoritos).toHaveLength(0);
    expect(p.escribir.notas).toHaveLength(0);
    expect(p.escribir.cambiaListas).toBe(false);
    expect(p.resumen.repasoSobrescribe).toBe(0);
    expect(R.textoConfirmacion(p.resumen)).toBe('');
  });
  it('avisa de lo que se sobrescribe y conserva lo que no viene en el archivo', () => {
    const v = R.validar(base(), Listas.normalizar);
    const actual = {
      progreso: [{ tipo: 'leccion', item_id: U(1), resultado: 'correcta', fecha: '2026-12-01T10:00:00.000Z' }],
      repaso: [{ modo: 'quiz', pregunta_id: U(2), nivel: 4, proxima_revision: '2027-01-01T00:00:00Z', veces_correcta: 9, veces_incorrecta: 0, estado: 'activa' }],
      favoritos: [{ tipo: 'libro', item_id: U(9) }],
      notas: [{ leccion_id: U(1), texto: 'Otra nota' }],
      listas: [{ id: 'l1', nombre: 'Renombrada', nota: '', ts: 1, items: [] }, { id: 'l2', nombre: 'Solo aquí', nota: '', ts: 2, items: [] }],
    };
    const p = R.planificar(v.datos, actual);
    expect(p.escribir.progreso).toHaveLength(2);            // la lección 1 ya estaba (misma fecha)
    expect(p.resumen.repasoSobrescribe).toBe(1);
    expect(p.resumen.notasSobrescribe).toBe(1);
    expect(p.resumen.listasSobrescribe).toBe(1);
    expect(p.escribir.listas.map(l => l.id + ':' + l.nombre)).toEqual(['l1:Para leer', 'l2:Solo aquí']);
    const t = R.textoConfirmacion(p.resumen);
    expect(t).toMatch(/SOBRESCRIBIRÁN con lo del archivo: 1 tarjeta de repaso, 1 nota, 1 lista/);
    expect(t).toMatch(/No se borra nada/);
  });
});
