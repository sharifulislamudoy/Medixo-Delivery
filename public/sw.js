// Medixo Delivery service worker: lets phones install the app.
// It does not cache anything: orders and cash must always be live from the server.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {
  // no caching: the browser fetches from the network as usual
});
