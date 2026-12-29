// node rend.js OUT t1,t2 | node rend.js OUT all FPS DUR part/parts ; env Q = 3D resolution scale
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const ROOT=process.cwd(),[,,out,ts,fps,dur,part='0/1']=process.argv,[pi,pn]=part.split('/').map(Number);fs.mkdirSync(out,{recursive:true});
(async()=>{const srv=require('http').createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));try{const d=fs.readFileSync(f);s.setHeader('Content-Type',{'.js':'text/javascript','.html':'text/html','.json':'application/json'}[path.extname(f)]||'application/octet-stream');s.end(d)}catch(e){s.statusCode=404;s.end()}}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.stack));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log('CON',m.text())});
await p.goto(`http://localhost:${srv.address().port}/index.html?q=${process.env.Q||0.75}`);await p.waitForFunction(()=>window.ready,null,{timeout:90000});
const list=ts==='all'?[...Array(Math.round(fps*dur)).keys()].filter(i=>i%pn===pi):ts.split(',').map(Number);
const t0=Date.now();for(const i of list){const f=path.join(out,ts==='all'?`f${String(i).padStart(4,'0')}.jpg`:`s_${i}.jpg`);if(ts==='all'&&fs.existsSync(f))continue;await p.evaluate(t=>window.renderAt(t),ts==='all'?i/fps:i);await p.screenshot({path:f,type:'jpeg',quality:94})}
console.log(part,'s/frame',((Date.now()-t0)/1000/list.length).toFixed(2));await b.close();srv.close()})()
