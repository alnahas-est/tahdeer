// node promo_render.js frames|still ... ; workers split the timeline
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');const W=path.resolve(__dirname,'..'),nm=(process.env.NM||W+'/node_modules')+'/';
const MT={html:'text/html',json:'application/json',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2'};
(async()=>{const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=u.startsWith('/font/')?nm+'@fontsource/alexandria/files/'+path.basename(u):path.join(W,'site',u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[f.split('.').pop()]||'text/javascript'});r.end(fs.readFileSync(f))}).listen(0);
const[m,...a]=process.argv.slice(2);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:m==='still'?1:2});
p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});p.on('console',c=>c.type()==='error'&&!/ERR_FAILED/.test(c.text())&&console.log(c.text().slice(0,500)));
await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/**',r=>r.fulfill({path:nm+'three/'+r.request().url().split('0.180.0/')[1],contentType:'text/javascript'}));await p.route('https://fonts.*/**',r=>r.abort());
await p.goto('http://localhost:'+srv.address().port+'/promo.html');await p.waitForFunction(()=>window.ready,null,{timeout:50000});
if(m==='still')for(const t of a){await p.evaluate(t=>seekT(t),+t);await p.screenshot({path:`${W}/promo/s_${t}.jpg`,type:'jpeg',quality:85})}
else{const[i,n]=a.slice(0,2).map(Number),F=await p.evaluate(()=>MAP.length);for(let f=i;f<F;f+=n){const o=`${W}/promo/fv/${String(f).padStart(5,'0')}.jpg`;if(fs.existsSync(o))continue;await p.evaluate(t=>seekT(t),f/30);await p.screenshot({path:o,type:'jpeg',quality:94})}}
await b.close();srv.close()})().catch(e=>{console.log(String(e).slice(0,900));process.exit(1)});
