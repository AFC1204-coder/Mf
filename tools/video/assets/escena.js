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
    do { p.style.fontSize = px + 'px'; px -= 2; } while (px >= MIN / (+host.dataset.zoom || 1) && (p.offsetHeight > alto || p.scrollWidth > ancho));
    p.dataset.w = p.offsetWidth; p.dataset.h = p.offsetHeight;
    return p;
  }
  /* Coloca un rótulo por su ancla (ax, ay en 0..1 de su caja). */
  function coloca(p, x, y, ax, ay, escala, op) {
    var w = +p.dataset.w, h = +p.dataset.h;
    p.dataset.t = 'translate(' + (x - ax * w * escala).toFixed(2) + 'px,' + (y - ay * h * escala).toFixed(2) + 'px) scale(' + escala.toFixed(4) + ')';
    p.style.transform = p.dataset.t;  // con el origen arriba a la izquierda (CSS)
    p.style.opacity = op.toFixed(3);
    p.style.visibility = op < 0.004 ? 'hidden' : '';  // lo que no se ve tampoco pisa a nadie
  }

  function monta(host, d) {
    var W = host.clientWidth, H = host.clientHeight, n = d.pieces.length, alto = H > W * 0.62;
    host.innerHTML = '';
    // Los dibujos están pensados para un escenario de esta altura; en uno mayor crecen enteros, letra incluida.
    var E = d.patron === 'emblema' || d.patron === 'ruta' ? 1 : Math.max(1, alto ? Math.min(1.15, H / 690) : H / (W < 1100 ? 430 : 480));
    if (E > 1) {
      var dentroDe = document.createElement('div');
      W = Math.floor(W / E); H = Math.floor(H / E);
      dentroDe.setAttribute('style', 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;transform:scale(' + E.toFixed(4) + ')');
      dentroDe.dataset.zoom = E.toFixed(4);  // quien mida la letra ha de contarlo
      host.appendChild(dentroDe); host = dentroDe;
    }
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
          var a = (n === 4 ? -135 : n === 3 ? 180 : -90 - 180 / n) + 360 / n * j, rad = a * Math.PI / 180;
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

    /* ══ Otras formas de lo mismo: cada esquema puede dibujarse de varias maneras, sin cambiar lo que dice. La elige
       `compartir.variar_formas` (d.forma), que las va turnando para que un vídeo no repita siempre el mismo dibujo. ══ */

    /* ── balanza (un contraste de dos): baja el platillo del que se habla ── */
    function balanza() {
      var cx = W / 2, y0 = 46, L = W * (alto ? 0.25 : 0.27), r = Math.min(74, H * 0.13), cuerda = Math.min(120, H * 0.2);
      nodo(svg, 'path', { d: 'M' + cx + ' ' + y0 + ' V' + (H - 14) + ' M' + (cx - 90) + ' ' + (H - 14) + ' H' + (cx + 90) }, 'fill:none;stroke:var(--cs-ink3);stroke-width:8;stroke-linecap:round');
      var viga = nodo(svg, 'path', {}, 'fill:none;stroke:var(--accent);stroke-width:10;stroke-linecap:round');
      nodo(svg, 'circle', { cx: cx, cy: y0, r: 17 }, 'fill:#121214;stroke:var(--accent);stroke-width:8');
      piezas.forEach(function (q) { q.hilo = nodo(svg, 'path', { 'class': q.tn }, 'fill:none;stroke:var(--tn2);stroke-width:5;stroke-linecap:round'); disco(q, r); q.lab = rotulo(host, rot(q), W * (alto ? 0.44 : 0.36), H - y0 - cuerda - 2 * r - 110, 62, 'c ' + q.tn); });
      pinta = function (t) {
        var giro = valor(t, function (e) { return e.act === 0 ? -1 : e.act === 1 ? 1 : 0; }), g = (8 * giro + 1.1 * Math.sin(t * 1.3)) * Math.PI / 180, dx = L * Math.cos(g), dy = L * Math.sin(g);
        pon(viga, { d: 'M' + (cx - dx) + ' ' + (y0 - dy) + ' L' + (cx + dx) + ' ' + (y0 + dy) });
        piezas.forEach(function (q, j) {
          var s = j ? 1 : -1, x = cx + s * dx, y = y0 + s * dy + 62, py = y + cuerda, bal = 5 * Math.sin(t * 1.1 + j);
          pon(q.hilo, { d: 'M' + x + ' ' + (y - 62) + ' L' + (x + bal - r) + ' ' + py + ' M' + x + ' ' + (y - 62) + ' L' + (x + bal + r) + ' ' + py, opacity: acota(entra(j, t)) * mezcla(0.45, 1, dicho(j, t)) });
          pintaDisco(q, x + bal, py, t);
          coloca(q.lab, x + bal, py + r * 1.2 + 16, 0.5, 0, mezcla(1, 1.08, activo(j, t)), opaco(j, t));
        });
      };
    }

    /* ── bifurcación (un contraste): un camino que se abre, y la luz va por el que se nombra ── */
    function bifurcacion() {
      var r = Math.min(74, H / n * 0.3), x0 = 24, y0 = H / 2, xf = W * 0.16, xn = W * (alto ? 0.36 : 0.38);
      piezas.forEach(function (q, j) {
        q.x = xn; q.y = H * (j + 0.5) / n;
        var m = (xf + xn) / 2;
        q.via = nodo(svg, 'path', { d: 'M' + x0 + ' ' + y0 + ' H' + xf + ' C' + m + ' ' + y0 + ' ' + m + ' ' + q.y + ' ' + xn + ' ' + q.y, 'class': q.tn }, 'fill:none;stroke:var(--tn2);stroke-linecap:round');
        q.largo = q.via.getTotalLength();
        q.luces = [0, 1, 2, 3].map(function () { return nodo(svg, 'circle', { r: 9 }, 'fill:#fff6df'); });
      });
      var origen = nodo(svg, 'circle', { cx: x0, cy: y0, r: 17 }, 'fill:#121214;stroke:var(--accent);stroke-width:8');
      piezas.forEach(function (q) { disco(q, r); q.lab = rotulo(host, rot(q), (W - xn - r * 1.3 - 30) / 1.1, H / n * 0.86, 76, q.tn); });
      pinta = function (t) {
        pon(origen, { r: 17 + 2 * Math.sin(t * 2) });
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t);
          q.via.style.strokeWidth = mezcla(6, 13, a); q.via.style.opacity = 0.22 + 0.33 * o + 0.45 * a;
          q.via.style.strokeDasharray = (q.largo * frena(entra(j, t))).toFixed(1) + ' ' + (q.largo + 20);
          q.luces.forEach(function (c, i) { var f = (t * 0.45 + i / 4) % 1, p = q.via.getPointAtLength(f * q.largo); pon(c, { cx: p.x, cy: p.y, opacity: a * Math.sin(Math.PI * f) }); });
          pintaDisco(q, q.x, q.y, t);
          coloca(q.lab, q.x + r * 1.3 + 16, q.y, 0, 0.5, mezcla(1, 1.1, a), opaco(j, t));
        });
      };
    }

    /* ── escalera (una cadena): cada paso sube un peldaño ── */
    function escalera() {
      var paso = W / n, r = Math.min(58, paso * 0.2), h0 = H * 0.36, h1 = H - r * 2.5 - 10;
      piezas.forEach(function (q, j) {
        q.h = mezcla(h0, h1, n > 1 ? j / (n - 1) : 1); q.x = paso * j;
        q.g0 = nodo(svg, 'g', { 'class': q.tn });
        q.caja = nodo(q.g0, 'rect', { x: q.x + 5, width: paso - 10, rx: 20 }, 'fill:var(--tn2);stroke:var(--tn2);stroke-width:5');
      });
      piezas.forEach(function (q) { disco(q, r); q.lab = rotulo(host, rot(q), (paso - 44) / 1.06, (h0 - 34) / 1.06, 54, 'c ' + q.tn); });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t), h = Math.max(1, q.h * frena(entra(j, t)));
          pon(q.caja, { y: H - h + 3, height: Math.max(1, h - 6), 'fill-opacity': 0.05 + 0.07 * o + 0.2 * a, 'stroke-opacity': 0.3 + 0.25 * o + 0.45 * a });
          q.caja.style.strokeDasharray = o > 0.5 ? 'none' : '14 12';
          pintaDisco(q, q.x + paso / 2, H - h - r * 1.22 - 7 * a * Math.abs(Math.sin(t * 2.4)), t);
          coloca(q.lab, q.x + paso / 2, H - h + 20, 0.5, 0, mezcla(1, 1.06, a), opaco(j, t));
        });
      };
    }

    /* ── engranajes (una cadena): cada pieza mueve a la siguiente ── */
    function engranajes() {
      var paso = W / n, r = Math.min(paso * 0.36, H * 0.25), y = r * 1.22 + 8, dientes = 12;
      function rueda(R) {
        var dd = '';
        for (var i = 0; i < dientes; i++) [[0, 1], [0.22, 1], [0.3, 1.17], [0.62, 1.17], [0.7, 1]].forEach(function (p, k) {
          var g = (i + p[0]) / dientes * 2 * Math.PI; dd += (i || k ? 'L' : 'M') + (R * p[1] * Math.cos(g)).toFixed(1) + ' ' + (R * p[1] * Math.sin(g)).toFixed(1);
        });
        return dd + 'Z';
      }
      var correa = nodo(svg, 'path', { d: 'M' + paso / 2 + ' ' + (y - r * 0.5) + ' H' + (W - paso / 2) + ' M' + paso / 2 + ' ' + (y + r * 0.5) + ' H' + (W - paso / 2) }, 'fill:none;stroke:var(--cs-ink3);stroke-width:7;stroke-dasharray:20 14;stroke-linecap:round');
      piezas.forEach(function (q) {
        q.gr = nodo(svg, 'g', { 'class': q.tn });
        q.eng = nodo(q.gr, 'path', { d: rueda(r) }, 'fill:#141416;stroke:var(--tn2);stroke-width:5;stroke-linejoin:round');
        disco(q, r * 0.62);
        q.lab = rotulo(host, rot(q), (paso - 34) / 1.1, (H - y - r * 1.2 - 24) / 1.1, 56, 'c ' + q.tn);
      });
      pinta = function (t) {
        correa.style.strokeDashoffset = (-t * 46).toFixed(1); correa.style.opacity = acota(entra(0, t)) * 0.8;
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t), x = paso * (j + 0.5), e = Math.max(0.001, rebota(entra(j, t)));
          pon(q.eng, { transform: 'translate(' + x + ' ' + y + ') rotate(' + (t * 20).toFixed(2) + ') scale(' + (e * mezcla(0.94, 1.04, a)).toFixed(4) + ')', opacity: mezcla(0.4, 1, o) });
          pintaDisco(q, x, y, t);
          coloca(q.lab, x, y + r * 1.2 + 24, 0.5, 0, mezcla(1, 1.1, a), opaco(j, t));
        });
      };
    }

    /* ── secuencia: una cosa cada vez, en primer plano; al nombrar la siguiente, la fila avanza ── */
    function secuencia(unida) {
      var r = Math.min(alto ? 150 : 170, H * 0.27), sep = alto ? W * 0.56 : W * 0.33, cx = W / 2, cy = r * 1.2 + 6;
      if (unida) var via = nodo(svg, 'path', {}, 'fill:none;stroke:var(--accent);stroke-width:7;stroke-dasharray:4 18;stroke-linecap:round');
      piezas.forEach(function (q) { disco(q, r); q.lab = rotulo(host, rot(q), sep * 0.98, H - cy - r * 1.2 - 20, 76, 'c ' + q.tn); });
      pinta = function (t) {
        var c = valor(t, function (e) { return Math.max(0, e.act >= 0 ? e.act : Math.max.apply(null, e.on.concat([0]))); });
        if (unida) { pon(via, { d: 'M' + (cx - c * sep) + ' ' + cy + ' H' + (cx + (n - 1 - c) * sep) }); via.style.opacity = acota(entra(0, t)) * 0.7; via.style.strokeDashoffset = (-t * 40).toFixed(1); }
        piezas.forEach(function (q, j) {
          var off = j - c, lejos = Math.min(1, Math.abs(off)), s = mezcla(1, 0.6, lejos), x = cx + off * sep, v = acota(1.75 - Math.abs(off));
          pintaDisco(q, x, cy, t);
          q.g.setAttribute('transform', q.g.getAttribute('transform').replace(/scale\(([^)]+)\)/, function (_, k) { return 'scale(' + (k * s).toFixed(4) + ')'; }));
          q.g.style.opacity = v;
          var sl = mezcla(1, 0.62, lejos), medio = +q.lab.dataset.w * sl / 2;  // un rótulo nunca se sale: en vertical, solo el de la que está en medio
          coloca(q.lab, Math.max(medio, Math.min(W - medio, x)), cy + r * 1.2 * mezcla(1, 0.7, lejos) + 18, 0.5, 0, sl, opaco(j, t) * (alto ? acota(1 - 2 * lejos) : acota((1.35 - Math.abs(off)) / 0.35)));
        });
      };
    }

    /* ── cartas: boca abajo hasta que la voz las nombra ── */
    function cartas() {
      var fil = alto && n > 2 ? 2 : 1, col = Math.ceil(n / fil), px = W / col, py = H / fil, w = Math.min(px - 34, 400), h = Math.min(py - 26, w * 1.25);
      piezas.forEach(function (q, j) {
        var f = Math.floor(j / col), enFila = f === fil - 1 ? n - f * col : col;
        q.x = W / 2 + (j - f * col - (enFila - 1) / 2) * Math.min(px, w + 60); q.y = py * (f + 0.5); q.inclina = (j % 2 ? 1 : -1) * 2.2;
        q.g0 = nodo(svg, 'g', { 'class': q.tn });
        q.caja = nodo(q.g0, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 30 }, 'stroke:var(--tn2);stroke-width:5');
        q.dorso = nodo(q.g0, 'g', {}, 'fill:none;stroke:var(--tn2);stroke-width:3');
        for (var k = 1; k < 5; k++) nodo(q.dorso, 'rect', { x: -w / 2 + 20 * k, y: -h / 2 + 20 * k, width: Math.max(1, w - 40 * k), height: Math.max(1, h - 40 * k), rx: Math.max(4, 30 - 5 * k), opacity: 0.5 - 0.08 * k });
        disco(q, Math.min(w * 0.27, h * 0.27));
        q.lab = rotulo(host, rot(q), w - 36, h * 0.27, 58, 'c ' + q.tn);
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t), e = frena(entra(j, t)), ancho = Math.max(0.02, Math.abs(1 - 2 * o)), cara = o > 0.5, s = mezcla(0.95, 1.03, a);
          var x = q.x + (1 - e) * W * 0.4, y = q.y + 5 * Math.sin(t * 1.1 + j * 1.6);
          pon(q.g0, { transform: 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + (q.inclina * (1 - o)).toFixed(2) + ') scale(' + (ancho * s).toFixed(4) + ' ' + s + ')', opacity: acota(e * 1.5) });
          q.caja.style.fill = cara ? 'color-mix(in srgb, var(--tn2) ' + Math.round(10 + 14 * a) + '%, #121214)' : '#151517';
          q.dorso.style.opacity = cara ? 0 : 0.75;
          pintaDisco(q, x, y - h * 0.13, t);
          q.g.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + (y - h * 0.13 * s).toFixed(2) + ') scale(' + (cara ? ancho * mezcla(0.95, 1.08, a) : 0.001).toFixed(4) + ' ' + (cara ? mezcla(0.95, 1.08, a) : 0.001).toFixed(4) + ')');
          coloca(q.lab, x, y + h * 0.33 * s, 0.5, 0.5, s, cara ? acota(o * 3 - 2) : 0);
        });
      };
    }

    /* ── a trazo: el dibujo solo, grande y sin disco, que se traza cuando se nombra ── */
    function trazo() {
      var fil = alto && n > 2 ? 2 : 1, col = Math.ceil(n / fil), px = W / col, py = H / fil, lado = Math.min(px * 0.62, py * 0.62, 330);
      piezas.forEach(function (q, j) {
        var f = Math.floor(j / col), enFila = f === fil - 1 ? n - f * col : col;
        q.x = W / 2 + (j - f * col - (enFila - 1) / 2) * px; q.y = py * f + lado / 2 + 14;
        q.mancha = nodo(svg, 'circle', { 'class': q.tn, r: lado * 0.56 }, 'fill:var(--tn2)');
        q.capas = [0, 1].map(function (k) {
          var g = nodo(svg, 'g', { 'class': q.tn }, 'fill:none;stroke-linecap:round;stroke-linejoin:round;stroke:' + (k ? 'var(--tn2)' : 'var(--cs-ink3)') + ';stroke-width:' + (k ? 1.7 : 1.1));
          g.innerHTML = window.csIcono(q.p.icon); return g;
        });
        q.trazos = [].map.call(q.capas[1].querySelectorAll('path,circle,line,polyline,polygon,rect,ellipse'), function (e) { return { e: e, l: e.getTotalLength ? e.getTotalLength() : 60 }; });
        q.lab = rotulo(host, rot(q), (px - 30) / 1.1, py - lado - 34, 62, 'c ' + q.tn);
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t), e = Math.max(0.001, rebota(entra(j, t))), s = lado / 24 * e * mezcla(0.9, 1.06, a), y = q.y + 6 * Math.sin(t * 1.1 + j * 1.8);
          q.capas.forEach(function (g, k) { pon(g, { transform: 'translate(' + q.x + ' ' + y.toFixed(2) + ') rotate(' + ((j % 2 ? 4 : -4) + 2 * Math.sin(t * 0.8 + j)).toFixed(2) + ') scale(' + s.toFixed(4) + ') translate(-12 -12)', opacity: k ? 1 : 0.6 * (1 - o) }); });
          q.trazos.forEach(function (z) { z.e.style.strokeDasharray = o > 0.995 ? 'none' : (z.l * o).toFixed(2) + ' ' + (z.l + 1); z.e.style.opacity = o < 0.01 ? 0 : 1; });
          pon(q.mancha, { cx: q.x, cy: y, r: lado * 0.56 * mezcla(0.6, 1 + 0.03 * Math.sin(t * 2), a), opacity: 0.03 + 0.13 * a });
          coloca(q.lab, q.x, q.y + lado / 2 + 16, 0.5, 0, mezcla(1, 1.08, a), opaco(j, t));
        });
      };
    }

    /* ── panal: las piezas alrededor de su tema, en celdas que se encienden ── */
    function panal() {
      var celdas = (d.centro ? [null] : []).concat(piezas), N = celdas.length, col = alto ? 2 : Math.ceil(N / 2), fil = Math.ceil(N / col);
      var h = Math.min(H / (fil * 0.75 + 0.25), 330), w = Math.min(W / (col + (fil > 1 ? 0.5 : 0)), 520), x0 = (W - w * (col + (fil > 1 ? 0.5 : 0))) / 2, y0 = (H - h * (fil * 0.75 + 0.25)) / 2;
      var k = 0.16, dd = 'M' + [[-0.5 + k, -0.5], [0.5 - k, -0.5], [0.5, 0], [0.5 - k, 0.5], [-0.5 + k, 0.5], [-0.5, 0]].map(function (p) { return (p[0] * (w - 16)).toFixed(1) + ' ' + (p[1] * h * 0.72).toFixed(1); }).join('L') + 'Z';
      var hub = null;
      celdas.forEach(function (q, i) {
        var f = Math.floor(i / col), x = x0 + w * (i % col + 0.5 + (f % 2 ? 0.5 : 0)), y = y0 + h * (0.5 + 0.75 * f);
        if (!q) {
          hub = { x: x, y: y, g: nodo(svg, 'path', { d: dd }, 'fill:color-mix(in srgb, var(--accent) 20%, #101012);stroke:var(--accent);stroke-width:7;stroke-linejoin:round') };
          hub.lab = rotulo(host, htmlCentro, w * 0.72, h * 0.6, 48, 'c hub');
          return;
        }
        q.x = x; q.y = y;
        q.celda = nodo(svg, 'path', { d: dd, 'class': q.tn }, 'fill:var(--tn2);stroke:var(--tn2);stroke-width:5;stroke-linejoin:round');
        var ic = q.p.icon ? window.csIcono(q.p.icon) : '';
        q.ic = nodo(svg, 'g', { 'class': q.tn }, 'fill:none;stroke:var(--tn2);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round'); q.ic.innerHTML = ic;
        q.baja = ic ? h * 0.13 : 0;
        q.lab = rotulo(host, rot(q), w * 0.76, h * (ic ? 0.34 : 0.56), 50, 'c ' + q.tn);
      });
      pinta = function (t) {
        if (hub) { var e0 = typeof d.entra === 'number' ? acota((t - d.entra) * 3) : 1; pon(hub.g, { transform: 'translate(' + hub.x + ' ' + hub.y + ') scale(' + Math.max(0.001, rebota(e0) * (1 + 0.012 * Math.sin(t * 1.7))) + ')' }); coloca(hub.lab, hub.x, hub.y, 0.5, 0.5, 1, e0); }
        piezas.forEach(function (q, j) {
          var a = activo(j, t), o = dicho(j, t), s = Math.max(0.001, rebota(entra(j, t)) * mezcla(0.96, 1.05, a)), y = q.y + 3 * Math.sin(t * 1.2 + j * 1.5);
          pon(q.celda, { transform: 'translate(' + q.x + ' ' + y.toFixed(2) + ') scale(' + s.toFixed(4) + ')', 'fill-opacity': 0.05 + 0.08 * o + (0.2 + 0.05 * Math.sin(t * 2.2)) * a, 'stroke-opacity': 0.32 + 0.25 * o + 0.43 * a });
          q.celda.style.strokeDasharray = o > 0.5 ? 'none' : '14 12';
          pon(q.ic, { transform: 'translate(' + q.x + ' ' + (y - h * 0.17 * s).toFixed(2) + ') scale(' + (h * 0.2 / 24 * s).toFixed(4) + ') translate(-12 -12)', opacity: opaco(j, t) });
          coloca(q.lab, q.x, y + q.baja * s, 0.5, 0.5, s, opaco(j, t));
        });
      };
    }

    /* ── giro («no es esto, sino esto»): lo primero se tacha cuando la voz dice «sino» y entra lo segundo ── */
    function giro() {
      var A = piezas[0], B = piezas[1], w = alto ? W - 30 : W * 0.43, h = alto ? H * 0.41 : H * 0.8, r = Math.min(46, h * 0.16);
      var pa = alto ? { x: W / 2, y: h / 2 + 6 } : { x: w / 2 + 10, y: H / 2 }, pb = alto ? { x: W / 2, y: H - h / 2 - 6 } : { x: W - w / 2 - 10, y: H / 2 };
      [[A, pa, 'M-9 -9 L9 9 M9 -9 L-9 9'], [B, pb, B.p.tone === 'mal' ? 'M0 -11 V3 M0 11 V11.1' : 'M-10 0 L-3 8 L11 -9']].forEach(function (c) {
        var q = c[0]; q.x = c[1].x; q.y = c[1].y;
        q.g0 = nodo(svg, 'g', { 'class': q.tn });
        nodo(q.g0, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 36 }, 'fill:color-mix(in srgb, var(--tn2) 13%, #111113);stroke:var(--tn2);stroke-width:5');
        q.marca = nodo(q.g0, 'g', { transform: 'translate(0 ' + (-h / 2 + r + 26) + ')' });
        nodo(q.marca, 'circle', { r: r }, 'fill:var(--tn2)');
        nodo(q.marca, 'path', { d: c[2], transform: 'scale(' + r / 20 + ')' }, 'fill:none;stroke:#0a0a0b;stroke-width:4;stroke-linecap:round;stroke-linejoin:round');
        q.lab = rotulo(host, rot(q), w - 70, h - 2 * r - 66, 64, 'c ' + q.tn);
      });
      var raya = nodo(svg, 'path', { d: 'M' + (pa.x - w * 0.42) + ' ' + (pa.y + h * 0.3) + ' L' + (pa.x + w * 0.42) + ' ' + (pa.y - h * 0.12), 'class': A.tn }, 'fill:none;stroke:var(--tn2);stroke-width:9;stroke-linecap:round');
      var flecha = nodo(svg, 'path', { d: alto ? 'M' + W / 2 + ' ' + (h + 12) + ' V' + (H - h - 18) : 'M' + (w + 26) + ' ' + H / 2 + ' H' + (W - w - 34), 'class': B.tn }, 'fill:none;stroke:var(--tn2);stroke-width:10;stroke-linecap:round');
      var LR = raya.getTotalLength(), LF = Math.max(1, flecha.getTotalLength());
      pinta = function (t) {
        var ea = rebota(entra(0, t)), b = dicho(1, t), a = dicho(0, t), bb = Math.max(0.001, b * mezcla(0.8, 1, rebota(b)));
        pon(A.g0, { transform: 'translate(' + pa.x + ' ' + pa.y + ') rotate(' + (-2.5 * b).toFixed(2) + ') scale(' + Math.max(0.001, ea * mezcla(1, 0.93, b)).toFixed(4) + ')', opacity: mezcla(mezcla(0.6, 1, a), 0.5, b) });
        coloca(A.lab, pa.x, pa.y + r + 14, 0.5, 0.5, mezcla(1, 0.94, b), acota(entra(0, t) * 1.6) * mezcla(mezcla(0.6, 1, a), 0.62, b));
        raya.style.strokeDasharray = (LR * b).toFixed(1) + ' ' + (LR + 20); raya.style.opacity = b > 0.01 ? 0.85 : 0;
        flecha.style.strokeDasharray = (LF * b).toFixed(1) + ' ' + (LF + 20); flecha.style.opacity = b > 0.01 ? 1 : 0;
        pon(B.g0, { transform: 'translate(' + pb.x + ' ' + (pb.y + 5 * b * Math.sin(t * 1.3)).toFixed(2) + ') scale(' + bb.toFixed(4) + ')', opacity: b });
        pon(B.marca, { opacity: b });
        coloca(B.lab, pb.x, pb.y + r + 14 + 5 * b * Math.sin(t * 1.3), 0.5, 0.5, mezcla(0.9, 1, b), acota(2 * b - 1));
      };
    }

    /* Todos los rótulos de las piezas, con la misma letra: la del que menos sitio tiene. Si no, el tamaño diría que uno importa más. */
    function iguala() {
      var px = Math.min.apply(null, piezas.map(function (q) { return parseFloat(q.lab.style.fontSize); }));
      piezas.forEach(function (q) { q.lab.style.fontSize = px + 'px'; q.lab.dataset.w = q.lab.offsetWidth; q.lab.dataset.h = q.lab.offsetHeight; });
    }

    /* ── emblema: qué tipo de momento es (la respuesta, el matiz, qué probar…), con un anillo que se completa frase a frase ── */
    function emblema() {
      var conNombre = !!(d.iconos || []).length, R = Math.min(W * 0.31, H * (conNombre ? 0.265 : 0.31)), cx = W / 2, cy = conNombre ? R * 1.42 + 14 : H / 2, vuelta = 2 * Math.PI * R * 1.3;
      var ondas = [0, 1, 2].map(function () { return nodo(svg, 'circle', { cx: cx, cy: cy }, 'fill:none;stroke:var(--tone);stroke-width:3'); });
      nodo(svg, 'circle', { cx: cx, cy: cy, r: R }, 'fill:color-mix(in srgb, var(--tone) 15%, #101012)');
      var carril = nodo(svg, 'circle', { cx: cx, cy: cy, r: R * 1.3 }, 'fill:none;stroke:color-mix(in srgb, var(--tone) 26%, transparent);stroke-width:6;stroke-dasharray:3 15;stroke-linecap:round');
      var arco = nodo(svg, 'circle', { cx: cx, cy: cy, r: R * 1.3, transform: 'rotate(-90 ' + cx + ' ' + cy + ')' }, 'fill:none;stroke:var(--tone);stroke-width:9;stroke-linecap:round');
      // El marco del emblema: anillo, hexágono que se va cerrando, o rayos que se van encendiendo.
      var marco = d.forma || 'anillo', LADOS = 6, lados = nodo(svg, 'g', {}, 'fill:none;stroke:var(--tone);stroke-linecap:round;stroke-linejoin:round'), trozos = [];
      if (marco === 'poligono') {
        var v = []; for (var i = 0; i < LADOS; i++) { var g = -Math.PI / 2 + i * 2 * Math.PI / LADOS; v.push([R * 1.42 * Math.cos(g), R * 1.42 * Math.sin(g)]); }
        nodo(lados, 'path', { d: 'M' + v.join('L') + 'Z', 'stroke-width': 4, opacity: 0.3 });
        v.forEach(function (p, i) { var q = v[(i + 1) % LADOS]; trozos.push(nodo(lados, 'path', { d: 'M' + p + 'L' + q, 'stroke-width': 10 })); nodo(lados, 'circle', { cx: p[0], cy: p[1], r: 9, 'stroke-width': 0 }, 'fill:var(--tone)'); });
      } else if (marco === 'rayos') {
        for (var k = 0; k < 40; k++) { var z = -Math.PI / 2 + k * Math.PI / 20, f = k % 2 ? 1.34 : 1.42; trozos.push(nodo(lados, 'path', { d: 'M' + R * 1.17 * Math.cos(z) + ' ' + R * 1.17 * Math.sin(z) + 'L' + R * f * Math.cos(z) + ' ' + R * f * Math.sin(z), 'stroke-width': 8 })); }
      }
      if (marco !== 'anillo') carril.style.display = arco.style.display = 'none';
      var sat = [0, 1].map(function (i) { return nodo(svg, 'circle', { r: i ? 7 : 11 }, 'fill:var(--tone)'); });
      // El icono del momento y los de lo que la voz nombra en él: uno se encoge y el siguiente se dibuja en su sitio.
      var icos = [d.icono].concat(d.iconos || []).map(function (nombre, k) {
        var g = nodo(svg, 'g', {}, 'fill:none;stroke:var(--tone);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round');
        g.innerHTML = window.csIcono(nombre);
        var nombre_ = k && (d.nombres || {})[nombre] ? rotulo(host, window.csRotulo(d.nombres[nombre]), W * 0.8, H - 2 * R * 1.42 - 34, 84, 'c') : null;
        return { g: g, lab: nombre_, es: function (s) { return (k ? s.ico === nombre : !s.ico) ? 1 : 0; }, trazos: [].map.call(g.querySelectorAll('path,circle,line,polyline,polygon,rect,ellipse'), function (e) { return { e: e, l: e.getTotalLength ? e.getTotalLength() : 60 }; }) };
      });
      pinta = function (t) {
        var e = typeof d.entra === 'number' ? (t - d.entra) / 0.9 : 1, golpe = 0;
        ev.forEach(function (s) { if (s.t > 0 && t >= s.t) golpe = Math.max(golpe, 1 - (t - s.t) / 0.7); });
        golpe = Math.max(0, golpe);
        var s = R * 1.15 / 24 * (1 + 0.1 * golpe * golpe + 0.015 * Math.sin(t * 1.6));
        icos.forEach(function (i) {
          var w = i.es(ev[0]) && ev.length < 2 ? 1 : valor(t, i.es), k = acota(2 * w - 1);  // nunca dos a la vez
          pon(i.g, { transform: 'translate(' + cx + ' ' + (cy + 4 * Math.sin(t * 1.2)).toFixed(2) + ') rotate(' + (3 * Math.sin(t * 0.8) - 40 * (1 - k)).toFixed(2) + ') scale(' + (s * mezcla(0.55, 1, k)).toFixed(4) + ') translate(-12 -12)', opacity: k });
          if (i.lab) coloca(i.lab, cx, cy + R * 1.42 + 18, 0.5, 0, 1, k);
          var h = Math.min(e, k);
          i.trazos.forEach(function (q) { q.e.style.strokeDasharray = h >= 1 ? 'none' : (q.l * suave(h)).toFixed(2) + ' ' + (q.l + 1); q.e.style.opacity = h <= 0 ? 0 : 1; });
        });
        ondas.forEach(function (o, i) { var f = (t * 0.22 + i / 3) % 1; pon(o, { r: R * (1 + 0.6 * f), opacity: acota(e) * (1 - f) * (0.3 + 0.5 * golpe) }); });
        pon(carril, { transform: 'rotate(' + (t * 7 % 360).toFixed(2) + ' ' + cx + ' ' + cy + ')', opacity: acota(e) });
        var parte = valor(t, function (x) { return x.on.length / Math.max(1, d.pasos); });
        arco.style.strokeDasharray = (vuelta * parte).toFixed(1) + ' ' + (vuelta + 20); arco.style.opacity = parte > 0.005 ? 1 : 0;
        if (trozos.length) {
          pon(lados, { transform: 'translate(' + cx + ' ' + cy + ') rotate(' + (marco === 'rayos' ? 0 : 3 * Math.sin(t * 0.5)).toFixed(2) + ') scale(' + Math.max(0.001, frena(e) * (1 + 0.04 * golpe)).toFixed(4) + ')' });
          trozos.forEach(function (p, i) { p.style.opacity = mezcla(0.18, 1, acota(parte * trozos.length - i + (marco === 'rayos' ? 0.25 * Math.sin(t * 3 - i * 0.6) * (parte * trozos.length > i ? 1 : 0) : 0))).toFixed(3); });
        }
        if (marco !== 'anillo') sat.forEach(function (c) { c.style.display = 'none'; });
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

    /* ── una cifra: en grande, con un cerco de marcas que salta cuando la voz la dice ── */
    function dato() {
      var q = piezas[0], cx = W / 2, cy = H / 2;
      q.lab = rotulo(host, window.csRotulo(q.p.t).replace(/ /g, '&nbsp;'), W * 0.86, H * 0.6, alto ? 230 : 250, 'c cifra ' + q.tn);
      var g = nodo(svg, 'g', { 'class': q.tn }, 'stroke:var(--tn2);stroke-width:7;stroke-linecap:round'), marcas = [];
      for (var i = 0; i < 48; i++) marcas.push(nodo(g, 'path'));
      var rx = Math.min(W * 0.47, +q.lab.dataset.w * 0.5 + 60), ry = H * 0.4, caja = q.lab.querySelector('b') || q.lab;
      var rango = document.createRange(); rango.selectNodeContents(caja); rx = Math.min(W * 0.45, rango.getBoundingClientRect().width / E / 2 + 90);
      pinta = function (t) {
        var o = dicho(0, t), e = acota(entra(0, t));
        marcas.forEach(function (m, i) {
          var a = i * Math.PI / 24 + t * 0.06, l = 1 + (0.05 + 0.05 * Math.sin(t * 2.6 + i * 0.9)) * o + 0.03;
          pon(m, { d: 'M' + (cx + rx * Math.cos(a)).toFixed(1) + ' ' + (cy + ry * Math.sin(a)).toFixed(1) + 'L' + (cx + rx * l * Math.cos(a)).toFixed(1) + ' ' + (cy + ry * l * Math.sin(a)).toFixed(1), opacity: e * mezcla(0.22, 0.85, o) });
        });
        coloca(q.lab, cx, cy, 0.5, 0.5, mezcla(0.6, 1, rebota(o)), acota(o * 1.5));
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

    /* ══ Dibujos de una relación: lo que se ve es lo que la frase sostiene, no un objeto que nombra (ver `guion_visual.py`) ══ */

    /* Cuánto se ha desplegado la pieza j desde que la voz la dijo: de 0 a 1 en `dura` segundos. En una imagen quieta, entera. */
    function despliega(j, t, dura) {
      var desde = null;
      ev.forEach(function (s) { if (desde === null && (s.on.indexOf(j) >= 0 || s.act === j)) desde = s.t; });
      return desde === null ? 0 : typeof d.entra === 'number' ? suave((t - Math.max(desde, d.entra)) / dura) : 1;
    }
    function tarjeta(q, w, h) {
      q.g0 = nodo(svg, 'g', { 'class': q.tn });
      q.caja = nodo(q.g0, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 32 }, 'fill:color-mix(in srgb, var(--tn2) 12%, #111113);stroke:var(--tn2);stroke-width:5');
    }
    function punta(g) { return nodo(g, 'path', { d: 'M-22 -17 L0 0 L-22 17' }, 'fill:none;stroke:var(--tn2);stroke-width:9;stroke-linecap:round;stroke-linejoin:round'); }

    /* ── causa: una cosa lleva a la siguiente. La flecha sale cuando la voz dice la consecuencia ── */
    function causa() {
      var hueco = alto ? 84 : 104, w = alto ? W - 20 : (W - hueco * (n - 1)) / n, h = alto ? Math.min(230, (H - hueco * (n - 1)) / n) : Math.min(H * 0.74, 340);
      var y0 = alto ? (H - h * n - hueco * (n - 1)) / 2 : 0;
      piezas.forEach(function (q, j) {
        q.x = alto ? W / 2 : w / 2 + j * (w + hueco); q.y = alto ? y0 + h / 2 + j * (h + hueco) : H / 2;
        tarjeta(q, w - 6, h - 6);
        q.lab = rotulo(host, rot(q), w - 56, h - 44, 68, 'c ' + q.tn);
        if (j) { q.fl = nodo(svg, 'g', { 'class': q.tn }); q.palo = nodo(q.fl, 'path', {}, 'fill:none;stroke:var(--tn2);stroke-width:9;stroke-linecap:round'); q.pta = punta(q.fl); }
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var k = despliega(j, t, 0.9), v = j ? acota(k * 2 - 0.8) : k, kf = j ? Math.min(k, despliega(j - 1, t, 0.9)) : 0, a = activo(j, t), s = mezcla(0.9, 1, rebota(v)) * mezcla(0.98, 1.02, a);
          pon(q.g0, { transform: 'translate(' + q.x + ' ' + q.y + ') scale(' + s.toFixed(4) + ')', opacity: mezcla(0.5 * acota(entra(j, t)), 1, v) });
          q.caja.style.strokeDasharray = v > 0.1 ? 'none' : '12 14';
          coloca(q.lab, q.x, q.y, 0.5, 0.5, s, acota(v * 1.4));
          if (!j) return;
          var l = (hueco - 26) * acota(kf * 1.8), ini = alto ? q.y - h / 2 - hueco + 12 : q.x - w / 2 - hueco + 12;
          pon(q.palo, { d: alto ? 'M' + W / 2 + ' ' + ini + ' v' + l.toFixed(1) : 'M' + ini + ' ' + H / 2 + ' h' + l.toFixed(1) });
          pon(q.pta, { transform: alto ? 'translate(' + W / 2 + ' ' + (ini + l) + ') rotate(90)' : 'translate(' + (ini + l) + ' ' + H / 2 + ')' });
          q.fl.style.opacity = kf < 0.004 ? 0 : acota(kf * 4) * (q.p.duda ? 0.6 + 0.3 * Math.sin(t * 2.6) : 1);
          if (q.p.duda) q.palo.style.strokeDasharray = '2 19';
        });
      };
    }

    /* ── medida: cantidades comparables, una fila por cada una: tantas bolas llenas de un total que la voz ha dicho ── */
    function medida() {
      var fila = H / n, lw = alto ? W : W * 0.36, x0 = alto ? 0 : lw + 40, total = d.pieces[0].de, paso = Math.min((W - x0) / total, alto ? fila * 0.34 : fila * 0.6), r = paso * 0.38;
      piezas.forEach(function (q, j) {
        q.lab = rotulo(host, rot(q), lw - 10, alto ? fila * 0.42 : fila * 0.8, 62, q.tn);
        q.y = alto ? fila * j + fila * 0.72 : fila * (j + 0.5);
        var g = nodo(svg, 'g', { 'class': q.tn }); q.bolas = []; q.vacias = [];
        if (total > 24) {  // un tanto por ciento: no se cuentan bolas, se llena una barra
          r = Math.min(46, fila * 0.16); q.y += alto ? r : 0;
          nodo(g, 'rect', { x: x0, y: q.y - r, width: W - x0 - 4, height: 2 * r, rx: r }, 'fill:#141416;stroke:var(--cs-ink3);stroke-width:3');
          q.barra = nodo(g, 'rect', { x: x0, y: q.y - r, width: 0, height: 2 * r, rx: r }, 'fill:var(--tn2)');
          q.cifra = nodo(g, 'text', { x: x0 + 20 + (W - x0 - 4) * q.p.n / total, y: q.y + r * 0.42 }, 'fill:var(--tn2);font:800 ' + Math.round(r * 1.15) + 'px "VF Outfit", sans-serif');
          q.cifra.textContent = q.p.n + ' %';
          return;
        }
        for (var k = 0; k < total; k++) {
          q.vacias.push(nodo(g, 'circle', { cx: x0 + paso * (k + 0.5), cy: q.y, r: r }, 'fill:#141416;stroke:var(--cs-ink3);stroke-width:3'));
          if (k < q.p.n) q.bolas.push(nodo(g, 'circle', { cx: x0 + paso * (k + 0.5), cy: q.y }, 'fill:var(--tn2)'));
        }
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var k = despliega(j, t, 1.2), a = activo(j, t);
          if (q.cifra) q.cifra.style.opacity = acota(k * 2 - 1);
          if (q.barra) pon(q.barra, { width: (W - x0 - 4) * q.p.n / total * suave(acota(k)) });
          q.vacias.forEach(function (c, i) { c.style.opacity = (mezcla(0.7, 0.9, k) * acota(entra(0, t) * 2 - i / total)).toFixed(3); });
          q.bolas.forEach(function (c, i) { pon(c, { r: r * Math.max(0, rebota(k * (q.p.n + 1) - i) * (1 + 0.06 * a * Math.sin(t * 3 - i * 0.7))) }); });
          coloca(q.lab, 0, alto ? q.y - (q.barra ? r : paso * 0.5) - 12 : q.y, 0, alto ? 1 : 0.5, 1, acota(k * 3));
        });
      };
    }

    /* ── deriva: los mismos tiros, hacia dónde se van. «reparte»: a los dos lados del centro; «lado»: todos al mismo ── */
    function deriva() {
      var pw = alto ? W : (W - 50) / n, ph = alto ? (H - 30 * (n - 1)) / n : H, zona = ph * 0.6;
      piezas.forEach(function (q, j) {
        q.x = alto ? W / 2 : pw / 2 + j * (pw + 50); q.y = alto ? j * (ph + 30) : 0;
        var g = nodo(svg, 'g', { 'class': q.tn, transform: 'translate(' + q.x + ' ' + q.y + ')' }); q.g0 = g;
        nodo(g, 'path', { d: 'M0 8 V' + zona }, 'fill:none;stroke:var(--cs-ink2);stroke-width:4;stroke-dasharray:3 13;stroke-linecap:round');
        q.ptos = [];
        for (var k = 0; k < 14; k++) {
          var lejos = 0.14 + 0.8 * ((k * 0.618 + (k % 3) * 0.11) % 1), signo = q.p.va === 'lado' ? 1 : k % 2 ? 1 : -1;
          q.ptos.push({ e: nodo(g, 'circle', { r: 13 }, 'fill:var(--tn2)'), x: signo * lejos * pw * 0.44, y: 30 + (zona - 50) * (k + 0.5) / 14, r: k });
        }
        if (q.p.va === 'lado') { q.fl = nodo(g, 'g'); q.palo = nodo(q.fl, 'path', {}, 'fill:none;stroke:var(--tn2);stroke-width:8;stroke-linecap:round'); q.pta = punta(q.fl); }
        q.lab = rotulo(host, rot(q), pw - 20, ph - zona - 40, 56, 'c ' + q.tn);
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var k = despliega(j, t, 1.5);
          q.g0.style.opacity = mezcla(0.5 * acota(entra(j, t)), 1, acota(k * 3)).toFixed(3);
          q.ptos.forEach(function (p) {
            var s = frena(k * 1.9 - p.r * 0.06);
            pon(p.e, { cx: p.x * s + 4 * Math.sin(t * 1.4 + p.r), cy: p.y, opacity: mezcla(0.5, 0.95, s) });
          });
          if (q.fl) { var l = pw * 0.4 * acota(k * 2 - 0.9); pon(q.palo, { d: 'M10 ' + (zona + 12) + ' h' + l.toFixed(1) }); pon(q.pta, { transform: 'translate(' + (10 + l).toFixed(1) + ' ' + (zona + 12) + ')' }); q.fl.style.opacity = l > 4 ? 1 : 0; }
          coloca(q.lab, q.x, q.y + zona + 36, 0.5, 0, 1, acota(k * 2));
        });
      };
    }

    /* ── curvas: cómo va cada cosa con el tiempo. «pico»: sube y se apaga; «constante»: se mantiene; «rompe»: aguanta y
       cae de golpe; «sube»: crece a pasos cortos; «cortes»: vuelve a empezar de cero una y otra vez ── */
    function curvas() {
      var hueco = 34, fila = (H - hueco * (n - 1)) / n, lw = alto ? W : W * 0.34, cx = alto ? 10 : lw + 50, cw = W - cx - 30, lh = alto ? fila * 0.34 : 0;
      var F = {
        pico: function (x) { return 0.92 * Math.exp(-Math.pow((x - 0.16) / 0.11, 2)) + 0.04; },
        constante: function (x) { return 0.62 + 0.03 * Math.sin(x * 19); },
        rompe: function (x) { return x < 0.56 ? 0.72 + 0.025 * Math.sin(x * 21) : Math.max(0.04, 0.72 - 9 * (x - 0.56)); },
        sube: function (x) { return 0.06 + 0.86 * (Math.floor(x * 9) + Math.pow(acota((x * 9 % 1) * 2.2), 2)) / 9.99; },
        apaga: function (x) { return 0.05 + 0.82 * Math.exp(-4.2 * x); },
        dobla: function (x) { return 0.32 + 0.56 * x; },
        mitad: function (x) { return 0.86 - 0.46 * x; },
        meseta: function (x) { return 0.05 + 0.72 * (1 - Math.exp(-5.5 * x)); },
        dispara: function (x) { return 0.05 + 0.88 * Math.pow(x, 4.2); },
        poco: function (x) { return 0.05 + 0.3 * (1 - Math.exp(-4 * x)); },
        campana: function (x) { return 0.05 + 0.85 * Math.exp(-Math.pow((x - 0.5) / 0.2, 2)); },
        recupera: function (x) { var m = x * 3 % 1; return 0.06 + 0.78 * (m < 0.88 ? 1 - m / 0.88 : (m - 0.88) / 0.12); },
        cortes: function (x) { var m = x * 4 % 1; return 0.06 + 0.5 * (m < 0.86 ? m : (1 - m) * 6); }
      };
      piezas.forEach(function (q, j) {
        q.y = j * (fila + hueco); var g = nodo(svg, 'g', { 'class': q.tn }), base = q.y + fila - 14, h = fila - lh - 30, M = 120; q.g0 = g;
        nodo(g, 'path', { d: 'M' + cx + ' ' + base + ' H' + (cx + cw) }, 'fill:none;stroke:var(--cs-ink3);stroke-width:5;stroke-dasharray:3 14;stroke-linecap:round');
        q.en = function (x) { return [cx + cw * x, base - h * Math.min(1, F[q.p.curva](Math.min(x, 0.9999)))]; };
        q.M = M; q.area = nodo(g, 'path', {}, 'fill:var(--tn2);opacity:.1'); q.linea = nodo(g, 'path', {}, 'fill:none;stroke:var(--tn2);stroke-width:10;stroke-linecap:round;stroke-linejoin:round');
        q.bola = nodo(g, 'circle', { r: 17 }, 'fill:var(--tn2)'); q.base = base;
        q.lab = rotulo(host, rot(q), lw - 10, alto ? lh - 6 : fila - 20, 60, q.tn);
      });
      pinta = function (t) {
        piezas.forEach(function (q, j) {
          var k = despliega(j, t, 2.4), p = [], N = Math.max(1, Math.round(q.M * k));
          for (var i = 0; i <= N; i++) { var c = q.en(k * i / N); p.push(c[0].toFixed(1) + ' ' + c[1].toFixed(1)); }
          var fin = q.en(k);
          pon(q.linea, { d: 'M' + p.join(' L') }); pon(q.area, { d: 'M' + cx + ' ' + q.base + ' L' + p.join(' L') + ' L' + fin[0].toFixed(1) + ' ' + q.base + ' Z' });
          pon(q.bola, { cx: fin[0], cy: fin[1], r: 15 + 4 * Math.sin(t * 3) * activo(j, t) });
          q.linea.style.opacity = q.bola.style.opacity = k > 0.002 ? 1 : 0; q.g0.style.opacity = mezcla(0.8, 1, acota(k * 4)) * acota(entra(j, t) * 1.5);
          coloca(q.lab, 0, alto ? q.y + lh / 2 : q.y + fila / 2, 0, 0.5, 1, acota(k * 5));
        });
      };
    }

    /* ── cola: la mayoría se queda en nada [0] y unos pocos se lo llevan casi todo [1] ── */
    function cola() {
      var A = piezas[0], B = piezas[1], N = alto ? 15 : 26, P = alto ? 2 : 3, paso = W / N, an = paso * 0.62, techo = alto ? H * 0.62 : H - 20, base = H - 8;
      nodo(svg, 'path', { d: 'M0 ' + base + ' H' + W }, 'fill:none;stroke:var(--cs-ink3);stroke-width:5;stroke-dasharray:3 14;stroke-linecap:round');
      var ga = nodo(svg, 'g', { 'class': A.tn }), gb = nodo(svg, 'g', { 'class': B.tn }), b = [];
      for (var i = 0; i < N; i++) {
        var rara = i >= N - P, h = rara ? techo * [1, 0.66, 0.42][N - 1 - i] : techo * (0.05 + 0.08 * Math.abs(Math.sin(i * 2.3 + 1)));
        b.push({ r: nodo(rara ? gb : ga, 'rect', { x: i * paso + (paso - an) / 2, width: an, rx: Math.min(10, an / 3) }, 'fill:var(--tn2)'), h: h, j: rara ? 1 : 0, o: rara ? (i - N + P) / P : i / (N - P) });
      }
      A.lab = rotulo(host, rot(A), alto ? W * 0.72 : W * 0.36, H * (alto ? 0.2 : 0.5), 60, A.tn);
      B.lab = rotulo(host, rot(B), alto ? W * 0.72 : W * 0.4, H * (alto ? 0.2 : 0.56), 60, B.tn);
      pinta = function (t) {
        b.forEach(function (c, i) {
          var k = suave(acota(despliega(c.j, t, 1.3) * 1.7 - c.o * 0.7)), al = Math.max(7, c.h * k + (c.j ? 5 * Math.sin(t * 1.9 + i) * k : 2 * Math.sin(t * 2.3 + i * 1.7) * k));
          pon(c.r, { y: base - al, height: al }); c.r.style.opacity = mezcla(0.35, 1, k) * acota(entra(0, t) * 1.5);
        });
        var ka = despliega(0, t, 0.8), kb = despliega(1, t, 0.8);
        if (alto) { coloca(B.lab, 0, H * 0.02, 0, 0, 1, kb); coloca(A.lab, 0, H * 0.5, 0, 0, 1, ka); }
        else { coloca(A.lab, 0, H * 0.8, 0, 1, 1, ka); coloca(B.lab, (N - P) * paso - 36, 6, 1, 0, 1, kb); }
      };
    }

    /* ── desvío: el camino recto se corta [0], se toma otro [1] y se llega al mismo sitio [2] ── */
    function desvio() {
      var A = piezas[0], B = piezas[1], C = piezas[2], P = alto
        ? { a: [W * 0.3, H - 30], x: [W * 0.3, H * 0.56], m: [W * 0.3, 90], curva: 'M' + W * 0.3 + ' ' + H * 0.72 + ' C' + W * 0.72 + ' ' + H * 0.7 + ' ' + W * 0.72 + ' ' + H * 0.3 + ' ' + (W * 0.3 + 84) + ' 96' }
        : { a: [30, H * 0.56], x: [W * 0.4, H * 0.56], m: [W - 190, H * 0.56], curva: 'M' + W * 0.25 + ' ' + H * 0.56 + ' C' + W * 0.34 + ' ' + H * 0.1 + ' ' + W * 0.6 + ' ' + H * 0.1 + ' ' + (W - 190 - 70) + ' ' + (H * 0.56 - 44) };
      var resto = nodo(svg, 'path', { d: 'M' + P.x.join(' ') + ' L' + P.m.join(' ') }, 'fill:none;stroke:var(--cs-ink3);stroke-width:6;stroke-dasharray:4 20;stroke-linecap:round');
      var recto = nodo(nodo(svg, 'g', { 'class': A.tn }), 'path', { d: 'M' + P.a.join(' ') + ' L' + P.x.join(' ') }, 'fill:none;stroke:var(--tn2);stroke-width:10;stroke-linecap:round');
      var otro = nodo(nodo(svg, 'g', { 'class': B.tn }), 'path', { d: P.curva }, 'fill:none;stroke:var(--tn2);stroke-width:11;stroke-linecap:round');
      var bola = nodo(nodo(svg, 'g', { 'class': B.tn }), 'circle', { r: 17 }, 'fill:var(--tn2)');
      var corte = nodo(svg, 'g', { 'class': A.tn }); nodo(corte, 'circle', { r: 42 }, 'fill:#121214;stroke:var(--tn2);stroke-width:6'); nodo(corte, 'path', { d: 'M-15 -15 L15 15 M15 -15 L-15 15' }, 'stroke:var(--tn2);stroke-width:9;stroke-linecap:round');
      var meta = nodo(svg, 'g', { 'class': C.tn }), aros = [66, 42, 17].map(function (r, i) { return nodo(meta, 'circle', { r: r }, i < 2 ? 'fill:#121214;stroke:var(--tn2);stroke-width:7' : 'fill:var(--tn2)'); });
      var LR = recto.getTotalLength(), LO = otro.getTotalLength();
      A.lab = rotulo(host, rot(A), alto ? W * 0.44 : W * 0.34, alto ? H * 0.2 : H * 0.3, 52, (alto ? '' : 'c ') + A.tn);
      B.lab = rotulo(host, rot(B), alto ? W * 0.34 : W * 0.4, alto ? H * 0.25 : H * 0.17, 52, (alto ? '' : 'c ') + B.tn);
      C.lab = rotulo(host, rot(C), alto ? W * 0.5 : 370, alto ? 150 : H * 0.28, 52, (alto ? '' : 'c ') + C.tn);
      pinta = function (t) {
        var a = despliega(0, t, 0.9), b = despliega(1, t, 1.8), c = despliega(2, t, 0.8), e = acota(entra(0, t));
        recto.style.strokeDasharray = (LR * a).toFixed(1) + ' ' + (LR + 40); recto.style.opacity = a > 0.01 ? mezcla(1, 0.5, b) : 0; resto.style.opacity = 0.55 * e;
        pon(corte, { transform: 'translate(' + P.x.join(' ') + ') scale(' + Math.max(0.001, rebota(acota(a * 2 - 1))).toFixed(4) + ')' });
        var largo = LO * b, p = otro.getPointAtLength(largo);
        otro.style.strokeDasharray = largo.toFixed(1) + ' ' + (LO + 40); otro.style.opacity = b > 0.01 ? 1 : 0; pon(bola, { cx: p.x, cy: p.y }); bola.style.opacity = b > 0.01 ? 1 : 0;
        pon(meta, { transform: 'translate(' + P.m.join(' ') + ') scale(' + (mezcla(0.85, 1, c) * (1 + 0.03 * c * Math.sin(t * 2.4))).toFixed(4) + ')', opacity: mezcla(0.35, 1, c) * e });
        if (alto) { coloca(A.lab, P.x[0] - 66, P.x[1], 1, 0.5, Math.min(1, (P.x[0] - 76) / +A.lab.dataset.w), acota(a * 2 - 1)); coloca(B.lab, W * 0.66, H * 0.5, 0, 0.5, 1, acota(b * 2)); coloca(C.lab, P.m[0] + 90, P.m[1] - 20, 0, 0.5, 1, c); }
        else { coloca(A.lab, P.x[0], P.x[1] + 60, 0.5, 0, 1, acota(a * 2 - 1)); coloca(B.lab, W * 0.46, H * 0.19 - 14, 0.5, 1, 1, acota(b * 2)); coloca(C.lab, P.m[0], P.m[1] + 84, 0.5, 0, 1, c); }
      };
    }

    /* ── junta: dos cosas que hacen falta a la vez [0] y [1] para una tercera [2] ── */
    function junta() {
      var w = alto ? W * 0.47 : W * 0.36, h = alto ? H * 0.3 : H * 0.42, C = alto ? [[w / 2, h / 2], [W - w / 2, h / 2], [W / 2, H - h / 2 - 10]] : [[w / 2, h / 2], [w / 2, H - h / 2], [W - w / 2 - 6, H / 2]];
      piezas.forEach(function (q, j) {
        q.x = C[j][0]; q.y = C[j][1];
        if (j < 2) { q.via = nodo(nodo(svg, 'g', { 'class': q.tn }), 'path', { d: alto ? 'M' + q.x + ' ' + h + ' C' + q.x + ' ' + H * 0.5 + ' ' + W / 2 + ' ' + H * 0.42 + ' ' + W / 2 + ' ' + (H - h - 24) : 'M' + w + ' ' + q.y + ' C' + W * 0.52 + ' ' + q.y + ' ' + W * 0.46 + ' ' + H / 2 + ' ' + (W - w - 24) + ' ' + H / 2 }, 'fill:none;stroke:var(--tn2);stroke-width:9;stroke-linecap:round'); q.L = q.via.getTotalLength(); q.bola = nodo(q.via.parentNode, 'circle', { r: 11 }, 'fill:var(--tn2)'); }
      });
      piezas.forEach(function (q) { tarjeta(q, w - 8, h - 8); q.lab = rotulo(host, rot(q), w - 50, h - 40, 64, 'c ' + q.tn); });
      pinta = function (t) {
        var c = despliega(2, t, 1.1);
        piezas.forEach(function (q, j) {
          var k = despliega(j, t, 0.8), v = j < 2 ? k : acota(c * 2 - 1), s = mezcla(0.92, 1, rebota(v));
          pon(q.g0, { transform: 'translate(' + q.x + ' ' + q.y + ') scale(' + s.toFixed(4) + ')', opacity: mezcla(0.5 * acota(entra(j, t)), 1, v) });
          q.caja.style.strokeDasharray = v > 0.1 ? 'none' : '12 14';
          coloca(q.lab, q.x, q.y, 0.5, 0.5, s, acota(v * 1.4));
          if (j > 1) return;
          var l = Math.min(c * 1.6, 1) * q.L * (k > 0.5 ? 1 : 0), p = q.via.getPointAtLength(q.L * ((t * 0.35 + j * 0.5) % 1));
          q.via.style.strokeDasharray = l.toFixed(1) + ' ' + (q.L + 30); q.via.style.opacity = l > 1 ? 0.85 : 0;
          pon(q.bola, { cx: p.x, cy: p.y }); q.bola.style.opacity = c > 0.98 && k > 0.98 ? 0.95 : 0;
        });
      };
    }

    /* ── extremos: dos lados malos [0] y [1]; lo que se busca [2], si se dice, queda en medio ── */
    function extremos() {
      var largo = alto ? H : W, tr = alto ? W : H, barra = alto ? W * 0.16 : H * 0.34, gr = alto ? 74 : 84, zona = largo * 0.33;
      function cx(u) { return alto ? [barra, u * largo] : [u * largo, barra]; }
      function caja(u0, u1) { return alto ? { x: barra - gr / 2, y: u0 * largo, width: gr, height: (u1 - u0) * largo, rx: gr / 2 } : { x: u0 * largo, y: barra - gr / 2, width: (u1 - u0) * largo, height: gr, rx: gr / 2 }; }
      nodo(svg, 'rect', caja(0, 1), 'fill:#151517;stroke:var(--cs-ink3);stroke-width:3');
      piezas.forEach(function (q, j) {
        q.u = [0.165, 0.835, 0.5][j];
        q.z = nodo(nodo(svg, 'g', { 'class': q.tn }), 'rect', j < 2 ? caja(j ? 0.67 : 0, j ? 1 : 0.33) : caja(0.4, 0.6), 'fill:var(--tn2)');
        q.lab = rotulo(host, rot(q), alto ? W - barra - gr : (n > 2 ? zona - 30 : largo * 0.42), alto ? zona - 30 : H - barra - gr - 20, 58, (alto ? '' : 'c ') + q.tn);
      });
      var bola = nodo(svg, 'circle', { r: gr * 0.34 }, 'fill:#f3f1ec;stroke:#0a0a0b;stroke-width:6');
      pinta = function (t) {
        var u = 0.5 + 0.335 * valor(t, function (e) { return e.act === 0 ? -1 : e.act === 1 ? 1 : 0; }) + 0.012 * Math.sin(t * 1.7), p = cx(u);
        pon(bola, { cx: p[0], cy: p[1] }); bola.style.opacity = acota(entra(0, t));
        piezas.forEach(function (q, j) {
          var k = despliega(j, t, 0.8), c = cx(j < 2 && n < 3 && !alto ? (j ? 0.78 : 0.22) : q.u);
          q.z.style.opacity = mezcla(0.2, 0.55, k) + 0.3 * activo(j, t);
          if (alto) coloca(q.lab, barra + gr * 0.85, c[1], 0, 0.5, 1, k); else coloca(q.lab, c[0], barra + gr * 0.8, 0.5, 0, 1, k);
        });
      };
    }
    var RELACIONES = { causa: causa, medida: medida, deriva: deriva, curvas: curvas, desvio: desvio, cola: cola, extremos: extremos, junta: junta };

    var pt = d.patron;
    if (pt === 'ruta') { ruta(); return camara(pinta); }
    if (pt === 'porciento') { porciento(); return camara(pinta); }
    if (pt === 'dato') { dato(); return camara(pinta); }
    if (pt === 'emblema') { emblema(); return pinta; }
    var FORMAS = { balanza: balanza, bifurcacion: bifurcacion, escalera: escalera, engranajes: engranajes, cartas: cartas, trazo: trazo, panal: panal, secuencia: function () { secuencia(pt === 'cadena'); }, giro: giro };
    if (pt === 'giro') { giro(); return camara(pinta); }
    if (RELACIONES[pt]) { RELACIONES[pt](); if (pt !== 'desvio') iguala(); pinta(typeof d.entra === 'number' ? 1e4 : 0); return camara(pinta); }
    if (alto && (d.forma === 'escalera' || d.forma === 'engranajes')) secuencia(true);  // en fila no caben sus rótulos
    else if (d.forma && FORMAS[d.forma]) FORMAS[d.forma]();
    else if (pt === 'contraste') campos();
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
