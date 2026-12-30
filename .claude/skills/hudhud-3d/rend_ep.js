// node rend_ep.js <mode intro|room> <outdir> <t0:t1,t0:t1> <shard> <nshards> <port>
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const ROOT=__dirname;
const [,,mode,out,ranges,sh,ns,port]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const srv=require('http').createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));try{const d=fs.readFileSync(f);s.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream');s.end(d)}catch(e){s.statusCode=404;s.end()}}).listen(+port);
const room=mode==='room',W=room?(process.env.KIND==='thumb'?1100:720):1920,H=W===1920?1080:W;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message));
const kind=process.env.KIND||'room';await p.goto(`http://localhost:${port}/index.html${room?'?mode=room&kind='+kind:''}`);await p.waitForFunction(()=>window.ready,null,{timeout:60000});
let fr=[];for(const r of ranges.split(',')){const [a,z]=r.split(':').map(Number);for(let i=Math.floor(a*24);i<=Math.ceil(z*24);i++)fr.push(i)}
fr=fr.filter((x,i)=>i%+ns==+sh);const c=await p.$('canvas');
for(let k=0;k<fr.length;k++){const i=fr[k];const f=path.join(out,(room?({ins:'i',thumb:'t'}[process.env.KIND]||'r'):'f')+String(i).padStart(5,'0')+(room?'.png':'.jpg'));if(fs.existsSync(f))continue;
await p.evaluate(t=>window.renderAt(t),i/24);await c.screenshot(room?{path:f,omitBackground:true}:{path:f,type:'jpeg',quality:90});if(k%100==0)console.log(sh,k,fr.length)}
await b.close();srv.close()})()
