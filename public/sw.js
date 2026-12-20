/* Only an explicit public offline page and brand assets may enter CacheStorage.
   Never cache HTML application routes, API responses, documents or user data. */
const CACHE = 'academy-public-v3-1';
const PUBLIC = ['/offline.html','/favicon.svg','/icons/academy-192.png','/icons/academy-512.png','/icons/apple-touch-icon.png'];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PUBLIC)));
});
self.addEventListener('activate', event => {
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('academy-public-')&&k!==CACHE).map(k=>caches.delete(k)))));
});
// The waiting worker is activated only after the user explicitly chooses Reload.
self.addEventListener('message', event => {
 if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();
});
self.addEventListener('fetch', event => {
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 if(url.pathname.startsWith('/api/')||url.search||url.hash)return;
 if(PUBLIC.includes(url.pathname)){
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(url.pathname))||fetch(request)));
 }else if(request.mode==='navigate'){
  event.respondWith(fetch(request).catch(async()=> (await caches.match('/offline.html'))||new Response('Offline. Reconnect to view school records.',{status:503})));
 }
});
