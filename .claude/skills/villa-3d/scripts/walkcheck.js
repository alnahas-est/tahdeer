// usage: node shot.js <phone|desk> <mode> views...
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const site='/home/user/tahdeer/video-out/villa/site',nm=__dirname+'/npm/node_modules/three/';
const MT={html:'text/html',json:'application/json',jpg:'image/jpeg',webp:'image/webp'};
const BFS=()=>{const v=__v,q=[[6.5,-.3,18.6]],seen=new Set,R={},k=(x,y,z)=>Math.round(x/.1)+','+Math.round(z/.1)+','+Math.round(y/1.8);seen.add(k(...q[0]));while(q.length){const[x,y,z]=q.pop();const r=v.rooms.find(r=>r.f===(y>2.6?1:0)&&x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);const id=r?r.id:'yard';R[id]=(R[id]||0)+1;for(const[a,b]of[[.1,0],[-.1,0],[0,.1],[0,-.1]]){const X=x+a,Z=z+b;if(X<-4||X>16||Z<-5||Z>21){R.ESCAPED=1;continue}if(v.hit(X,Z,y))continue;const h=v.floorY(X,Z,y);if(Math.abs(h-y)>.45)continue;const K=k(X,h,Z);if(!seen.has(K)){seen.add(K);q.push([X,h,Z])}}}const bad=[];for(const id in v.SP){const r=v.rooms.find(r=>r.id===id),s=v.SP[id];if(v.hit(s[0],s[1],r.f?v.pos.constructor&&3.5:0))bad.push('spawn '+id)}let y=-.3;for(let i=1;i<v.TOUR.length;i++){const[a,b]=v.TOUR[i-1],[c,d]=v.TOUR[i],n=Math.ceil(Math.hypot(c-a,d-b)/.05);for(let j=0;j<=n;j++){const x=a+(c-a)*j/n,z=b+(d-b)*j/n;y=v.floorY(x,z,y);if(v.hit(x,z,y)){bad.push('tour leg '+i+' at '+x.toFixed(2)+','+z.toFixed(2)+' y'+y.toFixed(1));break}}}return JSON.stringify({R,missing:v.rooms.filter(r=>!R[r.id]).map(r=>r.id),bad,endY:y})};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(site,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0);
const[dev,mode,...vs]=process.argv.slice(2),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage(dev==='phone'?{viewport:{width:390,height:780},hasTouch:true,isMobile:true}:{viewport:{width:900,height:560}});
p.on('console',m=>/error|warn/i.test(m.type())&&console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/**',r=>r.fulfill({path:nm+r.request().url().split('0.180.0/')[1],contentType:'text/javascript'}));await p.route('https://fonts.*/**',r=>r.abort());
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.__v&&document.getElementById('load').hidden,null,{timeout:50000});
if(mode==='night')await p.evaluate(()=>__v.light('night'));
console.log(await p.evaluate(BFS));
console.log(JSON.stringify(await p.evaluate(()=>__v.info())));await b.close();srv.close()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)});
