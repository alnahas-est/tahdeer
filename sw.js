const C='tahdeer-v82';
const SHELL=['./','index.html','style.css','core.js','worker.js','wfield.js','wassist.js','wguide.js','aassist.js','news.js','cassist.js','admin.js','afield.js','amedia.js','adisc.js','ps.js','brand.js','aexec.js','atruck.js','nav.js','main.js','i18n.js','acc.html','acc.css','theme.css','world.css','fonts/Alexandria-arabic.woff2','fonts/Alexandria-latin.woff2','icons.js','docs.js','aorg.js','astaff.js','afield2.js','aroll.js','xlsx.js','acc.js','acc2.js','acc3.js','acc4.js','acc5.js','snap.js','help.js','acc.json','manifest.json','icon-192.png','icon-512.png','acc-icon-512.png','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.hostname.endsWith('supabase.co'))return;
  // الشبكة أولاً ثم النسخة المحفوظة (عشان التحديثات توصل)
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});

/* الإشعارات القوية */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'تحضير',body:e.data&&e.data.text()}}
 e.waitUntil(self.registration.showNotification(d.title||'تحضير',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'tz',renotify:true,requireInteraction:!!d.strong,vibrate:d.strong?[600,200,600,200,600,200,900]:[200,100,200],silent:false,dir:'auto',lang:'ar',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.startsWith(self.registration.scope)){w.focus();return}}return clients.openWindow(u)}))});
