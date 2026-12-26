// Fast first load: precache ONLY the app shell (~250KB). Photos/sprites
// are runtime-cached cache-first as they are actually seen, instead of
// downloading 60+ images during install and revalidating every image
// over the network on every visit (the old network-first-for-everything).
const C='aquarium-v51-hotel-realism-lagoon-balcony-sleep';
const SHELL=['./','index.html','css/style.css','js/data.js','js/realism-patch.js',
 'js/photo-icons.js','js/photo-world.js','js/main.js','manifest.webmanifest',
 'assets/icons/icon-192.png','assets/icons/icon-512.png','assets/icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();
 e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))
 .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==location.origin)return;
 const isAsset=/\/assets\//.test(url.pathname);
 const isCode=/\.(?:js|css|webmanifest)$/.test(url.pathname);
 if(isAsset){ // cache-first: photos/sprites never change within a version
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{
   if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})));
  return}
 if(isCode){ // network-first for code: Settings/UI fixes must not wait a visit
  e.respondWith(caches.open(C).then(cache=>fetch(e.request).then(r=>{
   if(r.ok)cache.put(e.request,r.clone());return r
  }).catch(()=>cache.match(e.request).then(hit=>hit||cache.match(e.request,{ignoreSearch:true})))));
  return}
 // page navigations / html: network-first, cache fallback offline
 e.respondWith(fetch(e.request).then(r=>{
  if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r
 }).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('index.html'))));
});
