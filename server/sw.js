// The race bundle is self-contained. Cache only the public solo fallback,
// never room invites, WebSockets, server errors or infrastructure wake pages.
const store='skybreak-solo-v1';
const fallback='/solo';
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(store).then(cache=>cache.add(fallback)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.mode!=='navigate'||url.origin!==location.origin||!['/','/index.html'].includes(url.pathname))return;
  event.respondWith((async()=>{
    try{
      const response=await fetch(req);
      if(response.status<500)return response;
    }catch{}
    const cached=await caches.match(fallback,{cacheName:store});
    return cached || Response.error();
  })());
});
