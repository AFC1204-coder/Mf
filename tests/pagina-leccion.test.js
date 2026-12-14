import { describe, it, expect } from 'vitest';
const P = require('../lib/pagina-leccion.js');
const D = require('../lib/didactica.js');

const libro = { id: '71dc1025-cb7e-4554-8462-aa4ad3919221', titulo: 'Memorias del subsuelo', autor: 'Fiódor Dostoievski' };
const lec = { id: '000B7E4D-cb20-4d55-80d9-2e5fdddf293e', libro_id: libro.id, titulo: 'Autoengaño & "narrador"', cita_memorable: 'Si A < B, quien se explica «demasiado» & calla <script> suele defenderse.' };
const BASE = 'https://ejemplo.github.io/Mf/';

describe('PaginaLeccion', () => {
  it('ruta en minúsculas dentro de l/', () => {
    expect(P.ruta(lec.id)).toBe('l/000b7e4d-cb20-4d55-80d9-2e5fdddf293e.html');
  });
  it('lleva la idea en las etiquetas Open Graph, escapada', () => {
    const h = P.html({ lec, libro, base: BASE });
    expect(h).toContain('<meta property="og:description" content="Si A &lt; B, quien se explica «demasiado» &amp; calla &lt;script suele defenderse.">');
    expect(h).toContain('<meta property="og:title" content="Autoengaño &amp; &quot;narrador&quot; · Memorias del subsuelo — Fiódor Dostoievski">');
    expect(h).toContain(`<meta property="og:url" content="${BASE}l/000b7e4d-cb20-4d55-80d9-2e5fdddf293e.html">`);
    expect(h).not.toContain('<script suele');
  });
  it('redirige al enlace de carta de siempre', () => {
    const h = P.html({ lec, libro, base: BASE });
    const destino = `../?carta=1#leccion/${libro.id}/${lec.id}`;
    expect(h).toContain(`<meta http-equiv="refresh" content="0; url=${destino}">`);
    expect(h).toContain(`location.replace(${JSON.stringify(destino)})`);
  });
  it('sin idea usa el adelanto de la lección (idea clave o primera frase)', () => {
    expect(P.idea({ idea_clave: 'La clave es esta.' }, D.avance)).toBe('La clave es esta.');
    expect(P.idea({ cuerpo: 'Primera frase del cuerpo. Segunda.' }, D.avance)).toBe('Primera frase del cuerpo.');
    expect(P.idea({ cita_memorable: '  ' + 'x '.repeat(400) }, D.avance).length).toBeLessThanOrEqual(300);
  });
  it('rechaza ids no válidos (no se escribe una página con una ruta inventada)', () => {
    expect(() => P.html({ lec: { ...lec, id: '../x' }, libro, base: BASE })).toThrow();
    expect(() => P.html({ lec, libro: { ...libro, id: 'x' }, base: BASE })).toThrow();
  });
});
