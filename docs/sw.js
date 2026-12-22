const CACHE='alfirus-iphone-3';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','index.html','app.js?v=11','atlas.css?v=11','atlas.js?v=11','style.css?v=9','study.js?v=11','catalog.js?v=9','adaptive.js?v=9','volume.js?v=11','series.json?v=11','dictation.js?v=10','reports.js?v=10','credits.html','cases.json','atlas.json?v=11','icon.png','manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||!(u.origin===location.origin||u.href.startsWith('https://raw.githubusercontent.com/aqswdezxaq-droid/radiology-daily-feed/main/mobile/')))return;
 e.respondWith((async()=>{
 const c=await caches.open(CACHE),saved=await c.match(e.request);
 if(saved&&(/\.(jpg|png|bin)$/.test(u.pathname)||/\/catalog\/[a-f0-9]{64}\.json$/.test(u.pathname)))return saved;
 try{const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone()).catch(()=>{});return r.ok?r:saved||r}
 catch{return saved||Response.error()}
 })())
});
