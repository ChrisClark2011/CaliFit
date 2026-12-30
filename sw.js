const V='califit-v7';
const CORE=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','fonts/anton.woff2','fonts/barlow-400.woff2','fonts/barlow-500.woff2','fonts/barlow-600.woff2','fonts/barlow-700.woff2'];
/* Only a page that really is CaliFit may replace the saved copy. Wi-Fi login pages also answer "200 OK". */
const MARK='califit-app-page';
const mine=async res=>{try{return !!res&&res.ok&&!res.redirected&&res.type!=='opaque'&&(await res.clone().text()).includes(MARK)}catch(e){return false}};
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V);
  await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));
  if(!await mine(await c.match('index.html'))||!await mine(await c.match('./'))){await caches.delete(V);throw new Error('not CaliFit')}
  await self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('califit-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  if(new URL(r.url).origin!==location.origin)return;
  if(r.mode==='navigate'){
    const net=(async()=>{const res=await fetch(r.url,{cache:'no-store'});
      if(await mine(res)){const c=await caches.open(V);await c.put('index.html',res.clone());return{res,ok:true}}
      return{res,ok:false}})();
    e.waitUntil(net.catch(()=>{}));
    e.respondWith((async()=>{
      const c=await caches.open(V),cached=await c.match('index.html');
      if(!cached)return(await net).res;
      return Promise.race([net.then(n=>n.ok?n.res:cached).catch(()=>cached),new Promise(ok=>setTimeout(()=>ok(cached),3000))]);
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r)));
});
