/* ═══════════════════════════════════════════
   COPIA DE SEGURIDAD (Tú → Copia de seguridad)
   Exporta a un archivo JSON lo personal: lecciones leídas y respuestas, repaso espaciado, favoritos,
   ideas guardadas, notas y listas. Importar combina con la cuenta (no borra nada) y pide confirmación
   antes de sobrescribir. Lógica pura y validación en lib/respaldo.js.
═══════════════════════════════════════════ */
(function () {
  const LISTAS_K = 'scs2_listas';

  async function leerCuenta() {
    const u = encodeURIComponent(USUARIO_ID), s = encodeURIComponent(SRS_USER);
    const [progreso, repaso, favoritos, notas] = await Promise.all([
      sbAll(`progreso?select=tipo,item_id,resultado,fecha&usuario_id=eq.${u}&order=fecha.asc`),
      sbAll(`repaso?select=modo,pregunta_id,leccion_id,nivel,proxima_revision,ultima_revision,veces_correcta,veces_incorrecta,estado,created_at&usuario_id=eq.${s}`),
      sbAll(`favoritos_usuario?select=tipo,item_id&usuario_id=eq.${u}`),
      sbAll(`notas?select=leccion_id,texto,updated_at&usuario_id=eq.${u}`),
    ]);
    const listas = typeof Listas !== 'undefined' ? Listas.normalizar(LS.get(LISTAS_K, [])) : LS.get(LISTAS_K, []);
    return { progreso: progreso || [], repaso: repaso || [], favoritos: favoritos || [], notas: (notas || []).filter(n => n.texto), listas };
  }

  function bloqueado() {
    if (typeof modoCarta === 'function' && modoCarta()) { toast('La copia de seguridad no está disponible en el enlace compartido'); return true; }
    return false;
  }

  async function exportar(btn) {
    if (bloqueado()) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Preparando…'; }
    try {
      const d = await leerCuenta();
      const archivo = Respaldo.construir({ ...d, usuario: (typeof Cuenta !== 'undefined' && Cuenta.activa && Cuenta.activa()) ? Cuenta.email() : '' });
      const blob = new Blob([JSON.stringify(archivo, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `mente-fria-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const leidas = new Set(d.progreso.filter(r => r.tipo === 'leccion' && r.resultado === 'correcta').map(r => r.item_id)).size;
      toast(`Respaldo descargado · ${leidas} lecciones leídas, ${d.repaso.length} tarjetas de repaso`);
    } catch (e) {
      console.warn('Respaldo:', e);
      toast('No se pudo preparar el respaldo. Inténtalo de nuevo.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Exportar'; }
    }
  }

  function elegir() {
    if (bloqueado()) return;
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.addEventListener('change', () => { if (inp.files && inp.files[0]) importar(inp.files[0]); });
    inp.click();
  }

  async function enLotes(filas, n, fn) { for (let i = 0; i < filas.length; i += n) await fn(filas.slice(i, i + n)); }
  const post = (ruta, filas, resolucion) => sb(ruta, { method: 'POST', headers: { 'Prefer': `return=minimal,resolution=${resolucion}` }, body: JSON.stringify(filas) });

  async function importar(file) {
    let obj;
    try {
      if (file.size > 30 * 1024 * 1024) { toast('El archivo es demasiado grande para ser un respaldo'); return; }
      obj = JSON.parse(await file.text());
    } catch (e) { toast('El archivo no es un JSON válido'); return; }
    const v = Respaldo.validar(obj, typeof Listas !== 'undefined' ? Listas.normalizar : null);
    if (!v.ok) { toast(v.errores[0] || 'El respaldo no es válido'); return; }

    // Las claves foráneas exigen que lecciones y preguntas sigan existiendo: se omiten las que ya no están.
    if (typeof corpusCompleto !== 'undefined' && corpusCompleto) { toast('Preparando la biblioteca…'); await corpusCompleto; }
    const lecIds = new Set(lecs.map(l => l.id)), pregIds = new Set(preg.map(p => p.id));
    const datos = v.datos;
    const antes = datos.repaso.length + datos.notas.length;
    datos.repaso = datos.repaso.filter(r => (r.modo === 'quiz' ? pregIds.has(r.pregunta_id) : lecIds.has(r.leccion_id)));
    datos.notas = datos.notas.filter(n => lecIds.has(n.leccion_id));
    const omitidas = antes - datos.repaso.length - datos.notas.length;

    let actual;
    try { actual = await leerCuenta(); } catch (e) { toast('No se pudo leer tu progreso actual. Inténtalo de nuevo.'); return; }
    const plan = Respaldo.planificar(datos, actual);
    const texto = Respaldo.textoConfirmacion(plan.resumen);
    const desc = Object.values(v.descartadas).reduce((a, b) => a + b, 0) + omitidas;
    if (!texto) { toast('Tu cuenta ya tiene todo lo que trae el respaldo'); return; }
    const fecha = v.creado ? new Date(v.creado).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' }) : 'fecha desconocida';
    const msg = `Importar el respaldo del ${fecha}${v.usuario ? ' (' + v.usuario + ')' : ''}.\n\n${texto}`
      + (desc ? `\n\n${desc} ${desc === 1 ? 'elemento no válido o que ya no existe se omitirá' : 'elementos no válidos o que ya no existen se omitirán'}.` : '')
      + '\n\n¿Continuar?';
    if (!confirm(msg)) return;

    toast('Importando…');
    const w = plan.escribir;
    try {
      await enLotes(w.progreso.map(r => ({ ...r, usuario_id: USUARIO_ID })), 500, f => post('progreso', f, 'ignore-duplicates'));
      const rep = w.repaso.map(({ created_at, ...r }) => ({ ...r, usuario_id: SRS_USER }));
      await enLotes(rep.filter(r => r.modo === 'quiz'), 500, f => post('repaso?on_conflict=usuario_id,pregunta_id', f, 'merge-duplicates'));
      await enLotes(rep.filter(r => r.modo === 'reflexion'), 500, f => post('repaso?on_conflict=usuario_id,leccion_id', f, 'merge-duplicates'));
      await enLotes(w.favoritos.map(r => ({ ...r, usuario_id: USUARIO_ID })), 500, f => post('favoritos_usuario?on_conflict=usuario_id,tipo,item_id', f, 'ignore-duplicates'));
      await enLotes(w.notas.map(r => ({ ...r, updated_at: r.updated_at || new Date().toISOString(), usuario_id: USUARIO_ID })), 200, f => post('notas?on_conflict=usuario_id,leccion_id', f, 'merge-duplicates'));
      if (w.cambiaListas) LS.set(LISTAS_K, typeof Listas !== 'undefined' ? Listas.normalizar(w.listas) : w.listas);
    } catch (e) {
      console.warn('Importar respaldo:', e);
      toast('La importación se interrumpió. Lo ya importado se conserva; puedes repetirla sin duplicar.');
      return;
    }
    toast('✓ Respaldo importado. Actualizando…');
    setTimeout(() => location.reload(), 1200);
  }

  window.RespaldoUI = { exportar, elegir, importar };
})();
