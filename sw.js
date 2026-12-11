const CACHE_NAME = "anxoni-v5-blue";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./about.html",
  "./portfolio.html",
  "./schedule.html",
  "./budget.html",
  "./salary.html",
  "./contact.html",
  "./css/style.css",
  "./css/budget.css",
  "./css/salary.css",
  "./js/storage.js",
  "./js/main.js",
  "./js/budget.js",
  "./js/salary.js",
  "./manifest.json",
  "./l.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(APP_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  if (
    event.request.method !== "GET" ||
    url.includes("firebaseio.com") ||
    url.includes("googleapis.com")
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const cloned = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

