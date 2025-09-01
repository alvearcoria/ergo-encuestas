
// Service Worker básico para la funcionalidad de PWA

self.addEventListener('install', (event) => {
  console.log('Service Worker: Instalado');
  // Opcional: precachear assets críticos aquí
  event.waitUntil(self.skipWaiting()); // Activa el nuevo SW inmediatamente
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activado');
  // Limpia cachés antiguas aquí si es necesario
  event.waitUntil(self.clients.claim()); // Toma el control de las páginas abiertas
});

self.addEventListener('fetch', (event) => {
  // Por ahora, solo usamos la estrategia de red primero.
  // Firestore maneja su propio cacheo offline.
  event.respondWith(fetch(event.request));
});
