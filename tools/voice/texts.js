const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route(/supabase-js/,r=>r.fulfill({path:process.argv[3],contentType:'application/javascript'}));await p.route(/fonts/,r=>r.abort());
await p.goto(''+(process.argv[4]||'http://localhost:8765/')+'');await p.waitForTimeout(800);
const o=await p.evaluate(()=>{const v=voiceTexts();const h={};for(const l in v)h[l]=v[l].map(s=>[vHash(s),s]);return h});
// تطبيق الحسابات: نصوص مساعده عربي (cassist.js)
await p.goto((process.argv[4]||'http://localhost:8765/')+'acc.html');await p.waitForTimeout(800);
const cx=await p.evaluate(()=>typeof cxTexts==='function'?cxTexts().map(s=>[vHash(s),s]):[]);
const seen=new Set(o.ar.map(x=>x[0]));cx.forEach(x=>{if(!seen.has(x[0])){seen.add(x[0]);o.ar.push(x)}});
require('fs').writeFileSync(process.argv[2],JSON.stringify(o,null,1));for(const l in o)console.log(l,o[l].length);await b.close()})();
