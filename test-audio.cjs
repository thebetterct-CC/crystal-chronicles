/* Focused Tier 2 audio QA in isolated, unsaved browser contexts. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.CC_PREVIEW_URL||'http://127.0.0.1:8766/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--autoplay-policy=user-gesture-required']});
 try{
 for(const [width,height] of [[1366,768],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
  const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.locator('#titleAudio').waitFor();
  assert.equal(await page.evaluate(()=>CrystalAudio.debug().unlocked),false,'no autoplay');
  await page.locator('#titleAudio').click();await page.locator('#audioDialog[open]').waitFor();
  await page.waitForFunction(()=>CrystalAudio.debug().playing==='sanctuary');
  assert(await page.locator('#musicVolume').isVisible());
  assert(await page.locator('#effectsVolume').isVisible());
  await page.locator('#musicMute').check();await page.waitForFunction(()=>CrystalAudio.debug().playing===null);
  await page.locator('#effectsMute').check();
  await page.locator('#musicVolume').fill('23');await page.locator('#effectsVolume').fill('42');
  const pref=await page.evaluate(()=>JSON.parse(localStorage.getItem('crystalchronicles.audio.v1')));
  assert.deepEqual(pref,{music:23,effects:42,musicMuted:true,effectsMuted:true});
  await page.reload();await page.locator('#titleAudio').click();
  assert(await page.locator('#musicMute').isChecked());assert(await page.locator('#effectsMute').isChecked());
  assert.equal(await page.locator('#musicVolume').inputValue(),'23');assert.equal(await page.locator('#effectsVolume').inputValue(),'42');
  await page.locator('#musicMute').uncheck();await page.waitForFunction(()=>CrystalAudio.debug().playing==='sanctuary');
  await page.locator('#effectsMute').uncheck();await page.locator('#audioTest').click();
  await page.locator('#closeAudio').click();
  await page.locator('#trial40').click();await page.getByRole('button',{name:'Start trial'}).click();await page.locator('#adventure.active').waitFor();
  await page.waitForFunction(()=>CrystalAudio.debug().playing==='march');
  const camp=page.locator('.nav [data-tab=camp]');if(await camp.isVisible())await camp.click();else{await page.locator('#moreNav').click();await page.locator('#moreDialog [data-tab=camp]').click();}
  await page.waitForFunction(()=>CrystalAudio.debug().playing==='sanctuary');
  await page.locator('#settings').click();await page.locator('#settingsAudio').click();await page.locator('#audioDialog[open]').waitFor();
  await page.locator('#closeAudio').click();await page.locator('#returnTitleBtn').click();await page.locator('#titleHome').waitFor();
  assert(!await page.evaluate(()=>Object.keys(localStorage).some(k=>k.includes('save.slot.'))),'unsaved trial does not write slots');
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height+': gesture, music transition, independent controls, persistence, title return, unsaved trial PASS');
  if(width===390){await page.locator('#titleAudio').click();await page.screenshot({path:'audio-dialog-mobile.png'});}
  await context.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
