/* La figura en grande: el esquema de la lección dibujado como escena, no como lista. Cada patrón tiene su dibujo
   (campos enfrentados, camino, anillo, ramas, burbujas…) y todo él es función del tiempo: `pinta(t)` deja la escena
   como está en el segundo t, así que el mismo código sirve para una imagen quieta y para el vídeo (ver `vivas` en
   compartir_frames.py). Los rótulos son los del esquema, literales; aquí solo se decide dónde van y cómo se mueven.

   datos: { patron, pieces:[{t,tone,icon,ini}], centro, centro_sub, polos, pos, ev:[{t,on:[…],act}], entra: segundo en que se dibuja o null } */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var CAMBIO = 0.6;   // lo que tarda la escena en pasar de una pieza a otra
  var ENTRADA = 0.5;  // lo que tarda en dibujarse cada pieza al empezar, escalonadas
  var MIN = 32;       // ningún rótulo se dibuja con letra menor

  function acota(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function suave(x) { x = acota(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function frena(x) { return 1 - Math.pow(1 - acota(x), 3); }
  function rebota(x) { x = acota(x); var c = 1.4; return x === 0 ? 0 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function mezcla(a, b, k) { return a + (b - a) * k; }

  function nodo(padre, tag, attrs, estilo) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (estilo) e.setAttribute('style', estilo);
    padre.appendChild(e);
    return e;
  }
  function pon(e, attrs) { for (var k in attrs) e.setAttribute(k, typeof attrs[k] === 'number' ? attrs[k].toFixed(2) : attrs[k]); }

  /* Un rótulo: caja de ancho fijo cuya letra es la mayor (hasta `max`) con la que cabe entero y sin partir palabras. */
  function rotulo(host, texto, ancho, alto, max, clase) {
    ancho = Math.floor(ancho);  // con decimales, scrollWidth (que redondea) diría siempre que no cabe
    var p = document.createElement('p');
    p.className = 'esc-t ' + (clase || '');
    p.style.width = ancho + 'px';
    p.innerHTML = texto;
    host.appendChild(p);
    var px = max;
    do { p.style.fontSize = px + 'px'; px -= 2; } while (px >= MIN && (p.offsetHeight > alto || p.scrollWidth > ancho));
    p.dataset.w = p.offsetWidth; p.dataset.h = p.offsetHeight;
    return p;
  }
  /* Coloca un rótulo por su ancla (ax, ay en 0..1 de su caja). */
  function coloca(p, x, y, ax, ay, escala, op) {
    var w = +p.dataset.w, h = +p.dataset.h;
    p.dataset.t = 'translate(' + (x - ax * w * escala).toFixed(2) + 'px,' + (y - ay * h * escala).toFixed(2) + 'px) scale(' + escala.toFixed(4) + ')';
    p.style.transform = p.dataset.t;  // con el origen arriba a la izquierda (CSS)
    p.style.opacity = op.toFixed(3);
  }

  function monta(host, d) {
    var W = host.clientWidth, H = host.clientHeight, n = d.pieces.length, alto = H > W * 0.62;
    host.innerHTML = '';
    var svg = nodo(host, 'svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H });
    var ev = d.ev && d.ev.length ? d.ev : [{ t: 0, on: [], act: -1 }];
    var piezas = d.pieces.map(function (p, j) { return { p: p, j: j, tn: 'tn-' + (p.tone || 'a') }; });

    /* Un valor que cada suceso manda a otro sitio, siempre continuo aunque lleguen seguidos. */
    function valor(t, de) {
      var v = de(ev[0]);
      for (var i = 1; i < ev.length && ev[i].t <= t; i++) {
        var hasta = i + 1 < ev.length ? Math.min(t, ev[i + 1].t) : t;
        v = mezcla(v, de(ev[i]), suave((hasta - ev[i].t) / CAMBIO));
      }
      return v;
    }
    function activo(j, t) { return valor(t, function (e) { return e.act === j ? 1 : 0; }); }
    function dicho(j, t) { return valor(t, function (e) { return e.on.indexOf(j) >= 0 || e.act === j ? 1 : 0; }); }
    function entra(j, t) { return typeof d.entra === 'number' ? (t - d.entra - 0.13 * j) / ENTRADA : 1; }
    function opaco(j, t) { return mezcla(0.5, 1, dicho(j, t)) * acota(entra(j, t) * 1.6); }

    /* Un disco con su número, su icono aprobado o sus iniciales. */
    function disco(q, r) {
      var g = nodo(svg, 'g', { 'class': q.tn });
      q.halo = nodo(g, 'circle', { r: r }, 'fill:none;stroke:var(--tn2);stroke-width:5');
      q.fondo = nodo(g, 'circle', { r: r }, 'fill:#121214');
      q.tinta = nodo(g, 'circle', { r: r }, 'fill:var(--tn2)');
      q.borde = nodo(g, 'circle', { r: r }, 'fill:none;stroke:var(--tn2);stroke-width:5');
      var trazo = q.p.icon ? window.csIcono(q.p.icon) : '';
      if (trazo) {
        q.sig = nodo(g, 'g', {}, 'fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round');
        q.sig.innerHTML = '<g transform="scale(' + (r * 1.12 / 24) + ') translate(-12 -12)">' + trazo + '</g>';
      } else {
        var s = q.p.ini || String(q.j + 1);
        q.sig = nodo(g, 'text', { 'text-anchor': 'middle', y: r * 0.33, 'class': 'esc-n', 'font-size': r * (s.length > 3 ? 0.68 : s.length > 1 ? 0.8 : 0.95) });
        q.sig.textContent = s;
      }
      q.g = g; q.r = r;
    }
    function pintaDisco(q, x, y, t) {
      var a = activo(q.j, t), o = dicho(q.j, t), e = entra(q.j, t), pulso = (t * 0.7) % 1;
      pon(q.g, { transform: 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') scale(' + Math.max(0.001, rebota(e) * mezcla(0.9, 1.16, a)).toFixed(4) + ')' });
      q.borde.style.opacity = q.sig.style.opacity = mezcla(0.5, 1, o).toFixed(3);  // el fondo no se aclara: taparía mal la línea que pasa por detrás
      pon(q.tinta, { opacity: mezcla(0.08, 1, a) + 0.14 * o * (1 - a) });
      q.borde.style.strokeDasharray = o > 0.5 ? 'none' : '10 12';
      pon(q.halo, { r: q.r * (1.02 + 0.42 * pulso), opacity: a * (1 - pulso) * 0.75 });
      var c = a > 0.5 ? '#0a0a0b' : 'var(--tn2)';
      if (q.sig.tagName === 'text') q.sig.style.fill = c; else q.sig.style.stroke = c;
    }
    function rot(q) { return window.csRotulo(q.p.t); }
    /* El centro y su apostilla («lectura nuestra»): si el esquema la lleva, no se puede callar. */
    var htmlCentro = d.centro ? window.csRotulo(d.centro) + (d.centro_sub ? '<small>' + window.csRotulo(d.centro_sub) + '</small>' : '') : '';

    var pinta;

    /* ── campos enfrentados (un contraste): el que se nombra gana terreno; en cada uno sube su propia trama ── */
    function campos() {
      var hueco = 22, L = (alto ? H : W) - hueco * (n - 1), gana = n === 2 ? 0.5 : 0.6, minimo = L / (n + gana), traves = alto ? W : H;
      var defs = nodo(svg, 'defs');
      piezas.forEach(function (q) {
        q.clip = nodo(nodo(defs, 'clipPath', { id: 'campo' + q.j }), 'rect', { rx: 40 });
        q.g = nodo(svg, 'g', { 'class': q.tn });
        q.caja = nodo(q.g, 'rect', { rx: 40 }, 'fill:var(--tn2);stroke:var(--tn2);stroke-width:5');
        var dentro = nodo(q.g, 'g', { 'clip-path': 'url(#campo' + q.j + ')' });
        q.motas = [];
        for (var k = 0; k < 16; k++) q.motas.push(nodo(dentro, 'circle', { r: 10 + (k * 37 % 5) * 9 }, 'fill:var(--tn2)'));
        q.onda = nodo(dentro, 'circle', {}, 'fill:none;stroke:var(--tn2);stroke-width:6');
        var w = (alto ? traves : minimo) - 90, h = (alto ? minimo : traves) - (q.p.icon && !alto ? 210 : 70);
        q.lab = rotulo(host, rot(q), w / 1.12, h / 1.12, alto ? 72 : 84, 'c ' + q.tn);
        if (q.p.icon) { disco(q, alto ? 52 : 66); q.disco = q.g; }
        q.g = q.caja.parentNode;
      });
      pinta = function (t) {
        var pesos = piezas.map(function (q) { return 1 + gana * activo(q.j, t); }), suma = pesos.reduce(function (a, b) { return a + b; }, 0), x = 0;
        piezas.forEach(function (q, j) {
          var largo = L * pesos[j] / suma, a = activo(j, t), o = dicho(j, t), e = frena(entra(j, t));
          var r = alto ? { x: 3 + (j % 2 ? 1 : -1) * (1 - e) * W, y: x + 3, width: W - 6, height: largo - 6 } : { x: x + 3 + (j < n / 2 ? -1 : 1) * (1 - e) * W * 0.6, y: 3, width: largo - 6, height: H - 6 };
          x += largo + hueco;
          pon(q.caja, r); pon(q.clip, r);
          pon(q.caja, { 'fill-opacity': 0.05 + 0.05 * o + 0.14 * a, 'stroke-opacity': 0.3 + 0.25 * o + 0.45 * a });
          q.caja.style.strokeDasharray = o > 0.5 ? 'none' : '16 14';
          var cx = r.x + r.width / 2, cy = r.y + r.height / 2;
          q.motas.forEach(function (m, k) {
            var f = ((k * 0.618 + k * k * 0.137) % 1 + t * (0.035 + (k % 4) * 0.012)) % 1;
            pon(m, { cx: r.x + ((k * 0.7549 + 0.07) % 1) * r.width + 14 * Math.sin(t * 0.8 + k), cy: r.y + r.height * (1.12 - 1.24 * f), opacity: (0.05 + 0.13 * a + 0.03 * o) * Math.sin(Math.PI * f) });
          });
          var ph = (t * 0.45) % 1;
          pon(q.onda, { cx: cx, cy: cy, r: 60 + ph * Math.max(r.width, r.height) * 0.62, opacity: a * (1 - ph) * 0.38 });
          var dy = 0;
          if (q.disco) {
            var s = q.r * 1.16 + 14, th = +q.lab.dataset.h; dy = s;
            var guarda = q.g; q.g = q.disco; pintaDisco(q, cx, cy - th / 2 - 4, t); q.g = guarda;
          }
          coloca(q.lab, cx, cy + dy, 0.5, 0.5, mezcla(0.98, 1.12, a), opaco(j, t));
        });
      };
    }

    /* ── un trazo que se recorre: la línea tenue es el recorrido entero; la viva, lo ya contado, con luz que circula ── */
    function trazado(nodos, cerrado, curva) {
      var tenue = nodo(svg, 'path', {}, 'fill:none;stroke:var(--cs-ink3);stroke-width:6;stroke-dasharray:4 16;stroke-linecap:round');
      var viva = nodo(svg, 'path', {}, 'fill:none;stroke:var(--accent);stroke-width:9;stroke-linecap:round');
      var hitos = [0], total = 0, dd = 'M' + nodos[0].x + ' ' + nodos[0].y, tramos = cerrado ? n : n - 1;
      for (var i = 0; i < tramos; i++) {
        var a = nodos[i], b = nodos[(i + 1) % n], c = curva(a, b, i);
        var solo = nodo(svg, 'path', { d: 'M' + a.x + ' ' + a.y + c }); total += solo.getTotalLength(); solo.remove();
        hitos.push(total); dd += c;
      }
      pon(tenue, { d: dd }); pon(viva, { d: dd });
      var flechas = [];
      for (var f = 0; f < tramos; f++) flechas.push(nodo(svg, 'path', { d: 'M-13 -15 L13 0 L-13 15' }, 'fill:none;stroke-width:8;stroke-linecap:round;stroke-linejoin:round'));
      var luces = [0, 1, 2, 3, 4, 5].map(function () { return nodo(svg, 'circle', { r: 8 }, 'fill:#fff6df'); });
      var viajero = nodo(svg, 'circle', { r: 17 }, 'fill:#fff6df;stroke:var(--accent);stroke-width:8');
      function largoEn(k) { var i = Math.min(Math.floor(k), hitos.length - 2); return i < 0 ? 0 : mezcla(hitos[i], hitos[i + 1], k - i); }
      return function (t) {
        var e = typeof d.entra === 'number' ? acota((t - d.entra) / (ENTRADA + 0.13 * n)) : 1;
        var lejos = valor(t, function (s) { return Math.max(-1, s.act, Math.max.apply(null, s.on.concat([-1]))); });
        if (cerrado) lejos += valor(t, function (s) { return s.on.length === n ? 1 : 0; });  // la vuelta se cierra cuando se han contado todas
        var donde = valor(t, function (s) { return s.act >= 0 ? s.act : Math.max(0, Math.max.apply(null, s.on.concat([0]))); });
        var hecho = largoEn(Math.max(0, lejos));
        tenue.style.opacity = e * 0.75;
        viva.style.strokeDasharray = hecho.toFixed(1) + ' ' + (total + 50);
        viva.style.opacity = hecho > 1 ? 1 : 0;
        flechas.forEach(function (fl, i) {
          var l = (hitos[i] + hitos[i + 1]) / 2, p = tenue.getPointAtLength(l - 2), q = tenue.getPointAtLength(l + 2);
          pon(fl, { transform: 'translate(' + ((p.x + q.x) / 2) + ' ' + ((p.y + q.y) / 2) + ') rotate(' + (Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI) + ')', opacity: e * (hecho > l ? 1 : 0.5) });
          fl.style.stroke = hecho > l ? 'var(--accent)' : 'var(--cs-ink3)';
        });
        luces.forEach(function (c, i) {
          var l = ((t * 130 + i * hecho / luces.length) % Math.max(hecho, 1)), p = tenue.getPointAtLength(l);
          pon(c, { cx: p.x, cy: p.y, opacity: hecho > 60 ? 0.85 * Math.min(1, l / 40, (hecho - l) / 40) : 0 });
        });
        var pv = tenue.getPointAtLength(largoEn(donde));
        pon(viajero, { cx: pv.x, cy: pv.y, opacity: lejos > -0.5 ? 1 : 0 });
      };
    }

    /* ── filas (vídeo vertical): discos a la izquierda y su rótulo al lado; con centro, las ramas bajan de él ── */
    function filas(conLinea) {
      var cab = d.centro ? 120 : 0, paso = (H - cab) / n, r = Math.min(58, paso * 0.34), X = r * 1.3 + (d.centro ? 40 : 0);
      piezas.forEach(function (q, j) { q.x = X + (conLinea ? (j % 2 ? 26 : 0) : 0); q.y = cab + paso * (j + 0.5); });
      var linea = conLinea ? trazado(piezas, false, function (a, b) { var m = (a.y + b.y) / 2; return ' C' + a.x + ' ' + m + ' ' + b.x + ' ' + m + ' ' + b.x + ' ' + b.y; }) : null;
      var hub = d.centro ? rotulo(host, htmlCentro, W - 80, 106, 48, 'c hub') : null;
      if (hub && !conLinea) piezas.forEach(function (q) { q.rama = nodo(svg, 'path', { d: 'M16 60 V' + (q.y - 30) + ' Q16 ' + q.y + ' 46 ' + q.y + ' H' + (q.x - r) }, 'fill:none;stroke:var(--accent);stroke-width:6'); });
      piezas.forEach(function (q) { disco(q, r); q.lab = rotulo(host, rot(q), (W - q.x - r * 1.3 - 30) / 1.1, paso * 0.86, 58, q.tn); });
      pinta = function (t) {
        if (linea) linea(t);
        if (hub) coloca(hub, W / 2, 50, 0.5, 0.5, 1, typeof d.entra === 'number' ? acota((t - d.entra) * 3) : 1);
        piezas.forEach(function (q, j) {
          if (q.rama) q.rama.style.opacity = (0.25 + 0.5 * dicho(j, t) + 0.25 * activo(j, t)) * acota(entra(j, t));
          pintaDisco(q, q.x, q.y, t);
          coloca(q.lab, q.x + r * 1.3 + 14, q.y, 0, 0.5, mezcla(1, 1.1, activo(j, t)), opaco(j, t));
        });
      };
    }

    /* ── camino: los pasos en su orden, de izquierda a derecha ── */
    function camino() {
      var paso = W / n, r = Math.min(78, paso * 0.26), Y = r * 1.5 + 26;
      piezas.forEach(function (q, j) { q.x = paso * (j + 0.5); q.y = Y + (j % 2 ? 44 : 0); });
      var linea = trazado(piezas, false, function (a, b) { var m = (a.x + b.x) / 2; return ' C' + m + ' ' + a.y + ' ' + m + ' ' + b.y + ' ' + b.x + ' ' + b.y; });
      piezas.forEach(function (q) { disco(q, r); q.lab = rotulo(host, rot(q), (paso - 34) / 1.1, (H - Y - 44 - r * 1.2 - 24) / 1.1, 58, 'c ' + q.tn); });
      pinta = function (t) {
        linea(t);
        piezas.forEach(function (q, j) {
          pintaDisco(q, q.x, q.y, t);
          coloca(q.lab, q.x, q.y + r * 1.2 + 24, 0.5, 0, mezcla(1, 1.1, activo(j, t)), opaco(j, t));
        });
      };
    }

    /* ── alrededor de un centro: un anillo que gira (ciclo) o ramas que salen de él (radial) ── */
    function alrededor(anillo) {
      var cx = W / 2, cy = H / 2, r = n > 4 ? 50 : 60, rx = anillo ? W * 0.17 : W * 0.2, ry = H / 2 - r * 1.2 - 8;
      piezas.forEach(function (q, j) {
        if (anillo) {
          var a = (n === 4 ? -135 : n === 3 ? -150 : -90 - 180 / n) + 360 / n * j, rad = a * Math.PI / 180;
          q.a = rad; q.x = cx + rx * Math.cos(rad) * (n === 4 ? 1.25 : 1.1); q.y = cy + ry * Math.sin(rad) * (n === 4 ? 1.12 : 1);
          q.der = q.x > cx - 5;
        } else {
          var izq = Math.floor(n / 2), der = j >= izq, k = der ? j - izq : j, m = der ? n - izq : izq;
          q.der = der; q.y = m === 1 ? cy : cy - ry * (m === 2 ? 0.72 : 1) + 2 * ry * (m === 2 ? 0.72 : 1) * k / (m - 1);
          q.x = cx + (der ? 1 : -1) * rx * (m === 3 && k !== 1 ? 0.86 : 1.06);
        }
      });
      var linea = anillo ? trazado(piezas, true, function (a, b) { return ' A' + (rx * 1.25) + ' ' + (ry * 1.06) + ' 0 0 1 ' + b.x + ' ' + b.y; }) : null;
      var R = anillo ? 0 : 138, centro = d.centro ? rotulo(host, htmlCentro, anillo ? rx * 1.5 : R * 1.74, anillo ? ry * 1.0 : R * 1.5, anillo ? 50 : 44, 'c hub') : null;
      if (!anillo) {
        piezas.forEach(function (q) {
          var x0 = cx + (q.der ? R : -R) * 0.8, m = (x0 + q.x) / 2;
          q.rama = nodo(svg, 'path', { d: 'M' + x0 + ' ' + cy + ' C' + m + ' ' + cy + ' ' + m + ' ' + q.y + ' ' + q.x + ' ' + q.y, 'class': q.tn }, 'fill:none;stroke:var(--tn2);stroke-linecap:round');
          q.largo = q.rama.getTotalLength();
          q.pulsos = [0, 1, 2].map(function () { return nodo(svg, 'circle', { r: 8 }, 'fill:#fff6df'); });
        });
        var ondas = [0, 1].map(function () { return nodo(svg, 'circle', { cx: cx, cy: cy }, 'fill:none;stroke:var(--accent);stroke-width:4'); });
        var nucleo = nodo(svg, 'circle', { cx: cx, cy: cy, r: R }, 'fill:color-mix(in srgb, var(--accent) 16%, #101012);stroke:var(--accent);stroke-width:6');
        var red = centro ? null : nodo(svg, 'g', { transform: 'translate(' + cx + ' ' + cy + ') scale(5) translate(-12 -12)' }, 'fill:none;stroke:var(--accent);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round');
        if (red) red.innerHTML = window.csIcono('red');
      }
      piezas.forEach(function (q) {
        disco(q, r);
        var hueco = q.der ? W - q.x : q.x;
        q.lab = rotulo(host, rot(q), (hueco - r * 1.3 - 16) / 1.1, (anillo && n < 5 || n < 5 ? H * 0.4 : H / 3 - 16) / 1.1, n > 4 ? 48 : 56, (q.der ? '' : 'd ') + q.tn);
      });
      pinta = function (t) {
        var e0 = typeof d.entra === 'number' ? acota((t - d.entra) / ENTRADA) : 1;
        if (linea) linea(t);
        if (centro) coloca(centro, cx, cy, 0.5, 0.5, 1, e0);
        if (!anillo) {
          pon(nucleo, { r: Math.max(0.1, R * rebota(e0) * (1 + 0.012 * Math.sin(t * 1.7))) });
          ondas.forEach(function (o, i) { var f = (t * 0.3 + i / 2) % 1; pon(o, { r: R * (1 + 0.5 * f), opacity: e0 * (1 - f) * 0.4 }); });
          if (red) red.style.opacity = e0;
        }
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t);
          if (q.rama) {
            q.rama.style.strokeWidth = mezcla(5, 11, a); q.rama.style.opacity = 0.28 + 0.4 * o + 0.32 * a;
            q.rama.style.strokeDasharray = (q.largo * frena(entra(j, t))).toFixed(1) + ' ' + (q.largo + 20);
            q.pulsos.forEach(function (c, i) { var f = (t * 0.55 + i / 3) % 1, p = q.rama.getPointAtLength(f * q.largo); pon(c, { cx: p.x, cy: p.y, opacity: a * Math.sin(Math.PI * f) * 0.95 }); });
          }
          pintaDisco(q, q.x, q.y, t);
          coloca(q.lab, q.x + (q.der ? 1 : -1) * (r * 1.22 + 16), q.y, q.der ? 0 : 1, 0.5, mezcla(1, 1.1, a), opaco(j, t));
        });
      };
    }

    /* ── burbujas: cosas sueltas, sin orden entre sí, que flotan; las que se nombran crecen ── */
    function burbujas(dentro) {
      var fil = alto && n > 2 ? Math.ceil(n / 2) : 1, col = Math.ceil(n / fil), px = W / col, py = H / fil;
      var r = dentro ? Math.min(px * 0.43, py * 0.42, 215) : Math.min(px * 0.3, py * 0.27, 130);
      if (!dentro && n > 1 && d.patron !== 'vineta') piezas.forEach(function (q, j) { if (j) q.lazo = nodo(svg, 'path', {}, 'fill:none;stroke:var(--tn2);stroke-width:5;stroke-dasharray:3 15;stroke-linecap:round'); });
      piezas.forEach(function (q, j) {
        var f = Math.floor(j / col), enFila = f === fil - 1 ? n - f * col : col;
        q.x = W / 2 + (j - f * col - (enFila - 1) / 2) * px; q.y = py * (f + 0.5) + (fil === 1 && n > 2 ? (j % 2 ? 1 : -1) * Math.min(18, H * 0.03) : 0);
        if (q.lazo) q.lazo.setAttribute('class', q.tn);
        if (dentro) {
          q.g = nodo(svg, 'g', { 'class': q.tn });
          q.onda = nodo(q.g, 'circle', {}, 'fill:none;stroke:var(--tn2);stroke-width:4');
          q.bola = nodo(q.g, 'circle', { r: r }, 'fill:color-mix(in srgb, var(--tn2) 16%, #111113);stroke:var(--tn2);stroke-width:5');
          q.orbita = nodo(q.g, 'circle', { r: 11 }, 'fill:var(--tn2)');
          var trazo = q.p.icon ? window.csIcono(q.p.icon) : '';
          if (trazo) nodo(q.g, 'g', { transform: 'translate(0 ' + (-r * 0.5) + ') scale(' + (r * 0.5 / 24) + ') translate(-12 -12)' }, 'fill:none;stroke:var(--tn2);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round').innerHTML = trazo;
          q.baja = trazo ? r * 0.22 : 0;
          q.lab = rotulo(host, rot(q), r * 1.62, r * (trazo ? 0.86 : 1.2), 66, 'c ' + q.tn);
        } else {
          disco(q, r);
          q.lab = rotulo(host, rot(q), (px - 30) / 1.08, py - r * 2.55 - 40, 56, 'c ' + q.tn);
        }
      });
      pinta = function (t) {
        var pos = piezas.map(function (q, j) { return { x: q.x + 5 * Math.sin(t * 0.9 + j * 2.1), y: q.y + 9 * Math.sin(t * 1.15 + j * 1.7) }; });
        piezas.forEach(function (q, j) {
          var p = pos[j], a = activo(j, t), o = dicho(j, t), e = entra(j, t);
          if (dentro) {
            var s = Math.max(0.001, rebota(e) * mezcla(0.97, 1.06, a)), g = t * 0.6 + j * 1.9, f = (t * 0.35 + j * 0.31) % 1;
            pon(q.g, { transform: 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') scale(' + s.toFixed(4) + ')', opacity: mezcla(0.55, 1, o) });
            pon(q.orbita, { cx: r * Math.cos(g), cy: r * Math.sin(g) });
            pon(q.onda, { r: r * (1 + 0.16 * f), opacity: (1 - f) * 0.4 * o });
            coloca(q.lab, p.x, p.y + q.baja * s, 0.5, 0.5, s, opaco(j, t));
          } else {
            var dy = -(+q.lab.dataset.h + 26) / 2;
            if (q.lazo) { var w = pos[j - 1]; pon(q.lazo, { d: 'M' + (w.x + r * 1.3) + ' ' + (w.y + dy) + ' L' + (p.x - r * 1.3) + ' ' + (p.y + dy), opacity: Math.abs(q.y - piezas[j - 1].y) < py / 2 ? 0.7 * acota(e) * mezcla(0.4, 1, o) : 0 }); }
            pintaDisco(q, p.x, p.y + dy, t);
            coloca(q.lab, p.x, p.y + dy + r * 1.2 + 26, 0.5, 0, mezcla(1, 1.08, a), opaco(j, t));
          }
        });
      };
    }

    /* ── espectro: la línea entre dos polos y un cursor que va al punto que se nombra ── */
    function espectro() {
      var Y = 200, m = W / n / 2, r = 54;
      nodo(svg, 'rect', { x: 0, y: Y - 9, width: W, height: 18, rx: 9 }, 'fill:color-mix(in srgb, var(--accent) 45%, #18181a)');
      var luz = nodo(svg, 'ellipse', { cy: Y, rx: 130, ry: 22 }, 'fill:var(--accent)');
      var polos = (d.polos || []).map(function (p, i) { return rotulo(host, window.csRotulo(p), W * 0.44, 90, 42, i ? 'd polo' : 'polo'); });
      // Cada punto, donde el esquema lo pone entre los dos polos; solo se apartan lo justo para que sus rótulos no se pisen.
      piezas.forEach(function (q, j) {
        var p = d.pos && d.pos[j];
        q.x = typeof p === 'number' ? Math.max(m, Math.min(W - m, p * W)) : m + j * 2 * m;
      });
      for (var v = 0; v < 40; v++) for (var i = 1; i < n; i++) {
        var falta = 2 * m - (piezas[i].x - piezas[i - 1].x);
        if (falta > 0.5) { piezas[i - 1].x = Math.max(m, piezas[i - 1].x - falta / 2); piezas[i].x = Math.min(W - m, piezas[i].x + falta / 2); }
      }
      piezas.forEach(function (q) { disco(q, r); q.lab = rotulo(host, rot(q), (2 * m - 40) / 1.1, H - Y - r * 1.3 - 40, 56, 'c ' + q.tn); });
      pinta = function (t) {
        polos.forEach(function (p, i) { coloca(p, i ? W : 0, 0, i, 0, 1, 1); });
        var x = valor(t, function (e) { return e.act >= 0 ? piezas[e.act].x : W / 2; });
        pon(luz, { cx: x + 16 * Math.sin(t * 1.3), opacity: 0.6 });
        piezas.forEach(function (q, j) { pintaDisco(q, q.x, Y, t); coloca(q.lab, q.x, Y + r * 1.2 + 24, 0.5, 0, mezcla(1, 1.1, activo(j, t)), opaco(j, t)); });
      };
    }

    /* ── cuadrantes: cada casilla se llena cuando se nombra ── */
    function cuadrantes() {
      var h = 18, w = (W - h) / 2, a = (H - h) / 2;
      piezas.forEach(function (q, j) {
        q.x = (j % 2) * (w + h); q.y = Math.floor(j / 2) * (a + h);
        q.g = nodo(svg, 'g', { 'class': q.tn });
        q.caja = nodo(q.g, 'rect', { x: q.x + 3, y: q.y + 3, width: w - 6, height: a - 6, rx: 32 }, 'fill:var(--tn2);stroke:var(--tn2);stroke-width:5');
        q.lab = rotulo(host, rot(q), (w - 90) / 1.1, (a - 40) / 1.1, 62, 'c ' + q.tn);
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var act = activo(j, t), o = dicho(j, t);
          pon(q.g, { opacity: acota(entra(j, t)) });
          pon(q.caja, { 'fill-opacity': 0.05 + 0.06 * o + (0.13 + 0.05 * Math.sin(t * 2)) * act, 'stroke-opacity': 0.3 + 0.25 * o + 0.45 * act });
          coloca(q.lab, q.x + w / 2, q.y + a / 2, 0.5, 0.5, mezcla(1, 1.1, act), opaco(j, t));
        });
      };
    }

    /* Todos los rótulos de las piezas, con la misma letra: la del que menos sitio tiene. Si no, el tamaño diría que uno importa más. */
    function iguala() {
      var px = Math.min.apply(null, piezas.map(function (q) { return parseFloat(q.lab.style.fontSize); }));
      piezas.forEach(function (q) { q.lab.style.fontSize = px + 'px'; q.lab.dataset.w = q.lab.offsetWidth; q.lab.dataset.h = q.lab.offsetHeight; });
    }

    /* ── emblema: qué tipo de momento es (la respuesta, el matiz, qué probar…), con un anillo que se completa frase a frase ── */
    function emblema() {
      var R = Math.min(W, H) * 0.31, cx = W / 2, cy = H / 2, vuelta = 2 * Math.PI * R * 1.3;
      var ondas = [0, 1, 2].map(function () { return nodo(svg, 'circle', { cx: cx, cy: cy }, 'fill:none;stroke:var(--tone);stroke-width:3'); });
      nodo(svg, 'circle', { cx: cx, cy: cy, r: R }, 'fill:color-mix(in srgb, var(--tone) 15%, #101012)');
      var carril = nodo(svg, 'circle', { cx: cx, cy: cy, r: R * 1.3 }, 'fill:none;stroke:color-mix(in srgb, var(--tone) 26%, transparent);stroke-width:6;stroke-dasharray:3 15;stroke-linecap:round');
      var arco = nodo(svg, 'circle', { cx: cx, cy: cy, r: R * 1.3, transform: 'rotate(-90 ' + cx + ' ' + cy + ')' }, 'fill:none;stroke:var(--tone);stroke-width:9;stroke-linecap:round');
      var sat = [0, 1].map(function (i) { return nodo(svg, 'circle', { r: i ? 7 : 11 }, 'fill:var(--tone)'); });
      // El icono del momento y los de lo que la voz nombra en él: uno se encoge y el siguiente se dibuja en su sitio.
      var icos = [d.icono].concat(d.iconos || []).map(function (nombre, k) {
        var g = nodo(svg, 'g', {}, 'fill:none;stroke:var(--tone);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round');
        g.innerHTML = window.csIcono(nombre);
        return { g: g, es: function (s) { return (k ? s.ico === nombre : !s.ico) ? 1 : 0; }, trazos: [].map.call(g.querySelectorAll('path,circle,line,polyline,polygon,rect,ellipse'), function (e) { return { e: e, l: e.getTotalLength ? e.getTotalLength() : 60 }; }) };
      });
      pinta = function (t) {
        var e = typeof d.entra === 'number' ? (t - d.entra) / 0.9 : 1, golpe = 0;
        ev.forEach(function (s) { if (s.t > 0 && t >= s.t) golpe = Math.max(golpe, 1 - (t - s.t) / 0.7); });
        golpe = Math.max(0, golpe);
        var s = R * 1.15 / 24 * (1 + 0.1 * golpe * golpe + 0.015 * Math.sin(t * 1.6));
        icos.forEach(function (i) {
          var w = i.es(ev[0]) && ev.length < 2 ? 1 : valor(t, i.es), k = acota(2 * w - 1);  // nunca dos a la vez
          pon(i.g, { transform: 'translate(' + cx + ' ' + (cy + 4 * Math.sin(t * 1.2)).toFixed(2) + ') rotate(' + (3 * Math.sin(t * 0.8) - 40 * (1 - k)).toFixed(2) + ') scale(' + (s * mezcla(0.55, 1, k)).toFixed(4) + ') translate(-12 -12)', opacity: k });
          var h = Math.min(e, k);
          i.trazos.forEach(function (q) { q.e.style.strokeDasharray = h >= 1 ? 'none' : (q.l * suave(h)).toFixed(2) + ' ' + (q.l + 1); q.e.style.opacity = h <= 0 ? 0 : 1; });
        });
        ondas.forEach(function (o, i) { var f = (t * 0.22 + i / 3) % 1; pon(o, { r: R * (1 + 0.6 * f), opacity: acota(e) * (1 - f) * (0.3 + 0.5 * golpe) }); });
        pon(carril, { transform: 'rotate(' + (t * 7 % 360).toFixed(2) + ' ' + cx + ' ' + cy + ')', opacity: acota(e) });
        var parte = valor(t, function (x) { return x.on.length / Math.max(1, d.pasos); });
        arco.style.strokeDasharray = (vuelta * parte).toFixed(1) + ' ' + (vuelta + 20); arco.style.opacity = parte > 0.005 ? 1 : 0;
        sat.forEach(function (c, i) { var g = (i ? -0.5 : 0.7) * t + i * 2.2, r = R * (i ? 1.12 : 1.3); pon(c, { cx: cx + r * Math.cos(g), cy: cy + r * Math.sin(g), opacity: acota(e) }); });
      };
    }

    /* ── ruta: las paradas de un recorrido (las ideas de un libro, los momentos de un relato). La cámara va de una a otra ── */
    function ruta() {
      var raiz = svg, paso = Math.min(W * 0.62, 620), r = H * 0.27, cy = H * 0.5;
      svg = nodo(raiz, 'g');
      var mundo = svg;
      mundo.style.setProperty('--accent', 'var(--tone)');
      piezas.forEach(function (q, j) { q.x = j * paso; q.y = cy + (j % 2 ? 1 : -1) * H * 0.13; });
      var linea = trazado(piezas, false, function (a, b) { var m = (a.x + b.x) / 2; return ' C' + m + ' ' + a.y + ' ' + m + ' ' + b.y + ' ' + b.x + ' ' + b.y; });
      piezas.forEach(function (q) { disco(q, r); });
      svg = raiz;
      pinta = function (t) {
        var c = valor(t, function (e) { return Math.max(0, e.act); });
        linea(t);
        pon(mundo, { transform: 'translate(' + (W * (alto || W < 1000 ? 0.42 : 0.5) - c * paso).toFixed(2) + ' 0)' });
        piezas.forEach(function (q) { pintaDisco(q, q.x, q.y + 6 * Math.sin(t * 1.1 + q.j), t); });
      };
    }

    /* ── un porcentaje: cien puntos y, encendidos, los que dice la cifra. Se llenan cuando la voz la dice ── */
    function porciento() {
      var q = piezas[0], N = parseFloat(String(q.p.t).replace(/\./g, '').replace(',', '.')), col = alto ? 10 : 20, fil = 100 / col;
      var x0 = alto ? 0 : W * 0.34, y0 = alto ? 210 : 0, paso = Math.min((W - x0) / col, (H - y0) / fil), dx = x0 + (W - x0 - paso * col) / 2, dy = y0 + (H - y0 - paso * fil) / 2;
      q.lab = rotulo(host, window.csRotulo(q.p.t).replace(/ /g, '&nbsp;'), alto ? W : W * 0.31, alto ? 200 : H, 210, 'c cifra ' + q.tn);
      var g = nodo(svg, 'g', { 'class': q.tn }), puntos = [];
      for (var i = 0; i < 100; i++) {
        var x = dx + paso * (i % col + 0.5), y = dy + paso * (Math.floor(i / col) + 0.5);
        nodo(g, 'circle', { cx: x, cy: y, r: paso * 0.34 }, 'fill:color-mix(in srgb, var(--cs-ink3) 30%, #121214)');
        puntos.push(nodo(g, 'circle', { cx: x, cy: y }, 'fill:var(--tn2)'));
      }
      pinta = function (t) {
        var desde = null; ev.forEach(function (s) { if (desde === null && s.on.length) desde = s.t; });
        var k = desde === null ? 0 : typeof d.entra === 'number' ? suave((t - desde) / 1.3) : 1;
        puntos.forEach(function (p, i) {
          var lleno = acota(N * k - i), ola = 0.03 * Math.sin(t * 2.2 - (i % col) * 0.5 - Math.floor(i / col) * 0.4);
          pon(p, { r: Math.max(0, paso * (0.36 + ola) * lleno) });
        });
        g.style.opacity = acota(entra(0, t));
        coloca(q.lab, alto ? W / 2 : W * 0.155, alto ? 100 : H / 2, 0.5, 0.5, mezcla(0.9, 1, dicho(0, t)), k > 0 ? 1 : 0);
      };
    }

    /* Aunque nadie nombre una pieza, el dibujo no se queda clavado: la cámara respira y acusa cada frase nueva. */
    function camara(base) {
      var mundo = [svg].concat([].slice.call(host.querySelectorAll('.esc-t'))), marcas = d.pasos_t || [];
      if (typeof d.entra !== 'number') return base;
      return function (t) {
        base(t);
        var golpe = 0;
        marcas.forEach(function (m) { if (t >= m) golpe = Math.max(golpe, Math.sin(Math.PI * acota((t - m) / 0.9))); });
        var s = 1 - 0.012 + 0.012 * Math.sin(t * 0.42) - 0.014 * golpe, x = 7 * Math.sin(t * 0.31), y = 4 * Math.sin(t * 0.53);
        mundo.forEach(function (e) {
          if (e === svg) { e.style.transformOrigin = '50% 50%'; e.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')'; return; }
          // El rótulo va con su dibujo: misma cámara, alrededor del centro de la escena.
          e.style.transform = 'translate(' + (W / 2 * (1 - s) + x).toFixed(2) + 'px,' + (H / 2 * (1 - s) + y).toFixed(2) + 'px) scale(' + s.toFixed(5) + ') ' + e.dataset.t;
        });
      };
    }

    var pt = d.patron;
    if (pt === 'ruta') { ruta(); return camara(pinta); }
    if (pt === 'porciento') { porciento(); return camara(pinta); }
    if (pt === 'emblema') { emblema(); return pinta; }
    if (pt === 'contraste') campos();
    else if (pt === 'cadena') { if (alto) filas(true); else camino(); }
    else if (pt === 'ciclo' && n > 2 && !alto) alrededor(true);
    else if (pt === 'radial' && n > 2 && !alto) alrededor(false);
    else if (pt === 'ciclo') filas(true);
    else if (pt === 'radial') filas(false);
    else if (pt === 'espectro' && !alto) espectro();
    else if (pt === 'matriz' && n === 4) cuadrantes();
    else if (alto && n > 4) filas(false);
    else burbujas(pt === 'ambitos' || pt === 'cifra');
    iguala();
    return camara(pinta);
  }

  window.Escena = { monta: monta, CAMBIO: CAMBIO };
})();
