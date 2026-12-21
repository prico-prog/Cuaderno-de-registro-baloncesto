// Guarda la app en el dispositivo para que abra sin conexión. Los datos los sincroniza Firebase.
const CACHE = 'cuaderno-v8';
const FILES = ['./', './index.html', './app.js', './data.js', './firebase.js', './firebase-config.js', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png', './img/logo.png', './img/icono-predeporte.jpg', './img/icono-baloncesto.jpg', './img/icono-futbol.jpg', './img/icono-voleibol.jpg', './img/fondo-predeporte.jpg', './img/fondo-baloncesto.jpg', './img/fondo-futbol.jpg', './img/fondo-voleibol.jpg', './img/icono-natacion.jpg', './img/fondo-natacion.jpg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Firebase va directo a la red
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
