const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route(/supabase-js/,r=>r.fulfill({path:process.argv[3],contentType:'application/javascript'}));await p.route(/fonts/,r=>r.abort());
await p.goto(''+(process.argv[4]||'http://localhost:8765/')+'');await p.waitForTimeout(800);
const o=await p.evaluate(()=>{const v=voiceTexts();const h={};for(const l in v)h[l]=v[l].map(s=>[vHash(s),s]);return h});
require('fs').writeFileSync(process.argv[2],JSON.stringify(o,null,1));for(const l in o)console.log(l,o[l].length);await b.close()})();
