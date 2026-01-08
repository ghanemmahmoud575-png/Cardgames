const CACHE_NAME = 'codenames-v2';
const OFFLINE_URL = 'offline.html';

// الملفات التي سيتم تخزينها للتشغيل أوفلاين
const urlsToCache = [
  '/',
  '/index.html',
  '/lobby.html',
  '/game.html',
  '/offline.html',
  '/style.css',
  '/app.js',
  '/socket.js',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// تثبيت Service Worker
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

// تفعيل Service Worker
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// إدارة الطلبات
self.addEventListener('fetch', event => {
  // تجاهل طلبات POST وغير GET
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // إذا وجد الملف في الكاش
        if (response) {
          return response;
        }
        
        // إذا لم يوجد، نحمله من الشبكة
        return fetch(event.request)
          .then(response => {
            // إذا فشل التحميل (أوفلاين)
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // تخزين الملف الجديد في الكاش
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            
            return response;
          })
          .catch(() => {
            // إذا كنا أوفلاين ونحاول تحميل صفحة، نعرض offline.html
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match(OFFLINE_URL);
            }
          });
      })
  );
});

// الرسائل من الصفحة الرئيسية
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});