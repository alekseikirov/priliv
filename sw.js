// Офлайн-режим: приложение открывается из кэша, а свежая версия подтягивается в фоне
// и появляется при следующем запуске.
const CACHE='priliv-v6';
const FILES=['./','manifest.webmanifest','icons/plush-tab-32.png','icons/plush-tab-64.png','icons/plush-192.png','icons/plush-512.png','icons/plush-maskable-512.png','icons/plush-touch.png',
  ...['prep','in','more','hold','out','done'].map(k=>`voice/${k}.mp3`)];
const FONT='https://fonts.googleapis.com/css2?family=Onest:wght@400..600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400..600&display=swap';

async function saveFonts(cache){
  const css=await fetch(FONT);if(!css.ok)return;
  const urls=new Set([...(await css.clone().text()).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m=>m[1]));
  await cache.addAll([...urls]);
  await cache.put(FONT,css);
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  await saveFonts(cache).catch(()=>{}); // без шрифта приложение работает на системном
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('priliv-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);
  if(q.method!=='GET')return;
  const own=u.href.startsWith(self.registration.scope),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!own&&!font)return;
  const page=q.mode==='navigate',key=page?new URL('./',self.registration.scope).href:q.url;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE),hit=await cache.match(key,{ignoreVary:true});
    if(hit&&font)return hit;
    const net=fetch(key,own?{cache:'no-cache'}:{}).then(async r=>{if(r.ok)await cache.put(key,r.clone());return r});
    if(!hit)return net;
    e.waitUntil(net.catch(()=>{}));
    return hit;
  })());
});
