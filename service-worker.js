// Nová verzia cache zabezpečí aktualizáciu aj pre nainštalovanú PWA.
const CACHE_NAME = 'moje-financie-v2';
const ASSETS = ['./','./index.html','./styles.css','./app.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  if(event.request.mode==='navigate'){
   try{const response=await fetch(event.request);if(response.ok)cache.put(event.request,response.clone());return response;}
   catch(e){return await cache.match(event.request)||await cache.match('./index.html')||Response.error();}
  }
  return await cache.match(event.request)||await fetch(event.request).then(response=>{if(response.ok)cache.put(event.request,response.clone());return response;});
 })());
});
