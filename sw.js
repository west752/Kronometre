const C='sure-v1',F=['./','index.html','style.css','script.js','manifest.json','icon-192.png','icon-512.png','o-latin.woff2','o-ext.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
