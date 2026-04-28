/* ============================================================
 * MD Preview - Service Worker (PWA オフライン対応)
 * バージョン: V1.1
 * ============================================================ */

const CACHE_NAME = 'md-preview-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/style.css',
    '/script.js',
    '/manifest.json'
];

// インストール時にキャッシュを事前生成
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] キャッシュ生成中...');
                return cache.addAll(urlsToCache);
            })
            .then(() => {
                console.log('[SW] キャッシュ準備完了');
                return self.skipWaiting();
            })
    );
});

// アクティベート時に古いキャッシュを削除
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((name) => {
                    if (name !== CACHE_NAME) {
                        console.log('[SW] 古いキャッシュ削除:', name);
                        return caches.delete(name);
                    }
                })
            );
        }).then(() => {
            console.log('[SW] アクティベート完了');
            return self.clients.claim();
        })
    );
});

// ネットワークファースト戦略（オフライン時はキャッシュ）
self.addEventListener('fetch', (event) => {
    // ブラウザ拡張やデータURLはスキップ
    if (!event.request.url.startsWith(self.location.origin)) return;

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // 有効なレスポンスのみキャッシュ
                if (response && response.status === 200 && response.type === 'basic') {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return response;
            })
            .catch(() => {
                // オフライン時はキャッシュから返す
                return caches.match(event.request);
            })
    );
});