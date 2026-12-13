/**
 * Página estática de una lección para compartir (l/<id>.html). Los servicios que generan la vista previa de un
 * enlace (WhatsApp, Telegram, X, iMessage…) no ejecutan JavaScript ni leen el #hash: necesitan etiquetas Open Graph
 * en el HTML. La página las trae (título de la lección, su idea y el libro) y redirige al momento al enlace de carta
 * de siempre (?carta=1#leccion/<libro>/<lección>), así que la lectura compartida no cambia.
 * UMD: window.PaginaLeccion en el navegador, module.exports en Node (generador y tests).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PaginaLeccion = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plano = s => String(s || '').replace(/[#*_`>|]/g, '').replace(/\s+/g, ' ').trim();
  const recorta = (s, max) => (s.length <= max ? s : s.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[\s,;:—–-]+$/, '') + '…');

  /** Ruta de la página dentro del sitio. */
  const ruta = id => `l/${String(id).toLowerCase()}.html`;

  /** Texto de la vista previa: la idea de la lección (cita_memorable) o, si falta, su adelanto. */
  function idea(lec, avance) {
    const c = plano(lec && lec.cita_memorable);
    if (c) return recorta(c, 300);
    return recorta(plano(typeof avance === 'function' ? avance(lec, 200) : (lec && lec.idea_clave)), 300);
  }

  /** HTML de la página. base: URL absoluta del sitio terminada en «/» (p. ej. https://usuario.github.io/Mf/). */
  function html(o) {
    const { lec, libro, base, avance } = o;
    if (!lec || !UUID.test(lec.id) || !libro || !UUID.test(libro.id)) throw new Error('Lección o libro sin id válido');
    const destino = `../?carta=1#leccion/${libro.id}/${lec.id}`;
    const absDestino = `${base}?carta=1#leccion/${libro.id}/${lec.id}`;
    const titulo = plano(lec.titulo) || 'Lección';
    const deLibro = [plano(libro.titulo), plano(libro.autor)].filter(Boolean).join(' — ');
    const texto = idea(lec, avance);
    const desc = texto || deLibro;
    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)} · Mente fría</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Mente fría">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(titulo)}${deLibro ? ' · ' + esc(deLibro) : ''}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(base + ruta(lec.id))}">
<meta property="og:image" content="${esc(base)}icon-512.png">
<meta property="og:image:width" content="512">
<meta property="og:image:height" content="512">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(desc)}">
<link rel="canonical" href="${esc(absDestino)}">
<meta http-equiv="refresh" content="0; url=${esc(destino)}">
<script>location.replace(${JSON.stringify(destino).replace(/</g, '\\u003c')});</script>
<style>body{margin:0;padding:2rem 1.25rem;background:#080808;color:#e8e2d6;font:17px/1.55 Georgia,serif}main{max-width:36rem;margin:0 auto}p{margin:0 0 1rem}small{color:#b0a898;font:14px/1.4 system-ui,sans-serif}a{color:#d4b25c}</style>
</head>
<body><main>
<p><small>${esc(deLibro)}</small></p>
<h1 style="font-size:1.35rem;font-weight:500">${esc(titulo)}</h1>
${texto ? `<p>${esc(texto)}</p>` : ''}
<p><a href="${esc(destino)}">Abrir la lección en Mente fría →</a></p>
</main></body>
</html>
`;
  }

  return { ruta, idea, html, UUID };
});
