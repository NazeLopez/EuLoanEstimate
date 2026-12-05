
const CACHE_NAME = "euloan-estimate-v2";

const APP_FILES = [
    "/",
    "/manifest.webmanifest",
    "/eu-logo.png"
];

// Install Service Worker
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            await cache.addAll(APP_FILES);

            // Cache all production CSS and JavaScript files
            const response = await fetch("/");
            const html = await response.text();

            const assetFiles = [
                ...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)
            ].map((match) => match[1]);

            await cache.addAll(assetFiles);
        })
    );

    self.skipWaiting();
});

// Activate Service Worker
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        })
    );

    self.clients.claim();
});

// Handle requests
self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;

    const requestURL = new URL(event.request.url);

    if (requestURL.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) return cachedResponse;

            return fetch(event.request).then((networkResponse) => {
                if (networkResponse.ok) {
                    const responseCopy = networkResponse.clone();

                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseCopy);
                    });
                }

                return networkResponse;
            }).catch(() => {
                if (event.request.mode === "navigate") {
                    return caches.match("/");
                }

                return Response.error();
            });
        })
    );
});
