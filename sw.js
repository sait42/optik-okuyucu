// Çevrimdışı çalışma: kendi dosyalar önce ağdan, olmazsa önbellekten; dış kütüphaneler önbellekten
const V='optik-v1',ON=['./','index.html','style.css','omr.js','template.js','app.js','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ON)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const koy=(r,res)=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const own=new URL(r.url).origin===location.origin;
 e.respondWith(own?fetch(r).then(res=>koy(r,res)).catch(()=>caches.match(r).then(h=>h||caches.match('index.html')))
  :caches.match(r).then(h=>h||fetch(r).then(res=>koy(r,res))))});
