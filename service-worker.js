// Moje financie 4 — nová verzia + online-first kód (vrátane konfiguračného súboru).
const CACHE_NAME = 'moje-financie-v4-recurring-auto';
const ASSETS = ['./','./index.html','./styles.css','./app.js','./sync.js','./firebase-config.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const url = new URL(event.request.url);
  const codeFile = /\/(?:index\.html|app\.js|sync\.js|firebase-config\.js|styles\.css|service-worker\.js)$/.test(url.pathname);
  if(event.request.mode==='navigate'||codeFile){
   try{const response=await fetch(event.request);if(response.ok)cache.put(event.request,response.clone());return response;}
   catch(e){return await cache.match(event.request)|| (event.request.mode==='navigate'?await cache.match('./index.html'):null)||Response.error();}
  }
  return await cache.match(event.request)||await fetch(event.request).then(response=>{if(response.ok)cache.put(event.request,response.clone());return response;});
 })());
});
