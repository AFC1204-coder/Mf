import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { createHash } from 'crypto';

const D = 'supabase/datos/20261226/', leer = f => fs.readFileSync(D + f, 'utf8');
describe('supabase/datos/20261226', () => {
  it('las huellas del SQL son las de los ficheros', () => {
    ['aplicar.sql', 'revertir.sql'].forEach(s => ['ideas.json', 'claves.json', 'enlaces.json'].forEach(f => expect(leer(s)).toContain(createHash('md5').update(leer(f)).digest('hex'))));
  });
  it('ids sin repetir, claves que cambian de verdad e ideas de tamaño de tarjeta', () => {
    ['ideas.json', 'claves.json', 'enlaces.json'].forEach(f => { const j = JSON.parse(leer(f)); expect(new Set(j.map(x => x[0])).size).toBe(j.length); });
    JSON.parse(leer('claves.json')).forEach(([, a, b]) => { expect(a).not.toBe(b); expect(b >= 0 && b <= 3).toBe(true); });
    JSON.parse(leer('ideas.json')).forEach(([, t]) => expect(t.length > 30 && t.length <= 200).toBe(true));
  });
});
