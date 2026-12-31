'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),E=require('./dist/engine'),A=require('./dist/ascension'),S=require('./dist/saves');
const url=process.env.CC_PREVIEW_URL||'http://127.0.0.1:4173/',out=[],stamp=Date.now();
const fixture=(mode='rest')=>{
 const s=E.initial();s.savedAt=stamp;s.gold=1000000;s.crystals=10000;
 for(let w=0;w<3;w++){for(let z=w*E.WORLD_SIZE;z<(w+1)*E.WORLD_SIZE;z++)s.clears[z]=1;s.restoredWorlds[w]=true}for(let b=0;b<13;b++)s.liberated[b]=true;
 for(const h of s.heroes){h.level=20;h.trainingRanks={power:30,vitality:30,guard:30,focus:20};h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h)}
 s.bless={might:10,life:10,wealth:10,wisdom:10};
 if(mode==='fight'){s.phase='explore';s.phaseLeft=s.phaseTotal=1;E.currentRoom(s).kind='encounter';E.tick(s,()=>.5);assert.equal(s.phase,'fight')}
 else {s.restRequested=true;s.heroes[0].trainingRanks.power=20}
 assert(E.valid(s));return s;
};
const save=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),S.slotKey(1));
const pass=(name,extra={})=>{out.push({name,...extra});console.log('PASS '+name)};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
async function open(width,height,mode='rest'){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date(stamp));const s=fixture(mode);await page.addInitScript(({key,raw})=>{if(!sessionStorage.getItem('trn013d-fixture')){localStorage.setItem(key,raw);sessionStorage.setItem('trn013d-fixture','1')}},{key:S.slotKey(1),raw:JSON.stringify(s)});
 await page.goto(url,{waitUntil:'load'});await page.locator('#continueChoice').click();await page.locator('[data-save-slot="1"]').click();await page.locator('#adventure.active').waitFor();
 const nav=async name=>{const btn=page.locator('.nav [data-tab="'+name+'"]');if(await btn.isVisible())await btn.click();else{await page.locator('#moreNav').click();await page.locator('#moreDialog [data-tab="'+name+'"]').click()}};
 await nav('party');await page.locator('#partyList [data-hero]').first().click();await page.locator('[data-sanctum-open]').click();await page.locator('#sanctumRoot').waitFor();
 const check=async label=>{const result=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,root:document.querySelector('#sanctumRoot').scrollWidth,client:document.querySelector('#sanctumRoot').clientWidth,bad:[...document.querySelectorAll('#sanctumRoot button,#sanctumDetailDialog[open] button')].filter(x=>x.getClientRects().length&&x.getBoundingClientRect().height<43.5).map(x=>x.textContent)}));assert(result.scroll<=result.w+2,label+JSON.stringify(result));assert(result.root<=result.client+2,label+' Sanctum overflow '+JSON.stringify(result));assert.deepEqual(result.bad,[],label+' small controls');assert.deepEqual(errors,[],label+' runtime errors')};
 const compact=width<=900, body=()=>compact?page.locator('#sanctumDetailDialog[open] .sanc-dialog-body'):page.locator('.sanc-inspector');
 const select=async id=>{if(compact&&await page.locator('#sanctumDetailDialog').evaluate(d=>d.open))await page.locator('[data-sanc-close]').click();await page.locator('#sanctumRoot [data-sanc-gift="'+id+'"]').first().click();await body().waitFor()};
 const close=async()=>{if(compact&&await page.locator('#sanctumDetailDialog').evaluate(d=>d.open))await page.locator('[data-sanc-close]').click()};
 return {page,context,nav,check,select,close,body,errors,compact,s};
}
try{
 for(const [w,h] of [[1440,900],[1024,768],[390,844],[320,568],[844,390]]){
  const q=await open(w,h),{page,check,select,body,close}=q;
  assert.equal(await page.locator('#sanctumRoot h2').textContent(),'Crystal Sanctum');assert.equal(await page.locator('[data-bless]').count(),0);assert.equal(await page.locator('#trainingHallList').count(),0);assert.equal(await page.locator('.nav [data-tab="sanctum"]').count(),0);
  const start=await save(page);assert.equal(start.ascension.status,'converted');assert.equal(start.ascension.archive.referenceCredit,428);assert.equal(start.crystals,q.s.crystals+428);
  await check('initial');
  await select('crystals_guidance');await check('Gift details');
  assert.match(await body().innerText(),/5 crystals/);await body().locator('[data-sanc-action=reveal]').click();
  let x=await save(page);assert.equal(x.crystals,start.crystals-5);assert(x.ascension.knownPatterns.includes('crystals_guidance'));assert.equal(Object.keys(x.ascension.heroes.sword.awakened).length,0);
  assert.match(await body().innerText(),/3,000 gold/);await body().locator('[data-sanc-rank]').selectOption('3');assert.match(await body().innerText(),/21,000 gold/);await body().locator('[data-sanc-action=awaken]').click();
  x=await save(page);assert.equal(x.gold,start.gold-21000);assert.equal(x.ascension.heroes.sword.awakened.crystals_guidance,3);assert(!x.ascension.heroes.sword.manifests.sword?.length);
  await body().locator('[data-sanc-action=manifest]').click();x=await save(page);assert.deepEqual(x.ascension.heroes.sword.manifests.sword,['crystals_guidance']);assert.equal(x.gold,start.gold-21000);assert.equal(x.crystals,start.crystals-5);
  await close();await check('manifested');
  await page.locator('[data-sanc-panel=attunement]').click();await page.locator('[data-train="sword:power"]').waitFor();const trainingCost=E.trainCost(x.heroes[0],'power');await page.locator('[data-train="sword:power"]').click();const trained=await save(page);assert.equal(trained.heroes[0].trainingRanks.power,x.heroes[0].trainingRanks.power+1);assert.equal(trained.gold,x.gold-trainingCost);
  await page.locator('[data-sanc-panel=deeds]').click();assert.equal(await page.locator('.sanc-deed').count(),6);await check('deeds');
  await page.locator('[data-sanc-panel=gifts]').click();await page.locator('#sancHero').selectOption('mage');await select('crystals_guidance');assert.match(await body().innerText(),/Known pattern/);assert.equal(await body().locator('[data-sanc-action=reveal]').count(),0);await close();
  await q.nav('party');await page.locator('[data-hero-panel=abilities]').click();assert(await page.locator('[data-constellation]').count()>0);
  await q.nav('camp');await page.locator('[data-realm=palace]').click();await check('return castle');
  assert.equal((await save(page)).restRequested,true);
  if(w===1440||w===390){await page.reload();await page.locator('#continueChoice').click();await page.locator('[data-save-slot="1"]').click();await page.locator('#adventure.active').waitFor();assert.deepEqual((await save(page)).ascension.heroes.sword.manifests.sword,['crystals_guidance']);assert.equal((await save(page)).restRequested,true)}
  pass(w+'×'+h+' saved UI: migration, quote/bulk, manifestation, training, deeds, shared pattern, TAL, Rest/reload',{width:w,height:h});await q.context.close();
 }
 const fight=await open(390,844,'fight');await fight.select('crystals_guidance');assert(await fight.body().locator('[data-sanc-action=reveal]').isDisabled());assert.match(await fight.page.locator('#sanctumRoot').innerText(),/Legacy conversion pending/);await fight.close();
 await fight.page.locator('#sanctumRoot [data-expedition-rest]').click();assert.equal((await save(fight.page)).restRequested,true);assert.equal((await save(fight.page)).phase,'fight');assert.match(await fight.page.locator('#sanctumRoot').innerText(),/Rest queued/);await fight.check('pending fight');pass('Legacy pending combat read-only and existing queued Rest');await fight.context.close();
 const fail=await open(1440,900);await fail.select('crystals_guidance');const prior=await save(fail.page);await fail.page.evaluate(k=>{const real=Storage.prototype.setItem;Storage.prototype.setItem=function(key,v){if(key===k)throw Error('synthetic failure');return real.call(this,key,v)}},S.slotKey(1));await fail.body().locator('[data-sanc-action=reveal]').click();const after=await save(fail.page);assert.equal(after.crystals,prior.crystals);assert.deepEqual(after.ascension.knownPatterns,prior.ascension.knownPatterns);assert(await fail.body().locator('[data-sanc-action=reveal]').isDisabled());pass('Failed durable purchase leaves currency and ownership untouched, blocks purchase');await fail.context.close();
}finally{await browser.close()}
if(process.env.TRN_D_QA_JSON)fs.writeFileSync(process.env.TRN_D_QA_JSON,JSON.stringify({passed:out.length,failed:0,groups:out},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
