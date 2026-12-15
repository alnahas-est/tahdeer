const {chromium}=require('playwright');const {spawn}=require('child_process');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2],MODE=process.argv[3],OUT=process.argv[4];const FPS=30,DUR=+(process.env.DUR||20.5);
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});s.end(d)})}).listen(0,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('console',m=>console.log('C:',m.text()));p.on('pageerror',e=>console.log('E:',e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);await p.waitForFunction(()=>window.ready,null,{timeout:60000});await p.evaluate(()=>document.fonts.ready);
if(MODE==='shots'){for(const t of process.argv.slice(5).map(Number)){await p.evaluate(t=>render(t),t);await p.screenshot({path:`${OUT}/s_${t}.jpg`,type:'jpeg',quality:80})}}
else{const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','png','-framerate',String(FPS),'-i','-','-c:v','qtrle','-pix_fmt','argb',OUT],{stdio:['pipe','inherit','inherit']});
const N=Math.round(FPS*DUR);for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);const buf=await p.screenshot({type:'png',omitBackground:true});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%60===0)console.log('frame',i,'/',N)}
ff.stdin.end();await new Promise(r=>ff.on('close',r))}
await b.close();srv.close();console.log('done')});
