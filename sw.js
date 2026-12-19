const CACHE_PREFIX =
  "yunus-" + self.registration.scope + "-";

const CACHE_NAME = CACHE_PREFIX + "v1";

const GAME_FILES = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg"
];

// Установка игры и сохранение файлов
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await cache.addAll(
        GAME_FILES.map(file =>
          new Request(file, { cache: "reload" })
        )
      );

      await self.skipWaiting();
    })()
  );
});

// Активация новой версии игры
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();

      await Promise.all(
        names
          .filter(name =>
            name.startsWith(CACHE_PREFIX) &&
            name !== CACHE_NAME
          )
          .map(name => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

// Запуск игры с интернетом и без него
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);

  if (url.origin !== scope.origin) return;
  if (!url.pathname.startsWith(scope.pathname)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const cached = await cache.match(request, {
        ignoreSearch: true
      });

      if (cached) return cached;

      // Открытие главной страницы игры
      if (request.mode === "navigate") {
        try {
          const response = await fetch(request);

          if (response.ok) {
            return response;
          }
        } catch (error) {
          const game = await cache.match("./index.html");

          if (game) return game;
        }
      }

      return fetch(request);
    })()
  );
});
