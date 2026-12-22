const V="osteo-v193";
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(["./","index.html","shim.js","sync.js","cp.js","communes.js","config.js","manifest.webmanifest","icon-192.png","icon-512.png"]).catch(()=>{})))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const OK=u=>{const h=new URL(u).hostname;return h===location.hostname||h==="cdnjs.cloudflare.com"||h==="fonts.googleapis.com"||h==="fonts.gstatic.com"};
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||!OK(e.request.url))return;e.respondWith(fetch(e.request).then(r=>{if(r&&(r.ok||r.type==="opaque")){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match("index.html"))))});
