// Guarda la página en el celular para que abra aunque no haya internet.
// Primero intenta traer la versión nueva; si no hay conexión, usa la guardada.
// La librería y los modelos de reconocimiento de cara se guardan la primera vez que se bajan.
const CACHE = 'checador-h3-v4';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const FACE = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/';
const FACE_FILES = ['dist/face-api.js', 'model/tiny_face_detector_model-weights_manifest.json', 'model/tiny_face_detector_model.bin',
  'model/face_landmark_68_tiny_model-weights_manifest.json', 'model/face_landmark_68_tiny_model.bin',
  'model/face_recognition_model-weights_manifest.json', 'model/face_recognition_model.bin'];
self.addEventListener('install', e => {
  // también baja de una vez la revisión de cara, para que funcione sin internet desde el primer día
  const caras = caches.open('checador-h3-caras').then(c => Promise.all(FACE_FILES.map(f => c.match(FACE + f).then(hit => hit || fetch(FACE + f, { mode: 'cors' }).then(r => { if (r.ok) return c.put(FACE + f, r); }))))).catch(() => {});
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => caras).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'checador-h3-caras').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.indexOf(FACE) === 0) {
    // estos archivos no cambian: se usan los guardados y solo se bajan si faltan
    e.respondWith(caches.open('checador-h3-caras').then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    // no-cache: siempre pregunta a GitHub si hay versión nueva, para que los cambios lleguen al momento
    fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined)).then(r => r || Response.error()))
  );
});
