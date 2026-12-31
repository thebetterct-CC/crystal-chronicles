/* Requires Playwright and working local Chromium; run against private preview.
   Fresh isolated browser contexts only; no existing save slots accessed. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try{for(const [width,height] of [[1440,900],[390,844],[320,568]]){
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.CC_PREVIEW_URL||'http://127.0.0.1:4173/');
 await p.locator('#trial40').click();await p.getByRole('button',{name:'Start trial'}).click();
 const nav=p.locator('.nav [data-tab=customize]');if(await nav.isVisible())await nav.click();else{await p.locator('#moreNav').click();await p.locator('#moreDialog [data-tab=customize]').click()}
 await p.locator('#emOpen').click();assert.equal(await p.locator('#emItems button').count(),13);assert.match(await p.locator('#emNotice').innerText(),/Browse only/);
 await p.locator('#emItems [data-em-item=solar-vanguard]').click();
 const pane=p.locator(width<=1050?'#emPreviewBody':'#emInspector');assert.match(await pane.innerText(),/Solar Ascension/i);assert.equal(await pane.locator('canvas[data-em-art]').count(),2);assert(await pane.locator('[data-em-action=buy]').isDisabled());
 if(width<=1050){assert(await p.locator('#emPreview').isVisible());await p.locator('#emClose').click()}
 await p.locator('#emSearch').fill('Embers');assert.equal(await p.locator('#emItems button').count(),1);await p.locator('#emSearch').fill('');
 await p.locator('#emFilter').selectOption('affordable');assert.equal(await p.locator('#emItems button').count(),0);
 await p.locator('[data-em-view=wardrobe]').click();assert.match(await p.locator('#emItems').innerText(),/No cosmetics owned/);
 await p.locator('[data-em-view=milestones]').click();assert.match(await p.locator('#emMilestones').innerText(),/Future milestone rewards are not active/);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await p.locator('#emBack').click();assert(await p.locator('#customBody').isVisible());
 await p.locator('#settings').click();await p.locator('#returnTitleBtn').click();
 assert.match(await p.locator('#savedCount').innerText(),/No saved adventures/);assert.deepEqual(errors,[]);
 await ctx.close();console.log(width+'×'+height+' PASS');
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
