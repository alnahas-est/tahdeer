// usage: node rend.js outdir t1,t2,... | node rend.js outdir all FPS DUR
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');const ROOT=process.cwd();
const [,,out,ts,fps,dur]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const srv=require('http').createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));try{const d=fs.readFileSync(f);s.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream');s.end(d)}catch(e){s.statusCode=404;s.end()}}).listen(8932);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
await p.goto('http://localhost:8932/index.html');await p.waitForFunction(()=>window.ready,null,{timeout:60000});
const list=ts==='all'?[...Array(Math.round(fps*dur)).keys()].map(i=>i/fps):ts.split(',').map(Number);
const c=await p.$('canvas');
for(let i=0;i<list.length;i++){await p.evaluate(t=>window.renderAt(t),list[i]);await c.screenshot({path:path.join(out,ts==='all'?`f${String(i).padStart(4,'0')}.png`:`s_${list[i]}.png`)});if(i%30==0)console.log(i,list.length)}
await b.close();srv.close()})()
