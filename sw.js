// Kendi dosyalar her zaman ağdan taze alınır (önbelleği atlar); internet yoksa önbellekten açılır. Dış kütüphaneler önbellekten.
const V='derstakip-20261219-1519',ON=['./','index.html','omr.js','template.js','formlar.js','firebase-config.js','app.js','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(ON.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const koy=(r,res)=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const own=new URL(r.url).origin===location.origin;
 e.respondWith(own?fetch(r,{cache:'no-store'}).then(res=>koy(r,res)).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html')))
  :caches.match(r).then(h=>h||fetch(r).then(res=>koy(r,res))))});
