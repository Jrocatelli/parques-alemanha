// Página: rede primeiro (até 4 s), senão a cópia salva. Fontes e ícones: cópia salva primeiro. Filas ao vivo nunca passam por aqui.
const C='alemanparks-2';
const F='https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600&display=swap';
// guarda a fonte já na primeira abertura; se falhar, o app usa a fonte do celular
const fonte=async c=>{try{const r=await fetch(F);if(!r.ok)return;const t=await r.clone().text();await c.put(F,r);await Promise.all([...t.matchAll(/url\((https:[^)]+)\)/g)].map(async m=>{const x=await fetch(m[1]);if(x.ok)await c.put(m[1],x)}))}catch(e){}};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png']).then(()=>fonte(c))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(r.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(C);const net=fetch(r).then(x=>{if(x.ok)c.put('./',x.clone());return x});net.catch(()=>{});const old=await c.match('./');if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(()=>k(old),4000))])})());return}
 if(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x})))});
