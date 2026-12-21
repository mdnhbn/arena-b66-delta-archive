// Push-ad service worker removed 2026-12-21: labelled banners only.
// This cleanup worker unregisters itself so previously subscribed
// browsers stop receiving push-style ad overlays.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>{event.waitUntil((async()=>{await self.registration.unregister();const clients=await self.clients.matchAll({type:'window'});for(const client of clients)client.navigate(client.url);})());});
