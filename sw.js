/* ═══════════════════════════════════════════
   SCS Service Worker — Push Notifications + Offline PWA Cache
═══════════════════════════════════════════ */

const SCS_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'%3E%3Crect width='192' height='192' rx='36' fill='%23080808'/%3E%3Ctext x='96' y='125' text-anchor='middle' font-family='Georgia,serif' font-size='90' font-weight='700' fill='%23c9a84c'%3E§%3C/text%3E%3C/svg%3E";
const CACHE_NAME = 'scs-cache-v184';
const urlsToCache = [
  '/Mf/',
  '/Mf/index.html',
  '/Mf/styles.css',
  '/Mf/escritorio.css',
  '/Mf/lib/filtros-biblio.js',
  '/Mf/lib/buscador.js',
  '/Mf/lib/pagina-leccion.js',
  '/Mf/app.js',
  '/Mf/lec-barra-ui.js',
  '/Mf/lib/respaldo.js',
  '/Mf/respaldo-ui.js',
  '/Mf/lib/srs-estad.js',
  '/Mf/srs-estad-ui.js',
  '/Mf/notifications.js',
  '/Mf/lib/corpus.js',
  '/Mf/lib/diagram.js',
  '/Mf/lib/didactica.js',
  '/Mf/lib/dia.js',
  '/Mf/lib/mapa.js',
  '/Mf/lib/visuales.js',
  '/Mf/lib/sesion.js',
  '/Mf/sesion-ui.js',
  '/Mf/lib/perfil.js',
  '/Mf/perfil-ui.js',
  '/Mf/lib/mazo.js',
  '/Mf/lib/terminar.js',
  '/Mf/lib/estanteria.js',
  '/Mf/lib/escucha.js',
  '/Mf/lib/temas.js',
  '/Mf/estanteria-ui.js',
  '/Mf/terminar-ui.js',
  '/Mf/escucha-ui.js',
  '/Mf/minuto-ui.js',
  '/Mf/temas-ui.js',
  '/Mf/lib/ambiente.js',
  '/Mf/mazo-ui.js',
  '/Mf/lib/semana.js',
  '/Mf/semana-ui.js',
  '/Mf/lib/hilo.js',
  '/Mf/hilo-ui.js',
  '/Mf/lib/duelo.js',
  '/Mf/duelo-ui.js',
  '/Mf/inicio-ui.js',
  '/Mf/lib/swipe.js',
  '/Mf/lib/audio.js',
  '/Mf/lib/video.js',
  '/Mf/lib/tarjeta.js',
  '/Mf/tarjeta-ui.js',
  '/Mf/lib/recomendar.js',
  '/Mf/swipe-ui.js',
  '/Mf/lib/reporte.js',
  '/Mf/lib/novedad.js',
  '/Mf/lib/invitado.js',
  '/Mf/lib/estado.js',
  '/Mf/lib/leida.js',
  '/Mf/lib/listas.js',
  '/Mf/listas-ui.js',
  '/Mf/lib/retos.js',
  '/Mf/lib/estudio.js',
  '/Mf/lib/tiempo.js',
  '/Mf/tiempo-ui.js',
  '/Mf/retos-ui.js',
  '/Mf/lib/cuenta.js',
  '/Mf/cuenta-ui.js',
  '/Mf/lib/consulta.js',
  '/Mf/reporte-ui.js',
  '/Mf/consulta-ui.js',
  '/Mf/admin.html',
  '/Mf/admin.css',
  '/Mf/admin.js',
  '/Mf/mapa.html',
  '/Mf/mapa.css',
  '/Mf/mapa.js',
  '/Mf/manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  // If it's an API request or external URL (supabase, fonts), skip cache
  if (e.request.url.includes('supabase.co') || e.request.url.includes('google') || e.request.url.includes('gstatic') || e.request.url.includes('openlibrary')) {
    return;
  }
  // Archivos propios: caché primero y actualización detrás (stale-while-revalidate). La app abre al
  // instante aunque la red vaya lenta; los cambios publicados se ven en la siguiente apertura.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  // Los audios de las lecciones pesan: no entran en esta caché (la app guarda aparte los que se han escuchado).
  if (/\/audio\/[^/]+\.mp3$/.test(new URL(e.request.url).pathname)) return;
  // Índices de datos (audios, vídeos, diagramas…): red primero y la copia solo sin conexión. Si no, tras publicar
  // un índice nuevo la app seguiría con el anterior (p. ej. lecciones sonando con la voz antigua).
  if (/\/datos\/[^/]+\.json$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(fetch(e.request).then((response) => {
      if (response && response.ok) { const clone = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone)); }
      return response;
    }).catch(() => caches.match(e.request).then((r) => r || new Response('Offline', { status: 503, statusText: 'Service Unavailable' }))));
    return;
  }
  const red = fetch(e.request).then((response) => {
    if (response && response.ok) {
      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
    }
    return response;
  });
  e.respondWith(
    caches.match(e.request).then((enCache) => {
      if (enCache) { e.waitUntil(red.catch(() => {})); return enCache; }
      return red.catch(() => new Response('Offline', { status: 503, statusText: 'Service Unavailable' }));
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, body, tag } = event.data;
    self.registration.showNotification(title, {
      body: body,
      icon: SCS_ICON,
      badge: SCS_ICON,
      tag: tag || 'scs-' + Date.now(),
      vibrate: [100, 50, 100],
      requireInteraction: false,
      actions: [{ action: 'open', title: 'Abrir SCS' }, { action: 'dismiss', title: 'Cerrar' }]
    });
  }
});

// Web Push real (lo envía supabase/functions/enviar-recordatorios): título = idea del día, cuerpo = lección que toca.
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  event.waitUntil(self.registration.showNotification(d.title || 'Mente fría', {
    body: d.body || '',
    icon: SCS_ICON,
    badge: SCS_ICON,
    tag: d.tag || 'scs-diario',
    data: { url: d.url || '/Mf/' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;
  const url = (event.notification.data && event.notification.data.url) || '/Mf/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes('/Mf/') && 'focus' in client) {
          if ('navigate' in client && url.includes('aviso=')) return client.navigate(url).then(c => c && c.focus());
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
