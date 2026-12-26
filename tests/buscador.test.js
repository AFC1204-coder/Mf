import { describe, it, expect } from 'vitest';
import B from '../lib/buscador.js';
import catalogo from './datos/catalogo.json';     // títulos y autores públicos de la biblioteca (dic 2026)
import es from '../datos/titulos-es.json';

// Lo que se escribe → comienzo del título guardado. Con y sin tildes, en español e inglés, por autor, desordenado y con erratas.
const CASOS = [
  ['Antifrágil', 'Antifragil'], ['antifragil', 'Antifragil'], ['la psicología del dinero', 'The Psychology of Money'],
  ['psicologia dinero', 'The Psychology of Money'], ['dinero psicología', 'The Psychology of Money'], ['housel', 'The Psychology of Money|Same as Ever'],
  ['pensar rápido', 'Thinking, Fast and Slow'], ['kahneman', 'Thinking, Fast|Noise'], ['Kanheman', 'Thinking, Fast|Noise'],
  ['cisne negro', 'El Cisne Negro'], ['meditaciones', 'Meditaciones'], ['marco aurelio', 'Meditaciones'], ['cartas lucilio', 'Cartas a Lucilio'],
  ['seneca', 'Cartas a Lucilio|De|Sobre'], ['habitos atomicos', 'Hábitos Atómicos'], ['Hábitos Atomicos', 'Hábitos Atómicos'], ['por qué dormimos', 'Why We Sleep'],
  ['ser mortal', 'Being Mortal'], ['gen egoista', 'The Selfish Gene'], ['dawkins', 'The Selfish Gene|The Extended|The Ancestor'],
  ['divertirse hasta morir', 'Amusing Ourselves'], ['cuatro mil semanas', 'Four Thousand Weeks'], ['la mente de los justos', 'The Righteous Mind'],
  ['armas germenes y acero', 'Guns, Germs'], ['el hombre en busca de sentido', 'El hombre en busca de sentido'], ['frankl', 'El hombre en busca'],
  ['Influencia', 'Influencia'], ['cialdini', 'Influencia|Pre-suasión|Yes!'], ['cialdinni', 'Influencia|Pre-suasión|Yes!'], ['conversaciones cruciales', 'Crucial Conversations'],
  ['juegos finitos', 'Finite and Infinite'], ['carse', 'Finite and Infinite'], ['estado final 2030', 'End State 2030'], ['deep work', 'Deep Work'],
  ['work deep', 'Deep Work'], ['por qué fracasan los países', 'Why Nations Fail'], ['tao te king', 'Tao Te King'], ['mal sistemas pensar', null],
  ['pensar en sistemas', 'Thinking in Systems'], ['Feynman', "Surely You're Joking"], ['superpronosticadores', 'Superforecasting'],
];

describe('buscador de libros', () => {
  it('en 40 búsquedas reales el libro sale entre los tres primeros', () => {
    const fallos = CASOS.filter(([q, t]) => {
      const r = B.libros(catalogo, q, es).slice(0, 3).map(l => l.titulo);
      return t === null ? false : !t.split('|').some(x => r.some(y => y.startsWith(x)));
    }).map(([q]) => `${q} → ${B.libros(catalogo, q, es).slice(0, 3).map(l => l.titulo).join(' / ') || 'nada'}`);
    expect(fallos).toEqual([]);
  });
  it('sin nada escrito o sin coincidencias no devuelve libros', () => {
    expect(B.libros(catalogo, '  ', es)).toEqual([]);
    expect(B.libros(catalogo, 'xqzw', es)).toEqual([]);
  });
});

describe('buscador de lecciones', () => {
  const lecs = [
    { id: 1, titulo: 'Otra cosa', cuerpo: 'Aquí se menciona la atención una vez.' },
    { id: 2, titulo: 'La atención dividida', cuerpo: 'Texto.' },
    { id: 3, titulo: 'Hábitos', idea_clave: 'La atención se entrena.', cuerpo: 'Texto.' },
    { id: 4, titulo: 'Nada', cuerpo: 'Nada que ver.' },
  ];
  it('ordena por dónde aparece: título, idea y texto', () => {
    expect(B.lecciones(lecs, 'atencion').map(l => l.id)).toEqual([2, 3, 1]);
  });
  it('exige todas las palabras y perdona una errata solo si no hay nada exacto', () => {
    expect(B.lecciones(lecs, 'atención dividida').map(l => l.id)).toEqual([2]);
    expect(B.lecciones(lecs, 'atenicon').map(l => l.id)).toEqual([2]);
  });
  it('ve el texto completo cuando llega después', () => {
    const l = { id: 9, titulo: 'T' };
    expect(B.lecciones([l], 'estoicismo')).toEqual([]);
    l.cuerpo = 'El estoicismo antiguo';
    expect(B.lecciones([l], 'estoicismo')).toEqual([l]);
  });
});

describe('resaltado', () => {
  it('marca el texto original aunque cambien las tildes, y escapa el HTML', () => {
    expect(B.resaltar('La <b>Atención</b> plena', 'atencion')).toBe('La &lt;b&gt;<mark class="hl">Atención</mark>&lt;/b&gt; plena');
  });
  it('corta el fragmento alrededor de lo encontrado', () => {
    expect(B.fragmento('uno dos tres cuatro cinco', 'cuatro', 6, 3)).toBe('…tres cuatro…');
    expect(B.fragmento('uno dos', 'cuatro')).toBe('');
  });
});
