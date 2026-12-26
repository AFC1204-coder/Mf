import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
const E = createRequire(import.meta.url)('../lib/estudio.js');
const diaDe = f => new Date(f).toISOString().slice(0, 10);
const HOY = '2026-11-04';
const libros = [{ id: 'b1', titulo: 'Uno', eje: 'Mente' }, { id: 'b2', titulo: 'Dos', eje: 'Economía' }, { id: 'b3', titulo: 'Tres', eje: 'Historia' }];
const lecs = [
  { id: 'l1', libro_id: 'b1', titulo: 'A' }, { id: 'l2', libro_id: 'b1', titulo: 'B' },
  { id: 'l3', libro_id: 'b2', titulo: 'C' }, { id: 'l4', libro_id: 'b3', titulo: 'D' }, { id: 'l5', libro_id: 'b2', titulo: 'E' }
];
for (let i = 6; i <= 14; i++) lecs.push({ id: 'l' + i, libro_id: 'b1', titulo: 'M' + i });
const lee = (id, f) => ({ tipo: 'leccion', item_id: id, fecha: f, resultado: 'correcta' });

describe('Estudio · constancia', () => {
  it('racha actual cuenta si estuviste ayer; mejor racha de siempre', () => {
    expect(E.rachas(['2026-11-03', '2026-11-02', '2026-10-20', '2026-10-19', '2026-10-18'], HOY)).toEqual({ actual: 2, mejor: 3 });
    expect(E.rachas(['2026-11-04'], HOY).actual).toBe(1);
    expect(E.rachas(['2026-10-30'], HOY).actual).toBe(0);
    expect(E.rachas([], HOY)).toEqual({ actual: 0, mejor: 0 });
  });
  it('cuenta días activos, semanas y franjas', () => {
    const prog = [lee('l1', '2026-11-03T10:00:00'), lee('l2', '2026-11-04T10:00:00'), lee('l3', '2026-10-01T10:00:00')];
    const c = E.constancia({ prog, revisiones: ['2026-11-04T11:00:00'], respuestas: [], diaDe, hoy: HOY });
    expect(c.dias30).toBe(2); expect(c.diasTotal).toBe(3);
    expect(c.semanas).toHaveLength(8);
    expect(c.semanas[7].lecciones).toBe(2);      // semana actual (lunes 2 nov)
    expect(c.nLecturas).toBe(3);
    expect(c.franjas.mañana).toBe(3);
  });
});

describe('Estudio · variedad', () => {
  const prog = [lee('l1', '2026-11-01T10:00:00'), lee('l2', '2026-11-02T10:00:00'), lee('l3', '2026-09-01T10:00:00'), lee('l1', '2026-11-03T10:00:00')];
  const v = E.variedad({ prog, libros, lecs, diaDe, hoy: HOY });
  it('cuenta lecciones distintas, no lecturas repetidas', () => { expect(v.total).toBe(3); });
  it('libros tocados, terminados y empezados sin terminar', () => {
    expect(v.librosTocados).toBe(2); expect(v.terminados).toBe(0); expect(v.empezadosSinTerminar).toBe(2);
    expect(v.libros30).toBe(1);
  });
  it('reparto por eje y ejes sin tocar', () => {
    expect(v.ejes[0]).toMatchObject({ eje: 'Mente', lecciones: 2, pct: 67 });
    expect(v.ejesSinTocar).toEqual(['Historia']);
    expect(v.libroMasLeido.titulo).toBe('Uno');
  });
});

describe('Estudio · tiempo por libro (con relecturas)', () => {
  const rel = (id, f) => ({ tipo: 'relectura', item_id: id, fecha: f });
  const minutos = l => ({ l1: 4, l3: 9, l5: 6 })[l.id];
  it('cada relectura vuelve a sumar los minutos de la lección', () => {
    const prog = [lee('l1', '2026-11-01T10:00:00'), rel('l1', '2026-11-02T10:00:00'), rel('l1', '2026-11-03T10:00:00'), lee('l3', '2026-11-03T10:00:00')];
    const v = E.variedad({ prog, libros, lecs, diaDe, hoy: HOY, minutos });
    expect(v.tiempoLibros[0]).toMatchObject({ titulo: 'Uno', minutos: 12, relecturas: 2, releidas: 1 });   // 4 × (1+2)
    expect(v.tiempoLibros[1]).toMatchObject({ titulo: 'Dos', minutos: 9, relecturas: 0 });
    expect(v.libroMasTiempo.titulo).toBe('Uno'); expect(v.minutosTotal).toBe(21);
    expect(v.relecturas).toBe(2); expect(v.libroMasReleido.titulo).toBe('Uno');
  });
  it('relecturar no cuenta como lección distinta ni cambia el total leído', () => {
    const prog = [lee('l1', '2026-11-01T10:00:00'), rel('l1', '2026-11-02T10:00:00'), rel('l1', '2026-11-03T10:00:00')];
    expect(E.variedad({ prog, libros, lecs, diaDe, hoy: HOY, minutos }).total).toBe(1);
  });
  it('un libro con menos lecciones pero muy releído puede superar al más leído', () => {
    const prog = [lee('l1', '2026-11-01T10:00:00'), lee('l2', '2026-11-01T10:00:00'), lee('l5', '2026-11-01T10:00:00'),
      rel('l5', '2026-11-02T10:00:00'), rel('l5', '2026-11-03T10:00:00'), rel('l5', '2026-11-04T10:00:00')];
    const v = E.variedad({ prog, libros, lecs, diaDe, hoy: HOY, minutos: l => 5 });
    expect(v.libroMasTiempo.titulo).toBe('Dos');                // 20 min vs 10
    expect(v.libroMasLeido.titulo).toBe('Uno');                 // por lecciones sigue ganando Uno
  });
  it('sin relecturas ni minutos, cuenta 1 por lección', () => {
    expect(E.variedad({ prog: [lee('l1', '2026-11-01T10:00:00')], libros, lecs, diaDe, hoy: HOY }).minutosTotal).toBe(1);
  });
  it('las relecturas cuentan como actividad del día', () => {
    const c = E.constancia({ prog: [rel('l1', '2026-11-04T10:00:00')], revisiones: [], respuestas: [], diaDe, hoy: HOY });
    expect(c.dias30).toBe(1);
  });
});

describe('Estudio · tiempo real medido', () => {
  const tiempo = [
    { leccion_id: 'l1', dia: '2026-11-03', segundos: 600 }, { leccion_id: 'l2', dia: '2026-11-04', segundos: 300 },
    { leccion_id: 'l3', dia: '2026-11-04', segundos: 2400 }, { leccion_id: 'zzz', dia: '2026-11-04', segundos: 999 }, { leccion_id: 'l1', dia: '2026-11-04', segundos: 0 }
  ];
  const v = E.variedad({ prog: [], libros, lecs, diaDe, hoy: HOY, tiempo });
  it('suma segundos por libro e ignora lecciones desconocidas y filas vacías', () => {
    expect(v.tiempoReal.segundos).toBe(3300);
    expect(v.tiempoReal.libros.map(x => [x.titulo, x.segundos])).toEqual([['Dos', 2400], ['Uno', 900]]);
  });
  it('libro con más tiempo real, porcentaje, días medidos y media por día', () => {
    expect(v.tiempoReal.libroMas).toMatchObject({ titulo: 'Dos', segundos: 2400, pct: 73 });
    expect(v.tiempoReal.dias).toBe(2); expect(v.tiempoReal.desde).toBe('2026-11-03'); expect(v.tiempoReal.mediaPorDia).toBe(1650);
  });
  it('sin datos medidos no inventa nada', () => {
    const w = E.variedad({ prog: [], libros, lecs, diaDe, hoy: HOY });
    expect(w.tiempoReal.segundos).toBe(0); expect(w.tiempoReal.libroMas).toBeNull(); expect(w.tiempoReal.desde).toBeNull();
  });
});

describe('Estudio · retención', () => {
  const repaso = [
    { estado: 'activa', leccion_id: 'l1', nivel: 4, veces_correcta: 5, veces_incorrecta: 0 },
    { estado: 'activa', leccion_id: 'l2', nivel: 1, veces_correcta: 1, veces_incorrecta: 4 },
    { estado: 'activa', pregunta_id: 'p9', nivel: 0, veces_correcta: 0, veces_incorrecta: 0 },
    { estado: 'dormida', leccion_id: 'l3', nivel: 0, veces_correcta: 0, veces_incorrecta: 9 }
  ];
  const r = E.retencion({ repaso, libros, lecs, preg: [{ id: 'p9', leccion_id: 'l3' }] });
  it('ignora tarjetas dormidas', () => { expect(r.intentos).toBe(10); expect(r.acierto).toBe(60); });
  it('asentadas = nivel ≥ 4; frágiles = poco acierto con intentos suficientes', () => {
    expect(r.asentadas).toBe(1);
    expect(r.fragiles.map(g => g.leccion_id)).toEqual(['l2']);
  });
  it('resuelve la lección de una pregunta por su pregunta_id', () => { expect(r.leccionesEnRepaso).toBe(3); });
  it('por eje', () => { expect(r.porEje.find(e => e.eje === 'Mente')).toMatchObject({ intentos: 10, acierto: 60 }); });
});

describe('Estudio · retos y observaciones', () => {
  const respuestas = [
    { tipo: 'predecir', resultado: 'acerto' }, { tipo: 'predecir', resultado: 'fallo' }, { tipo: 'predecir', resultado: null },
    { tipo: 'vida_real' }, { tipo: 'explicalo' }
  ];
  const t = E.retos({ respuestas, revisionesReto: [{ veredicto: 'igual' }, { veredicto: 'cambio' }], retosActivos: 17 });
  it('cuenta contestados, explícalos y predicciones', () => {
    expect(t.contestados).toBe(4); expect(t.explicalo).toBe(1);
    expect(t.predicciones).toMatchObject({ total: 3, comprobadas: 2, pendientes: 1, aciertoPct: 50 });
    expect(t.cambioPct).toBe(50);
  });
  it('no dice nada con muestras pequeñas', () => {
    const e = E.analizar({ prog: [lee('l1', '2026-11-04T10:00:00')], libros, lecs, repaso: [], respuestas, revisionesReto: [], diaDe, hoy: HOY });
    expect(e.observaciones).toEqual([]);
  });
  it('con muestra suficiente, observa franja, eje dominante y frágiles', () => {
    const prog = []; for (let i = 0; i < 12; i++) prog.push(lee('l' + (i < 2 ? i + 1 : i + 4), `2026-10-${10 + i}T22:00:00`));
    const repaso = [{ estado: 'activa', leccion_id: 'l1', nivel: 0, veces_correcta: 2, veces_incorrecta: 14 }];
    const e = E.analizar({ prog, libros, lecs, repaso, respuestas: [], revisionesReto: [], diaDe, hoy: HOY });
    const txt = e.observaciones.join(' | ');
    expect(txt).toMatch(/por la noche/); expect(txt).toMatch(/«Mente»/); expect(txt).toMatch(/se te olvida/);
  });
});

describe('Estudio · olvido, escucha y libros dejados', () => {
  const it2 = (d, ev) => ({ dias_desde_ultima: d, evaluacion: ev });
  it('la curva no sale con pocos datos y agrupa por días transcurridos', () => {
    expect(E.olvido([it2(1, 'correcto')])).toBe(null);
    const v = Array.from({ length: 8 }, (_, i) => it2(1, i < 6 ? 'correcto' : 'fallo')).concat(it2(30, 'fallo'), it2(40, 'correcto'), it2(null, 'fallo'));
    expect(E.olvido(v)).toEqual([{ tramo: '1 día', n: 8, acierto: 75 }, { tramo: 'más de 25', n: 2, acierto: 50 }]);
  });
  it('lo escuchado: total, semana y lecciones distintas', () => {
    expect(E.escucha([{ leccion_id: 'a', dia: HOY, segundos: 60 }, { leccion_id: 'a', dia: '2026-10-01', segundos: 30 }, { leccion_id: 'b', dia: HOY, segundos: 0 }], HOY)).toEqual({ segundos: 90, semana: 60, lecciones: 1 });
  });
  it('un libro dejado no cuenta como empezado sin terminar', () => {
    const o = { prog: [lee('l1', '2026-11-03T10:00:00'), lee('l3', '2026-11-03T10:00:00')], libros, lecs, diaDe, hoy: HOY };
    expect(E.variedad(o).empezadosSinTerminar).toBe(2);
    expect(E.variedad(Object.assign({ dejados: ['b1'] }, o)).empezadosSinTerminar).toBe(1);
  });
});
