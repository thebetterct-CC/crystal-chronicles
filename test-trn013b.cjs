'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),E=require('./dist/engine'),A=require('./dist/ascension'),S=require('./dist/saves'),H=require('./test-save-harness.cjs');
const clone=structuredClone,rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const groups=[],evidence={baseline:'1c07c12ffec785664ab3cf5d8e80482fdf346322',groups,conversionCases:[],boundaryCases:[],transactionCases:[]};
const test=async(name,f)=>{await f();groups.push(name);console.log('PASS '+name)};
const ranks=n=>({might:n,life:n,wealth:n,wisdom:n});
const fresh=(n=0,seed=3)=>{const old=Math.random;Math.random=rng(seed);try{const s=E.initial();s.bless=ranks(n);s.savedAt=1000000;for(const h of s.heroes)h.hp=E.stats(s,h).maxHP;return s}finally{Math.random=old}};
const reference=r=>Object.entries(r).reduce((t,[id,n])=>t+Array.from({length:n},(_,rank)=>E.blessingCost({version:1,bless:{[id]:rank}},id)).reduce((a,b)=>a+b,0),0);
const native=s=>{const p=clone(s);delete p.ascension;p.version=1;delete p.savedAt;return p};
const persisted=(storage,n)=>JSON.parse(storage.getItem(S.slotKey(n)));
const stateEquals=(a,b)=>assert.deepEqual(native(a),native(b));
const noMutation=(s,fn)=>{const before=JSON.stringify(s),r=fn();assert.equal(JSON.stringify(s),before);return r};
function fight(s,seed=5,boss=false){
 const r=rng(seed);for(let n=0;s.phase!=='fight'&&n<2000;n++)E.tick(s,r);assert.equal(s.phase,'fight');
 const es=s.combat.enemies;for(const e of es)Object.assign(e,{hp:boss?1:15,maxHP:boss?1:15,atk:1,def:0,x:35,y:34,px:35,py:34});
 for(const [i,u] of s.combat.party.entries())Object.assign(u,{x:27+i*2,y:34,px:27+i*2,py:34,cd:0,stun:0});
 s.enemy.hp=s.enemy.maxHP=es.reduce((n,e)=>n+e.hp,0);s.combatElapsed=2;return s;
}
function retireFight(s){s.round=E.retreatLimit(s)-1;s.combatElapsed=3;for(const e of s.combat.enemies)Object.assign(e,{hp:1e12,maxHP:1e12,atk:1,def:1000000,x:80,y:55});s.enemy.hp=s.enemy.maxHP=s.combat.enemies.reduce((n,e)=>n+e.hp,0);return s}
function expectedAfter(control,archive){
 const s=clone(control),old=s.heroes.map(h=>E.stats(s,h).maxHP);s.bless=ranks(0);s.crystals+=reference(archive);
 for(let i=0;i<s.heroes.length;i++){const h=s.heroes[i],max=E.stats(s,h).maxHP;if(h.hp>0)h.hp=Math.max(1,Math.min(max,old[i]===max?h.hp:Math.round(Math.min(1,h.hp/old[i])*max)))}
 return s;
}
const cmd=(s,params)=>({...A.token(s),priceVersion:A.PRICE_VERSION,...params});
async function ready({gold=100000,crystals=100,all=false}={}){
 const s=fresh();s.gold=gold;s.crystals=crystals;s.clears[0]=1;
 for(const h of s.heroes)h.trainingRanks={power:30,vitality:30,guard:30,focus:20};
 if(all){for(let b=0;b<13;b++){s.liberated[b]=true;for(const z of E.biomeZones(b,0))s.clears[z]=1}for(let w=0;w<3;w++){s.restoredWorlds[w]=true;for(let z=w*E.WORLD_SIZE;z<(w+1)*E.WORLD_SIZE;z++)s.clears[z]=1}}
 const m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s);return {...m,...x,state:x.state};
}
(async()=>{
 await test('immutable exact credit formula: all 0/10/40, mixed, every rank per legacy track',()=>{
  for(const r of [ranks(0),ranks(10),ranks(40),{might:1,life:20,wealth:31,wisdom:39}]){assert.equal(A.referenceCredit(r),reference(r));evidence.conversionCases.push({ranks:r,credit:reference(r)})}
  assert.equal(A.referenceCredit(ranks(10)),428);assert.equal(A.referenceCredit(ranks(40)),17512);
  for(const id of Object.keys(ranks(0)))for(let n=0;n<=40;n++){const r={...ranks(0),[id]:n};assert.equal(A.referenceCredit(r),reference(r))}
  assert.equal(A.referenceCredit({...ranks(0),might:41}),null);assert.equal(A.referenceCredit({...ranks(0),life:'10'}),null);
 });
 await test('read-only slot inspection, single-slot legacy discovery, unsupported/malformed raw export',async()=>{
  const m=H.memoryStorage(),raw=JSON.stringify(fresh(10),null,2);m.storage.setItem(E.SAVE_KEY,raw);m.writes.length=0;
  assert.equal(S.migrateLegacy(m.storage).status,'available');assert.equal(S.inspect(m.storage,1).state.version,1);assert.equal(S.read(m.storage,1).crystals,0);assert.equal(S.rawExport(m.storage,1),raw);assert.equal(m.writes.length,0);assert.equal(m.storage.getItem(S.slotKey(1)),null);
  const session=await H.open(m.storage,1);const a=await S.activate(session);assert(a.ok,a.reason);assert.equal(a.state.crystals,428);assert.equal(a.state.savedAt,1000000);assert.equal(m.storage.getItem(E.SAVE_KEY),raw);assert.equal(S.backupExport(m.storage,1,S.backups(m.storage,1)[0].key),raw);assert.equal(S.migrateLegacy(m.storage).status,'already');await H.close(session);
  const bad=fresh();bad.bless.life=41;m.storage.setItem(S.slotKey(2),JSON.stringify(bad));assert.equal(S.inspect(m.storage,2).reason,'invalid_legacy_rank');assert.equal(S.rawExport(m.storage,2),JSON.stringify(bad));const q=await H.open(m.storage,2);assert.equal((await S.activate(q)).reason,'invalid_legacy_rank');await H.close(q);
  bad.version=999;m.storage.setItem(S.slotKey(2),JSON.stringify(bad));assert.equal(S.inspect(m.storage,2).reason,'unsupported_save_version');
 });
 await test('nonfight conversion all seven native non-fight phases, ranks 0/10/40, HP and Rest continuity',async()=>{
  for(const [idx,phase] of E.PHASES.filter(p=>p!=='fight').entries()){
   const s=fresh([0,10,40][idx%3],idx+4);s.phase=phase;s.phaseLeft=3;s.phaseTotal=9;s.gold=12345;s.crystals=200;s.heroes[0].hp=Math.round(E.stats(s,s.heroes[0]).maxHP*.42);s.heroes[1].hp=0;s.heroes[2].hp=1;s.heroes[0].mp=4;s.heroes[0].trainingRanks={power:2,focus:1};s.restRequested=true;
   const control=E.migrate(clone(s)),expected=expectedAfter(control,s.bless),m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s);
   assert.equal(x.state.version,2);assert.equal(x.state.ascension.status,'converted');assert.equal(x.state.ascension.archive.referenceCredit,reference(s.bless));assert.equal(x.state.savedAt,s.savedAt);
   stateEquals(x.state,expected);assert.equal(x.state.heroes[1].hp,0);assert.equal(x.state.heroes[2].hp,1);assert(E.expeditionResting(x.state));assert.equal(E.castleStage(x.state).index,E.castleStage(control).index);
   assert.deepEqual(x.state.chronicle,control.chronicle);assert.equal(E.chronicleSummary(x.state).metrics.castleRanks,E.chronicleSummary(control).metrics.castleRanks);
   assert.equal(E.buyBless(x.state,'might'),false);assert.equal(E.blessingCost(x.state,'might'),Infinity);
   const bytes=m.storage.getItem(S.slotKey(1));await H.close(x.session);const y=await H.activate(m.storage,1);assert.equal(y.state.crystals,x.state.crystals);assert.equal(m.storage.getItem(S.slotKey(1)),bytes);await H.close(y.session);
  }
 });
 await test('fresh independent v2 slots and exact legacy archive attestation, invalid v2 rejected',async()=>{
  const m=H.memoryStorage(),locks=H.lockManager(),s1=await H.open(m.storage,1,locks),s2=await H.open(m.storage,2,locks);
  const r1=await S.startNew(s1,false,333),r2=await S.startNew(s2,false,444);assert(r1.ok&&r2.ok);assert.equal(r1.state.ascension.archive.referenceCredit,0);assert.equal(r1.state.ascension.identity.backupDigest,null);assert.notEqual(A.token(r1.state).adventureId,A.token(r2.state).adventureId);assert.equal(r1.state.version,2);
  assert.equal(S.rawExport(m.storage,3),null);assert.equal((await S.startNew(s1,false)).reason,'replacement_confirmation_required');
  for(const change of [s=>s.ascension.archive.referenceCredit=1,s=>s.ascension.archive.castleStage=1,s=>s.ascension.identity.revision=-1,s=>s.ascension.encounter={},s=>s.bless.life=1,s=>s.version=1]){const t=clone(r1.state);change(t);assert.equal(E.valid(t),false)}
  assert.equal(E.validNative(r1.state),false);await H.close(s1);await H.close(s2);
 });
 await test('pending partial battle exact native victory; archived credit only at first safe boundary',async()=>{
  const s=fight(fresh(10),8,true),m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s),control=E.migrate(clone(s));let state=x.state,anchor=s.savedAt;
  assert.equal(state.ascension.status,'pending');assert.equal(state.crystals,s.crystals);assert.deepEqual(state.bless,s.bless);assert.equal(E.buyBless(state,'life'),false);assert.equal(E.retreat(state),false);
  const before=clone(state);assert.equal(E.tick(state,()=>.5).reason,'durable_activation_required');assert.deepEqual(state,before);
  let n=0,r;while(control.phase==='fight'&&n<500){n++;anchor+=1000;const out=E.tick(control,()=>.5);r=S.step(x.session,state,anchor,()=>.5);assert(!r.blocked,r.reason);
   if(control.phase==='fight'){assert.equal(state.ascension.status,'pending');stateEquals(state,control);assert.equal(state.crystals,control.crystals)}
   else {assert.equal(state.ascension.status,'converted');assert(r.converted);assert.equal(r.conversionCredit,428);stateEquals(state,expectedAfter(control,s.bless));assert.equal(persisted(m.storage,1).savedAt,anchor);assert.equal(persisted(m.storage,1).ascension.conversionMarker,1)}
  }assert(n<500&&r.converted);evidence.boundaryCases.push({kind:'victory',seconds:n,credit:r.conversionCredit,nativeGold:control.totalGold,nativeXP:control.totalXP});await H.close(x.session);
 });
 await test('native terminal retreat and queued Rest preserved; no extra rewards or second',async()=>{
  const s=retireFight(fight(fresh(40),9));s.restRequested=true;const m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s),control=E.migrate(clone(s));const out=E.tick(control,()=>.5);assert(out.retreated);const r=S.step(x.session,x.state,s.savedAt+1000,()=>.5);assert(r.retreated&&r.converted);stateEquals(x.state,expectedAfter(control,s.bless));assert(E.expeditionResting(x.state));assert.equal(x.state.seconds,s.seconds+1);
  const held=clone(x.state),z=S.step(x.session,x.state,s.savedAt+2000,()=>.5);assert(z.resting);assert.equal(x.state.phase,held.phase);assert.equal(x.state.phaseLeft,held.phaseLeft);assert.equal(x.state.seconds,held.seconds+1);
  evidence.boundaryCases.push({kind:'retreat',seconds:1,credit:r.conversionCredit});await H.close(x.session);
 });
 await test('offline 8h cap, partial boundary timestamp, rank 10 native rewards separately from conversion credit',async()=>{
  const s=fight(fresh(10),11,true),m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s),control=E.migrate(clone(s)),ra=rng(77),rb=rng(77),rawStart=s.savedAt;
  let i=0;while(control.phase==='fight'&&i<500){E.tick(control,ra);i++}assert(i<500);const expected=expectedAfter(control,s.bless);
  for(let j=i;j<28800;j++)E.tick(expected,ra);
  const report=S.creditElapsed(x.session,x.state,rawStart,rawStart+43200*1000+735,rb);assert(report.ok,report.reason);assert.equal(report.report.seconds,28800);assert.equal(report.anchor,rawStart+43200*1000);assert.equal(report.report.conversionCredit,428);assert.equal(report.report.crystals,x.state.crystals-s.crystals-428);stateEquals(x.state,expected);
  const commits=m.writes.filter(([k,v])=>k===S.slotKey(1)&&JSON.parse(v).ascension?.status==='converted');assert.equal(JSON.parse(commits[0][1]).savedAt,rawStart+i*1000);assert.equal(persisted(m.storage,1).savedAt,report.anchor);
  await H.close(x.session);const y=await H.activate(m.storage,1);assert.equal(y.state.crystals,x.state.crystals);assert.equal(y.state.seconds,x.state.seconds);const r2=S.creditElapsed(y.session,y.state,report.anchor,report.anchor+1000,rb);assert(r2.ok);assert(!r2.report.converted);evidence.boundaryCases.push({kind:'offline',elapsed:43200,credited:28800,boundary:i,credit:report.report.conversionCredit});await H.close(y.session);
 });
 await test('pending offline ends mid-round and resumes without credit or bonus reset',async()=>{
  const s=fight(fresh(10),7),m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s),base=s.savedAt;
  const r=S.creditElapsed(x.session,x.state,base,base+1000,()=>.5);assert(r.ok);assert.equal(x.state.ascension.status,'pending');assert.equal(x.state.combatElapsed,3);assert.equal(x.state.crystals,s.crystals);assert.deepEqual(x.state.bless,s.bless);
  await H.close(x.session);const y=await H.activate(m.storage,1);assert.equal(y.state.combatElapsed,3);assert.equal(y.state.ascension.status,'pending');assert.equal(y.state.savedAt,base+1000);await H.close(y.session);
 });
 await test('backup failure and slot quota failure leave the original bytes; identical input reuses activation backup',async()=>{
  const m=H.memoryStorage(),s=fresh(10),raw=JSON.stringify(s,null,2),key=S.slotKey(1);m.storage.setItem(key,raw);
  let session=await H.open(m.storage,1);m.storage.failWrite=k=>k.includes('.pre-ascension.');
  assert.equal((await S.activate(session)).reason,'backup_write_failed');assert.equal(m.storage.getItem(key),raw);await H.close(session);
  session=await H.open(m.storage,1);m.storage.failWrite=k=>k===key;assert.equal((await S.activate(session)).reason,'slot_write_failed');assert.equal(m.storage.getItem(key),raw);const backup=S.backups(m.storage,1);assert.equal(backup.length,1);assert.equal(S.backupExport(m.storage,1,backup[0].key),raw);await H.close(session);
  m.storage.failWrite=null;session=await H.open(m.storage,1);const ok=await S.activate(session);assert(ok.ok);assert.equal(ok.state.crystals,428);assert.equal(S.backups(m.storage,1).length,1);assert.equal(ok.state.ascension.identity.adventureId,backup[0].adventureId);await H.close(session);
 });
 await test('failed terminal conversion write rolls back native terminal tick and timestamp, no leaked rewards',async()=>{
  const s=retireFight(fight(fresh(10),7)),m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s),before=clone(x.state),raw=m.storage.getItem(S.slotKey(1));
  m.storage.failWrite=(k,v)=>k===S.slotKey(1)&&JSON.parse(v).ascension?.status==='converted';
  const result=S.creditElapsed(x.session,x.state,s.savedAt,s.savedAt+1000,()=>.5);assert(!result.ok);assert.equal(result.reason,'slot_write_failed');assert.equal(result.anchor,s.savedAt);assert.equal(result.report.seconds,0);assert.deepEqual(x.state,before);assert.equal(m.storage.getItem(S.slotKey(1)),raw);
  m.storage.failWrite=null;await H.close(x.session);const y=await H.activate(m.storage,1);const ok=S.creditElapsed(y.session,y.state,s.savedAt,s.savedAt+1000,()=>.5);assert(ok.ok);assert.equal(ok.report.conversionCredit,428);assert.equal(y.state.crystals,s.crystals+428);await H.close(y.session);
 });
 await test('deleted or altered required backup blocks pending replay; no reconstructed or fabricated raw backup',async()=>{
  const s=fight(fresh(10),7),m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,s),b=S.backups(m.storage,1)[0];m.storage.removeItem(b.key);const before=clone(x.state);
  assert.equal(S.step(x.session,x.state,s.savedAt+1000).reason,'backup_missing_or_changed');assert.deepEqual(before,x.state);await H.close(x.session);const q=await H.open(m.storage,1);assert.equal((await S.activate(q)).reason,'backup_missing_or_changed');await H.close(q);
 });
 await test('unsafe legacy crystal credit blocks conversion, large gold preserved and zero-credit unsafe crystals preserved',async()=>{
  for(const wallet of [Number.MAX_SAFE_INTEGER,1e45,3.5]){const s=fresh(10);s.crystals=wallet;const m=H.memoryStorage(),raw=JSON.stringify(s);m.storage.setItem(S.slotKey(1),raw);assert.equal(S.inspect(m.storage,1).status,'saved');assert.equal(S.inspect(m.storage,1).reason,'unsafe_crystal_credit');const q=await H.open(m.storage,1);assert.equal((await S.activate(q)).reason,'unsafe_crystal_credit');assert.equal(m.storage.getItem(S.slotKey(1)),raw);await H.close(q)}
  const m=H.memoryStorage(),s=fresh();s.gold=1e45;s.crystals=1e30;const x=await H.seedLegacy(m.storage,1,s);assert.equal(x.state.gold,s.gold);assert.equal(x.state.crystals,s.crystals);assert(E.valid(x.state));await H.close(x.session);
 });
 await test('exclusive browser lock semantics, stale external write detection, no unguarded v2 write',async()=>{
  const m=H.memoryStorage(),locks=H.lockManager();assert.equal((await S.openSession(m.storage,1,null)).reason,'exclusive_lock_unavailable');
  const one=await H.open(m.storage,1,locks);assert.equal((await S.openSession(m.storage,1,locks)).reason,'slot_in_use');const two=await H.open(m.storage,2,locks);const a=await S.startNew(one,false,555),b=await S.startNew(two,false,555);assert(a.ok&&b.ok);
  assert.equal(S.write({},a.state,556).reason,'slot_not_owned');const bad=clone(a.state);bad.gold=7;m.storage.setItem(S.slotKey(1),JSON.stringify(bad));assert.equal(S.write(one,a.state,557).reason,'stale_slot');assert.equal(persisted(m.storage,1).gold,7);assert.equal(persisted(m.storage,2).gold,0);await H.close(one);await H.close(two);
 });
 await test('shared pattern once, pure quotes, personal rank bulk exact costs and no native training counter edits',async()=>{
  const x=await ready(),id='crystals_guidance';let s=x.state,at=s.savedAt,request=cmd(s,{kind:'reveal',giftId:id,expectedKnown:false});
  const q=noMutation(s,()=>A.quote(s,request));assert(q.ok&&q.cost===5);const before=s.crystals,training=s.trainingGold,gold=s.gold;
  const r=S.transact(x.session,s,request,at,at,()=>.5);assert(r.ok,r.reason);s=r.state;assert.equal(s.crystals,before-5);assert.deepEqual(s.ascension.knownPatterns,[id]);
  assert.equal(S.transact(x.session,s,request,at,at).reason,'stale_adventure_revision');
  request=cmd(s,{kind:'awaken',giftId:id,heroId:'sword',jobId:'sword',expectedRank:0,targetRank:3});const price=noMutation(s,()=>A.quote(s,request));assert.deepEqual(price.steps,[3000,6000,12000]);assert.equal(price.cost,21000);
  const awaken=S.transact(x.session,s,request,at,at);assert(awaken.ok,awaken.reason);s=awaken.state;assert.equal(s.gold,gold-21000);assert.equal(s.crystals,before-5);assert.equal(s.trainingGold,training);assert.deepEqual(s.ascension.heroes.sword.awakened,{[id]:3});assert.deepEqual(s.ascension.heroes.mage.awakened,{});assert.deepEqual(s.ascension.heroes.sword.manifests,{});
  const second=S.transact(x.session,s,cmd(s,{kind:'awaken',giftId:id,heroId:'mage',jobId:'mage',expectedRank:0,targetRank:1}),at,at);assert(second.ok);assert.equal(second.state.gold,s.gold-3000);assert.equal(second.state.crystals,s.crystals);assert.equal(second.state.totalGold,s.totalGold);assert.equal(second.state.trainingGold,training);
  evidence.transactionCases.push({pattern:5,bulk:21000,secondHero:3000});await H.close(x.session);
 });
 await test('prerequisites, duplicate/stale rank, wallet overflow, price version and exact boundary checks',async()=>{
  const x=await ready({gold:10000,crystals:4}),s=x.state,id='crystals_guidance';
  assert.equal(A.quote(s,cmd(s,{kind:'reveal',giftId:id,expectedKnown:false})).reason,'insufficient_crystals');
  s.crystals=5;assert.equal(A.quote(s,cmd(s,{kind:'reveal',giftId:'final_judgment',expectedKnown:false})).reason,'deed_required');
  assert.equal(A.quote(s,cmd(s,{kind:'reveal',giftId:id,expectedKnown:false,priceVersion:2})).reason,'stale_price_version');
  const rr=A.planCommand(s,cmd(s,{kind:'reveal',giftId:id,expectedKnown:false}));assert(rr.ok);const t=rr.state;
  assert.equal(A.quote(t,cmd(t,{kind:'awaken',heroId:'sword',jobId:'sword',giftId:id,expectedRank:0,targetRank:3})).maxAffordableRank,2);
  t.heroes[0].trainingRanks.power=0;assert.equal(A.quote(t,cmd(t,{kind:'awaken',heroId:'sword',jobId:'sword',giftId:id,expectedRank:0,targetRank:1})).reason,'attunement_required');t.heroes[0].trainingRanks.power=30;
  t.gold=1e45;assert.equal(A.quote(t,cmd(t,{kind:'awaken',heroId:'sword',jobId:'sword',giftId:id,expectedRank:0,targetRank:1})).reason,'unsafe_gold_wallet');t.gold=Number.MAX_SAFE_INTEGER;
  assert(A.quote(t,cmd(t,{kind:'awaken',heroId:'sword',jobId:'sword',giftId:id,expectedRank:0,targetRank:1})).ok);
  t.crystals=Number.MAX_SAFE_INTEGER+1;t.ascension.knownPatterns=[];assert.equal(A.quote(t,cmd(t,{kind:'reveal',giftId:id,expectedKnown:false})).reason,'unsafe_crystal_wallet');
  await H.close(x.session);
 });
 await test('all 24 Revelation prices sum 7220 and all four heroes can pay independent rank totals',async()=>{
  const x=await ready({all:true,crystals:7220,gold:32240000});let s=x.state;const at=s.savedAt;
  for(const g of A.CATALOG){const q=cmd(s,{kind:'reveal',giftId:g.id,expectedKnown:false}),p=A.planCommand(s,q);assert(p.ok,p.reason);s=p.state}
  assert.equal(s.crystals,0);assert.equal(E.castleStage(s).index,5);assert.equal(E.revelationCount(s),24);assert.equal(E.chronicleSummary(s).metrics.castleRanks,0);
  for(const h of s.heroes)for(const g of A.CATALOG){const p=A.planCommand(s,cmd(s,{kind:'awaken',heroId:h.id,jobId:E.jobOf(h).id,giftId:g.id,expectedRank:0,targetRank:5}));assert(p.ok,p.reason);s=p.state}
  assert.equal(s.gold,0);assert.equal(s.trainingGold,0);assert.equal(s.totalGold,0);assert(s.heroes.every(h=>A.mastery(s,h.id).crystalIncarnate));assert(s.heroes.every(h=>Object.keys(s.ascension.heroes[h.id].manifests).length===0));
  assert.equal(E.castleStage(s).ranks,0);assert.deepEqual(s.chronicle,x.state.chronicle);await H.close(x.session);
 });
 await test('manifest ordered per-job ownership, free changes, no automatic equip, no Gift effects',async()=>{
  const x=await ready({all:true,gold:1e7,crystals:10000});let s=x.state;const at=s.savedAt,ids=A.CATALOG.slice(0,6).map(g=>g.id);
  for(const id of ids){s=A.planCommand(s,cmd(s,{kind:'reveal',giftId:id,expectedKnown:false})).state;s=A.planCommand(s,cmd(s,{kind:'awaken',heroId:'sword',jobId:'sword',giftId:id,expectedRank:0,targetRank:1})).state}
  const base=clone(s);assert.equal(A.quote(s,cmd(s,{kind:'manifest',heroId:'sword',jobId:'sword',expectedManifest:[],manifest:ids})).reason,'invalid_manifest');
  assert.equal(A.quote(s,cmd(s,{kind:'manifest',heroId:'sword',jobId:'sword',expectedManifest:[],manifest:[ids[0],ids[0]]})).reason,'invalid_manifest');
  const r=A.planCommand(s,cmd(s,{kind:'manifest',heroId:'sword',jobId:'sword',expectedManifest:[],manifest:ids.slice(0,5)}));assert(r.ok);s=r.state;assert.equal(s.gold,base.gold);assert.equal(s.crystals,base.crystals);assert.equal(A.manifestationView(s,'sword').combatEffectsEnabled,false);
  s.jobCrystals.mage=1;assert(E.changeJob(s,'sword','mage'));assert.equal(A.quote(s,cmd(s,{kind:'manifest',heroId:'sword',jobId:'sword',expectedManifest:ids.slice(0,5),manifest:[]})).reason,'unknown_hero_or_stale_job');
  assert.deepEqual(s.ascension.heroes.sword.manifests.sword,ids.slice(0,5));assert.deepEqual(A.manifestationView(s,'sword').stored,[]);
  const t=A.planCommand(s,cmd(s,{kind:'manifest',heroId:'sword',jobId:'mage',expectedManifest:[],manifest:[ids[0]]}));assert(t.ok);assert.deepEqual(t.state.ascension.heroes.sword.manifests.sword,ids.slice(0,5));await H.close(x.session);
 });
 await test('transactions recheck authoritative phase after crediting elapsed and retain elapsed on rejection',async()=>{
  const x=await ready(),s=x.state,id='crystals_guidance';s.phase='explore';s.phaseLeft=1;s.phaseTotal=1;
  // Ensure native explore is a combat room rather than a cache/shrine.
  const room=E.currentRoom(s);room.kind='encounter';const at=s.savedAt,request=cmd(s,{kind:'reveal',giftId:id,expectedKnown:false});
  assert(A.quote(s,request).ok);const r=S.transact(x.session,s,request,at,at+1000,()=>.5);assert(!r.ok);assert.equal(r.reason,'safe_phase_required');assert.equal(s.phase,'fight');assert.equal(r.anchor,at+1000);assert.equal(s.seconds,1);assert.deepEqual(s.ascension.knownPatterns,[]);assert.equal(persisted(x.storage,1).savedAt,at+1000);await H.close(x.session);
 });
 await test('transaction write failure retains credited state and prior durable wallet and ownership',async()=>{
  const x=await ready(),s=x.state,id='crystals_guidance',at=s.savedAt;const q=cmd(s,{kind:'reveal',giftId:id,expectedKnown:false});const original=s.crystals;
  x.storage.failWrite=(k,v)=>k===S.slotKey(1)&&JSON.parse(v).ascension?.knownPatterns.includes(id);
  const r=S.transact(x.session,s,q,at,at+1000,()=>.5);assert(!r.ok);assert.equal(r.reason,'slot_write_failed');assert.equal(r.anchor,at+1000);assert.equal(s.seconds,1);assert.equal(s.crystals,original);assert.deepEqual(s.ascension.knownPatterns,[]);assert.deepEqual(persisted(x.storage,1).ascension.knownPatterns,[]);assert.equal(persisted(x.storage,1).crystals,original);
  x.storage.failWrite=null;assert.equal(S.transact(x.session,s,q,r.anchor,r.anchor).reason,'stale_adventure_revision');const next=S.transact(x.session,s,cmd(s,{kind:'reveal',giftId:id,expectedKnown:false}),r.anchor,r.anchor);assert(next.ok);assert.equal(next.state.crystals,original-5);await H.close(x.session);
 });
 await test('ambiguous post-write failure fails closed; no replay from stale memory, durable marker survives reload',async()=>{
  const x=await ready(),s=x.state,id='crystals_guidance',at=s.savedAt;
  x.storage.failAfterWrite=(k,v)=>k===S.slotKey(1)&&JSON.parse(v).ascension?.knownPatterns.includes(id);
  const r=S.transact(x.session,s,cmd(s,{kind:'reveal',giftId:id,expectedKnown:false}),at,at);assert.equal(r.reason,'save_commit_uncertain');assert.equal(s.crystals,100);assert.equal(persisted(x.storage,1).crystals,95);
  assert(!S.write(x.session,s,at).ok);x.storage.failAfterWrite=null;await H.close(x.session);const y=await H.activate(x.storage,1);assert.equal(y.state.crystals,95);assert(y.state.ascension.knownPatterns.includes(id));await H.close(y.session);
 });
 await test('manual import source and destination exact backups, pending/converted import and stale replay guard',async()=>{
  const m=H.memoryStorage(),session=await H.open(m.storage,1),created=await S.startNew(session,false,1234);assert(created.ok);const old=created.state,dest=m.storage.getItem(S.slotKey(1));
  const source=fresh(10),raw=JSON.stringify(source,null,2),oldToken=A.token(old),r=await S.importSave(session,old,raw,oldToken);assert(r.ok,r.reason);assert.equal(r.state.crystals,428);assert.equal(r.state.savedAt,source.savedAt);assert.notEqual(A.token(r.state).adventureId,oldToken.adventureId);
  const bs=S.backups(m.storage,1);assert(bs.some(b=>S.backupExport(m.storage,1,b.key)===dest));assert(bs.some(b=>S.backupExport(m.storage,1,b.key)===raw));
  assert.equal((await S.importSave(session,old,raw,oldToken)).reason,'stale_adventure_revision');
  const convertedRaw=JSON.stringify(r.state,null,2),r2=await S.importSave(session,r.state,convertedRaw,A.token(r.state));assert(r2.ok);assert.equal(r2.state.crystals,428);assert.equal(r2.state.ascension.archive.referenceCredit,428);
  const legacyPending=fight(fresh(40),9),praw=JSON.stringify(legacyPending),r3=await S.importSave(session,r2.state,praw,A.token(r2.state));assert(r3.ok);assert.equal(r3.state.ascension.status,'pending');assert.equal(r3.state.crystals,0);
  const r4=await S.importSave(session,r3.state,JSON.stringify(r3.state),A.token(r3.state));assert(r4.ok);assert.equal(r4.state.ascension.status,'pending');assert.equal(r4.state.crystals,0);await H.close(session);
 });
 await test('explicit restore exact raw legacy bytes, replacement backup, distinct reactivation identity',async()=>{
  const m=H.memoryStorage(),s=fresh(10),x=await H.seedLegacy(m.storage,1,s),rawKey=S.backups(m.storage,1)[0].key,raw=S.backupExport(m.storage,1,rawKey),oldId=A.token(x.state).adventureId,converted=m.storage.getItem(S.slotKey(1));await H.close(x.session);
  const q=await H.open(m.storage,1);assert.equal((await S.restoreBackup(q,rawKey)).reason,'restore_confirmation_required');const result=await S.restoreBackup(q,rawKey,{confirmed:true});assert(result.ok);assert.equal(m.storage.getItem(S.slotKey(1)),raw);assert(S.backups(m.storage,1).some(b=>S.backupExport(m.storage,1,b.key)===converted));await H.close(q);
  const y=await H.activate(m.storage,1);assert.equal(y.state.crystals,428);assert.notEqual(A.token(y.state).adventureId,oldId);await H.close(y.session);
 });
 await test('late pending wallet overflow blocks terminal conversion without a partial archive',async()=>{
  const legacy=retireFight(fight(fresh(10)));legacy.crystals=Number.MAX_SAFE_INTEGER-428;
  const m=H.memoryStorage(),x=await H.seedLegacy(m.storage,1,legacy);
  x.state.crystals=Number.MAX_SAFE_INTEGER;assert(S.write(x.session,x.state,legacy.savedAt).ok);
  const raw=m.storage.getItem(S.slotKey(1)),before=clone(x.state);
  const q=S.step(x.session,x.state,legacy.savedAt+1000,()=>.5);
  assert(q.blocked);assert.equal(q.reason,'unsafe_crystal_credit');assert.deepEqual(x.state,before);assert.equal(m.storage.getItem(S.slotKey(1)),raw);
  await H.close(x.session);
 });
 await test('no Gift combat effect, full 8h rank-zero match to native v1 including manifested ranks',async()=>{
  const x=await ready({all:true,gold:1e8,crystals:10000}),s=x.state,control=native(s);control.savedAt=s.savedAt;
  let v=s;for(const id of ['crystals_guidance','heart_of_crystal','crystal_ward','aetherflow','dawnstrike']){v=A.planCommand(v,cmd(v,{kind:'reveal',giftId:id,expectedKnown:false})).state;v=A.planCommand(v,cmd(v,{kind:'awaken',heroId:'sword',jobId:'sword',giftId:id,expectedRank:0,targetRank:5})).state}
  v=A.planCommand(v,cmd(v,{kind:'manifest',heroId:'sword',jobId:'sword',expectedManifest:[],manifest:['crystals_guidance','heart_of_crystal','crystal_ward','aetherflow','dawnstrike']})).state;
  const before=v.gold;control.gold=v.gold;control.crystals=v.crystals;
  E.simulate(control,28800,rng(332));E.simulate(v,28800,rng(332));stateEquals(v,control);assert(v.gold>=before);await H.close(x.session);
 });
 console.log('TRN-013B targeted groups passed: '+groups.length);
 if(process.env.TRN_B_QA_JSON)fs.writeFileSync(process.env.TRN_B_QA_JSON,JSON.stringify({...evidence,passed:groups.length,failed:0,giftCombatEffects:false},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
