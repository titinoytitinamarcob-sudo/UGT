importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

// Control de navegación de la PWA: mantiene la respuesta en red y permite
// que Chrome detecte un controlador fetch sin alterar las notificaciones.
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request));
  }
});
