// usage: node shot.js <phone|desk> <mode> views...
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const site='/home/user/tahdeer/video-out/villa/site',nm=__dirname+'/npm/node_modules/three/';
const MT={html:'text/html',json:'application/json',jpg:'image/jpeg',webp:'image/webp'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0);
const[dev,mode,...vs]=process.argv.slice(2),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage(dev==='phone'?{viewport:{width:390,height:780},hasTouch:true,isMobile:true}:{viewport:{width:900,height:560}});
p.on('console',m=>/error|warn/i.test(m.type())&&console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/**',r=>r.fulfill({path:nm+r.request().url().split('0.180.0/')[1],contentType:'text/javascript'}));await p.route('https://fonts.*/**',r=>r.abort());
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.__v&&document.getElementById('load').hidden,null,{timeout:50000});
if(mode==='night')await p.evaluate(()=>__v.light('night'));
for(const v of vs){await p.evaluate(v=>{if(['out','f0','f1'].includes(v))__v.setView(v);else if(v==='sheet')document.getElementById('open').click();else if(v==='street'){__v.setView('walk');__v.set(3.2,19.2,-.3,-.45,.2)}else if(v==='back'){__v.setView('walk');__v.set(13.4,-1.4,-.3,1.45,.05)}else __v.go(v)},v);await p.waitForTimeout(3500);await p.screenshot({path:`${__dirname}/v/s_${dev}_${mode}_${v}.png`})}
console.log(JSON.stringify(await p.evaluate(()=>__v.info())));await b.close();srv.close()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)});
