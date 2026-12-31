'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),E=require('./dist/engine'),A=require('./dist/ascension'),G=A.COMBAT,S=require('./dist/saves'),H=require('./test-save-harness.cjs');
const clone=structuredClone,rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),near=(a,b)=>assert(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
const passed=[],rankResults=[],integration=[],branchResults=[];
const test=async(name,f)=>{await f();passed.push(name);console.log('PASS '+name)};
const group=(name,f)=>test(name,async()=>{await f();integration.push(name)});
function base(seed=8){
 const random=Math.random;Math.random=rng(seed);let s;try{s=E.initial()}finally{Math.random=random}
 s.savedAt=1000000;
 for(let w=0;w<3;w++){for(let z=w*E.WORLD_SIZE;z<(w+1)*E.WORLD_SIZE;z++)s.clears[z]=1;s.restoredWorlds[w]=true}
 for(let b=0;b<13;b++)s.liberated[b]=true;
 for(const h of s.heroes){h.level=20;h.trainingRanks={power:30,vitality:30,guard:30,focus:20};h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h)}
 s.gold=1e8;s.crystals=1e5;return s;
}
function converted(sets={},seed=8,nativeSetup=null){
 const s=base(seed);if(nativeSetup)nativeSetup(s);
 const q=A.stageLegacy(s,{adventureId:'a'.repeat(32),revision:0,backupDigest:null});assert(q.ok,q.reason);
 const x=q.state,n=x.ascension;
 for(const [heroId,rankMap] of Object.entries(sets)){
  const h=x.heroes.find(h=>h.id===heroId),p=n.heroes[heroId];p.awakened={...rankMap};p.manifests[E.jobOf(h).id]=Object.keys(rankMap);
  for(const g of Object.keys(rankMap))if(!n.knownPatterns.includes(g))n.knownPatterns.push(g)
 }
 assert(E.valid(x),JSON.stringify(A.validateSave(x,{playable:true})));return x;
}
function enter(s){s.phase='explore';s.phaseLeft=s.phaseTotal=1;E.currentRoom(s).kind='encounter';assert(E.tick(s,()=>.5)&&s.phase==='fight');assert(E.valid(s),JSON.stringify(A.validateSave(s,{playable:true})));return s}
const one=(id,rank,owner='sword',nativeSetup=null)=>enter(converted({[owner]:{[id]:rank}},8,nativeSetup));
const hero=(s,id='sword')=>s.heroes.find(h=>h.id===id);
const u=(s,id='sword')=>s.ascension.encounter.heroes[id];
const unit=(s,id='sword')=>s.combat.party.find(h=>h.id===id);
const data=(s,g,id='sword')=>u(s,id).state[g];
const cycle=(s,r)=>{s.round=r;G.beginRound(s)};
const ctx=(s,h=hero(s),kind='art',paid=0)=>G.beginAction(s,h,kind,kind==='art'?'test-original':null,paid);
const attack=(s,c,e=s.combat.enemies[0],h=hero(s),options={})=>G.directDamage(s,h,e,c,10,50,10,55,options);
const max=s=>E.stats(s,hero(s)).maxHP, mp=s=>E.maxMP(hero(s));
function damage(s,c,n=20){G.noteDamage(c,n);G.finishAction(s,hero(s),c,[])}
function noMut(s,f){const raw=JSON.stringify(s),v=f();assert.equal(JSON.stringify(s),raw);return v}
function hitPercent(n,p){return Math.max(1,Math.round(n*(1-p/100)))}
const expected={
 crystals_guidance:[2,3,4,5,6],shattering_light:[3,5,7,9,12],dawnstrike:[10,15,20,25,30],revealing_light:[3,5,7,9,12],unrelenting_radiance:[1,1.5,2,2.5,3],final_judgment:[8,12,16,20,25],
 heart_of_crystal:[4,6,8,10,15],living_light:[.5,.75,1,1.25,1.5],renewing_dawn:[2,3,4,5,7],purifying_radiance:[5,8,12,16,20],everlasting_bloom:[3,5,7,9,12],undying_light:[5,7,9,12,15],
 crystal_ward:[3,5,7,9,12],guardians_grace:[5,8,12,16,20],bastion_of_light:[4,6,9,12,15],immutable_will:[22,24,26,28,30],unyielding_resolve:[1,1.5,2,2.5,3],divine_intervention:[0,3,5,8,12],
 aetherflow:[1,1.5,2,2.5,3],harmonic_casting:[3,5,7,9,12],resonant_strikes:[.5,.75,1,1.25,1.5],arcane_conduit:[2,3,4,5,7],wellspring:[8,12,16,20,25],crystal_convergence:[8,12,16,20,25]
};
function rankCase(id,r,p){
 const s=one(id,r),h=hero(s),e=s.combat.enemies[0],other=hero(s,'mage'),kind={roleRider:false,multiTarget:false},ev=[];
 cycle(s,1);
 switch(id){
 case 'crystals_guidance':{const c=ctx(s);const v=noMut(s,()=>attack(s,c));assert.equal(v.crit,10+p);assert.equal(v.critPower,50+(r===5?5:0));assert.equal(attack(s,null).crit,10);assert.equal(attack(s,c,e,h,{reaction:true}).crit,10);assert.equal(attack(s,c,e,h,{noCrit:true}).crit,10);break}
 case 'shattering_light':{const c=ctx(s);assert.equal(attack(s,c).pierce,10+p);assert.equal(attack(s,c,e,h,{reaction:true}).pierce,10);assert.equal(G.directDamage(s,h,e,c,10,50,74,55).pierce,75);break}
 case 'dawnstrike':{let c=ctx(s);assert.equal(attack(s,c).damagePct,p);assert.equal(attack(s,c,s.combat.enemies.at(-1)).damagePct,p);assert.equal(attack(s,c,e,h,{reaction:true}).damagePct,0);damage(s,c,0);assert.equal(data(s,id).used,r<5);c=ctx(s);assert.equal(attack(s,c).damagePct,r===5?p:0);damage(s,c);assert(data(s,id).used);assert.equal(attack(s,ctx(s)).damagePct,0);break}
 case 'revealing_light':{e.mark=0;e.taunt=3;let c=ctx(s);e.mark=3;assert.equal(attack(s,c).damagePct,0);c=ctx(s);assert.equal(attack(s,c).damagePct,p);assert.equal(attack(s,c,e,h,{reaction:true}).damagePct,0);break}
 case 'unrelenting_radiance':{const limit=r===5?4:3;let i=1;for(;i<=3*limit+4;i++){cycle(s,i);const c=ctx(s);assert.equal(attack(s,c).damagePct,Math.min(limit,Math.floor((i-1)/3))*p);G.noteDamage(c,20);G.noteDamage(c,20);G.finishAction(s,h,c,ev)}assert.equal(data(s,id).stacks,limit);const old=clone(data(s,id));damage(s,ctx(s),0);assert.deepEqual(data(s,id),old);break}
 case 'final_judgment':{const cutoff=r===5?.25:.20;e.hp=e.maxHP*cutoff;let c=ctx(s);e.hp=e.maxHP*(cutoff-.01);assert.equal(attack(s,c).damagePct,0);c=ctx(s);assert.equal(attack(s,c).damagePct,p);assert.equal(attack(s,null).damagePct,0);break}
 case 'heart_of_crystal':{const c=ctx(s,other);assert.equal(G.directHealing(s,other,h,c).pct,p);assert.equal(G.directHealing(s,h,h,ctx(s)).pct,0);assert.equal(G.directHealing(s,other,h,null).pct,0);break}
 case 'everlasting_bloom':{const c=ctx(s);assert.equal(G.directHealing(s,h,other,c).pct,p);assert.equal(G.directHealing(s,h,h,c).pct,0);assert.equal(G.directHealing(s,h,other,ctx(s,h,'basic')).pct,0);break}
 case 'living_light':{h.hp=1;for(let i=1;i<=4;i++){cycle(s,i);G.completedRound(s,ev)}assert.equal(h.hp,1);cycle(s,5);G.completedRound(s,ev);assert.equal(h.hp,1+Math.ceil(max(s)*p/100));unit(s).stun=1;cycle(s,6);G.completedRound(s,ev);assert.equal(data(s,id).progress,0);break}
 case 'renewing_dawn':{h.hp=1;const before=G.victoryEligible(s);assert(before.includes(h.id));G.victoryRecovery(s,before,ev);assert.equal(h.hp,1+Math.ceil(max(s)*p/100));const old=h.hp;G.victoryRecovery(s,before,ev);assert.equal(h.hp,old);break}
 case 'purifying_radiance':{assert.equal(G.mitigation(s,h,100,kind).amount,100);assert.equal(G.mitigation(s,h,100,{...kind,roleRider:true}).amount,hitPercent(100,p));break}
 case 'undying_light':{h.hp=Math.floor(max(s)*.2);const low=h.hp;G.afterEnemyLoss(s,h,0,ev);assert.equal(h.hp,low);G.afterEnemyLoss(s,h,10,ev);const expected=low+Math.ceil(max(s)*p/100);assert.equal(h.hp,expected);G.afterEnemyLoss(s,h,10,ev);assert.equal(h.hp,expected);if(r===5){assert.equal(u(s).delayedRecovery.remainingRounds,5);G.completedRound(s,ev);assert.equal(h.hp,expected);for(let i=2;i<=6;i++){cycle(s,i);G.completedRound(s,ev);assert(E.valid(s),JSON.stringify(A.validateSave(s,{playable:true})))}assert.equal(h.hp,expected+Math.ceil(max(s)*.05));assert.equal(u(s).delayedRecovery,null)}else assert.equal(u(s).delayedRecovery,null);break}
 case 'crystal_ward':{const b=u(s).barrier,n=Math.max(1,Math.floor(max(s)*(p/100)));assert.equal(b.capacity,n);assert.equal(b.ownerId,h.id);assert.equal(noMut(s,()=>G.projectHurt(s,h,n+10,kind,{until:1,capacity:5})).after,5);assert.equal(G.absorbCrystal(s,h,n+10,ev),10);assert.equal(u(s).barrier,null);cycle(s,2);assert.equal(u(s).barrier,null);break}
 case 'guardians_grace':{const n=Math.ceil(max(s)*.2),q=noMut(s,()=>G.projectHurt(s,h,n,kind,null));assert.equal(q.amount,hitPercent(n,p));assert(q.grace);const below=Math.ceil(max(s)*.2)-1;assert(!G.mitigation(s,h,below,kind).grace);G.commitMitigation(s,h,q);assert(!G.mitigation(s,h,n,kind).grace);cycle(s,3);assert(!G.mitigation(s,h,n,kind).grace);cycle(s,4);assert(G.mitigation(s,h,n,kind).grace);break}
 case 'bastion_of_light':{assert.equal(G.mitigation(s,h,100,kind).amount,100);assert.equal(G.mitigation(s,h,100,{...kind,multiTarget:true}).amount,hitPercent(100,p));break}
 case 'immutable_will':{h.hp=0;unit(s).stun=1;assert.equal(G.recoveryPct(s,h),.20);unit(s).stun=0;assert.equal(G.recoveryPct(s,h),p/100);assert.equal(G.recoveryPct(s,h),.20);break}
 case 'unyielding_resolve':{const limit=r===5?4:3;for(let i=1;i<=3*limit+2;i++){cycle(s,i);G.completedRound(s,ev);assert.equal(data(s,id).stacks,Math.min(limit,Math.floor(i/3)))}assert.equal(G.mitigation(s,h,100,kind).amount,hitPercent(100,limit*p));unit(s).stun=3;cycle(s,3*limit+3);G.completedRound(s,ev);assert.equal(data(s,id).stacks,limit);break}
 case 'divine_intervention':{h.hp=50;const q=noMut(s,()=>G.projectHurt(s,h,100,kind,{capacity:100,until:1}));assert(!q.intervention);const lethal=noMut(s,()=>G.projectHurt(s,h,100,kind,null));assert(lethal.intervention&&lethal.lethalBeforeIntervention&&!lethal.lethal);assert.equal(G.intervene(s,h,100,ev),49);h.hp=1;assert.equal(G.intervene(s,h,100,ev),100);assert.equal(u(s).barrier?.amount||0,p?Math.max(1,Math.floor(max(s)*(p/100))):0);cycle(s,3);assert.equal(u(s).barrier,null);break}
 case 'aetherflow':{h.mp=0;for(let i=1;i<=4;i++){cycle(s,i);G.completedRound(s,ev)}assert.equal(h.mp,0);cycle(s,5);G.completedRound(s,ev);near(h.mp,mp(s)*p/100);break}
 case 'harmonic_casting':{h.mp=mp(s);let remainder=0;for(let i=0;i<20;i++){const base=3+i%6;const q=noMut(s,()=>G.costQuote(s,h,base)),weighted=base*p+remainder;assert.equal(q.cost,Math.max(1,base-Math.floor(weighted/100)));remainder=weighted%100;assert.equal(q.remainder,remainder);const next=noMut(s,()=>G.costQuote(s,h,7,q.remainder));assert.equal(next.cost,Math.max(1,7-Math.floor((7*p+remainder)/100)));G.paid(s,h,q,q.cost,ev);assert.equal(data(s,id).remainder,remainder)}assert.equal(G.costQuote(s,h,0).cost,0);assert.equal(G.costQuote(s,h,1).cost,1);break}
 case 'resonant_strikes':{h.mp=0;damage(s,ctx(s,h,'art'));assert.equal(h.mp,0);damage(s,ctx(s,h,'basic'),0);assert.equal(h.mp,0);damage(s,ctx(s,h,'basic'));near(h.mp,mp(s)*p/100);const old=h.mp;damage(s,ctx(s,h,'basic'));assert.equal(h.mp,old);break}
 case 'arcane_conduit':{h.mp=0;const eligible=G.victoryEligible(s);G.victoryRecovery(s,eligible,ev);near(h.mp,mp(s)*p/100);const old=h.mp;G.victoryRecovery(s,eligible,ev);assert.equal(h.mp,old);break}
 case 'wellspring':{h.mp=mp(s)*.19;const low=h.mp;G.paid(s,h,{remainder:null},0,ev);assert.equal(h.mp,low);G.paid(s,h,{remainder:null},3,ev);near(h.mp,Math.min(mp(s),low+mp(s)*p/100));const old=h.mp;G.paid(s,h,{remainder:null},3,ev);assert.equal(h.mp,old);break}
 case 'crystal_convergence':{h.mp=0;for(let i=1;i<=5;i++){cycle(s,i);const c=ctx(s);assert(!c.empowered);damage(s,c,0);assert.equal(data(s,id).charges,i-1);damage(s,ctx(s));if(i<5)damage(s,ctx(s));assert.equal(data(s,id).charges,i)}cycle(s,6);let c=ctx(s,h,'art',15);assert(c.empowered);assert.equal(attack(s,c).damagePct,p);assert.equal(G.directHealing(s,h,other,c).pct,p);assert.equal(G.convergenceBarrier(s,h,100,110),Math.min(110,Math.floor(100*(1+p/100))));damage(s,c,0);assert.equal(data(s,id).charges,5);c=ctx(s,h,'art',15);damage(s,c);assert.equal(data(s,id).charges,0);near(h.mp,r===5?3:0);assert(!ctx(s).empowered);break}
 default:throw Error(id)
 }
}
function normalized(s){const x=clone(s);delete x.ascension;x.version=1;delete x.savedAt;return x}
function prepRound(s,targets=2){
 const p=s.combat.party,es=s.combat.enemies.slice(0,targets);s.combat.enemies=es;
 for(const [i,e] of es.entries())Object.assign(e,{hp:1e6,maxHP:1e6,atk:1,def:10,role:null,boss:false,x:37+i*3,y:34,px:37+i*3,py:34,cd:1,mark:0,chill:0,burn:0,poison:0,decay:0,root:0,blind:0,silence:0,expose:0});
 for(const [i,a] of p.entries()){Object.assign(a,{x:29+i,y:34,px:29+i,py:34,cd:0,stun:0,ward:0,guard:0});const h=s.heroes[i];for(const id of Object.keys(h.abilityAuto))h.abilityAuto[id]=false}
 s.enemy.hp=s.enemy.maxHP=es.reduce((n,e)=>n+e.hp,0);return s
}
function round(s,rand=()=>.5){let result;for(let i=0;i<4;i++){result=E.tick(s,rand);assert(!result.blocked,result.reason);if(!result.waiting)break}return result}
function unlock(h,id){h.abilityRanks[id]=2;h.abilityAuto[id]=true}
function eventsFor(result,id){return result.events.filter(e=>e.from===id&&e.type==='attack')}
function special(s,id,branch,job){
 const h=hero(s,id);s.jobCrystals[job]=1;if(E.jobOf(h).id!==job)assert(E.changeJob(s,id,job));h.jobWins=E.rankCost(99);h.points=200;
 for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=2;
 assert(E.investSpecialization(s,id,branch,0));h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h)
}
(async()=>{
 for(const [id,curve] of Object.entries(expected))for(let i=0;i<5;i++){rankCase(id,i+1,curve[i]);rankResults.push({gift:id,rank:i+1,passed:true})}
 console.log('PASS all '+rankResults.length+' Gift/rank effect and negative kernel fixtures');
 await group('actual action ownership and pre-action AoE snapshots; additive caps',()=>{
  const s=prepRound(enter(converted({mage:{dawnstrike:5,revealing_light:5,final_judgment:5,unrelenting_radiance:5,crystal_convergence:5}})),3),h=hero(s,'mage');
  unlock(h,'starfire');s.combat.enemies[0].mark=4;s.combat.enemies.forEach(e=>e.hp=100000);s.combat.enemies[0].hp=100000;
  u(s,'mage').state.crystal_convergence.charges=5;u(s,'mage').state.crystal_convergence.lastChargeRound=0; // synthetic pre-action armed state; actual charge proof tested below
  u(s,'mage').state.unrelenting_radiance.stacks=4;cycle(s,1);u(s,'mage').state.crystal_convergence.lastChargeRound=1;
  const c=ctx(s,h);assert.equal(attack(s,c,s.combat.enemies[0],h).damagePct,35);
  const out=round(s),a=eventsFor(out,'mage');assert(a.length>=2);assert(a.every(ev=>ev.ascension?.origin==='art'&&ev.ascension.ownerId==='mage'&&ev.ascension.actionId===a[0].ascension.actionId));assert(a.every(ev=>ev.ascension.gifts.includes('dawnstrike')));assert(u(s,'mage').state.dawnstrike.used);assert.equal(u(s,'mage').state.crystal_convergence.charges,0);
  assert(E.valid(s),JSON.stringify(A.validateSave(s,{playable:true})));
 });
 await group('native Astral Echo remains secondary and cannot claim Gift damage or charge provenance',()=>{
  const s=prepRound(enter(converted({mage:{dawnstrike:5,unrelenting_radiance:5,crystal_convergence:5}},8,x=>{
   special(x,'mage','astralist','mage');const h=hero(x,'mage');for(let i=0;i<3;i++)while(E.specializationNodes(h,'astralist')[i].rank<E.specializationNodes(h,'astralist')[i].max)assert(E.investSpecialization(x,'mage','astralist',i));
  })),3),h=hero(s,'mage');unlock(h,'starfire');
  for(const a of s.combat.party)if(a.id!=='mage')Object.assign(a,{x:1,y:90,px:1,py:90});
  unit(s,'mage').arcanist=structuredClone(require('./test-cbt003c-capstone.cjs').setup('astralist').v);
  s.combat.enemies[0].hp=1;
  const q=round(s),echo=q.events.filter(e=>e.skill==='Astral Echo'),primary=q.events.filter(e=>e.from==='mage'&&e.type==='attack'&&e.skill==='Starfire');
  assert(echo.length>0);assert(echo.every(e=>!e.ascension));assert(primary.length>0&&primary.every(e=>e.ascension?.gifts.includes('dawnstrike')));assert.equal(u(s,'mage').state.unrelenting_radiance.progress,1);assert.equal(u(s,'mage').state.crystal_convergence.charges,1);assert(E.valid(s));
 });
 await group('actual allied heal modifier, nonrecursive fixed recovery and ordinary MP cost commit',()=>{
  const s=prepRound(enter(converted({healer:{everlasting_bloom:5,harmonic_casting:5,wellspring:5},sword:{heart_of_crystal:5}}))),h=hero(s,'healer'),t=hero(s);
  for(const x of s.heroes)if(x!==t)x.hp=E.stats(s,x).maxHP;t.hp=20;
  unlock(h,'dawnlight');h.mp=E.maxMP(h)*.19+18; // payment can leave below 20%
  const initial=h.mp;
  const out=round(s),heal=out.events.find(e=>e.from==='healer'&&e.to==='sword'&&e.skill==='Dawnlight');
  assert(heal&&heal.ascension?.gifts.includes('heart_of_crystal')&&heal.ascension.gifts.includes('everlasting_bloom'));
  assert(u(s,'healer').state.harmonic_casting.remainder>0);assert(h.mp<=E.maxMP(h)&&initial>=0);assert(E.valid(s));
 });
 await group('real hostile tags, native barrier before crystal, Intervention and Undying ownership',()=>{
  const s=prepRound(enter(converted({sword:{crystal_ward:5,divine_intervention:5,undying_light:5,purifying_radiance:5,guardians_grace:5}})),1),t=hero(s);
  const e=s.combat.enemies[0];e.role='Nullifier';e.atk=1e9;e.cd=0;e.x=unit(s).x;e.y=unit(s).y;t.hp=Math.floor(max(s)*.3);
  unit(s).divineBarrier={source:'healer',capacity:20,until:3,healing:0};
  // Stun other heroes so the hostile primary continues targeting sword.
  for(const a of s.combat.party.slice(1))a.stun=9;
  const out=round(s);const hurt=out.events.find(e=>e.type==='hurt'&&e.to==='sword'&&e.ascension?.origin==='hostile');
  assert(hurt&&hurt.ascension.gifts.includes('purifying_radiance')&&hurt.ascension.gifts.includes('divine_intervention'));
  assert(u(s).state.divine_intervention.used&&u(s).state.undying_light.used);assert(t.hp>1);assert.equal(u(s).barrier.source,'divine_intervention');assert(!unit(s).divineBarrier);assert(E.valid(s),JSON.stringify(A.validateSave(s,{playable:true})));
 });
 await group('actual first natural four-round recovery, no early revival',()=>{
  const s=prepRound(one('immutable_will',5),1),h=hero(s);h.hp=0;unit(s).stun=4;for(const e of s.combat.enemies){e.cd=99;e.x=90}
  for(let i=0;i<3;i++){round(s);assert.equal(h.hp,0);assert.equal(unit(s).stun,3-i)}
  const out=round(s);const rec=out.events.find(e=>e.from==='sword'&&e.skill==='Recovery');assert.equal(rec.amount,Math.ceil(max(s)*.30));assert(rec.ascension.gifts.includes('immutable_will'));assert(u(s).state.immutable_will.used);
 });
 await group('live job switching preserves original snapshot; Blood/Heat never gains ordinary MP Gifts',()=>{
  const s=prepRound(enter(converted({sword:{aetherflow:5,harmonic_casting:5,resonant_strikes:5,wellspring:5,crystal_convergence:5}})));
  const before=clone(u(s));s.jobCrystals.mage=1;assert(E.changeJob(s,'sword','mage'));assert.deepEqual(u(s),before);assert(E.valid(s));
  for(const [job,branch,resource] of [['grave','bloodreaver','Blood'],['ash','phoenix','Heat']]){
   const x=prepRound(enter(converted({sword:{aetherflow:5,harmonic_casting:5,resonant_strikes:5,wellspring:5,crystal_convergence:5}},8,t=>special(t,'sword',branch,job)))),h=hero(x);
   assert.equal(E.resourceName(h),resource);assert.equal(u(x).entryResource,resource);h.mp=0;cycle(x,1);assert.equal(G.costQuote(x,h,9).cost,9);
   for(let i=1;i<=5;i++){cycle(x,i);G.completedRound(x,[]);const a=ctx(x,h,'art',0);damage(x,a)}
   cycle(x,6);const c=ctx(x,h,'art',0);assert(c.empowered);assert.equal(attack(x,c).damagePct,25);damage(x,c);assert.equal(h.mp,0);assert.equal(u(x).state.aetherflow.progress,0);
  }
 });
 await group('completed-round versus partial, terminal victory conscious snapshot, retreat cleanup',()=>{
  const s=prepRound(enter(converted({sword:{living_light:5,renewing_dawn:5,arcane_conduit:5},mage:{renewing_dawn:5,arcane_conduit:5}}))),h=hero(s),m=hero(s,'mage');
  cycle(s,4);u(s).state.living_light.progress=4;m.hp=0;unit(s,'mage').stun=4;m.mp=0;h.hp=10;h.mp=0;
  for(let i=0;i<3;i++){assert(E.tick(s,()=>.5).waiting);assert.equal(u(s).state.living_light.progress,4)}
  for(const e of s.combat.enemies)e.hp=1;s.enemy.hp=s.combat.enemies.length;
  const result=E.tick(s,()=>.5);assert(result.defeated);assert.equal(s.ascension.encounter,null);
  assert(result.events.some(e=>e.ascension?.gifts.includes('renewing_dawn')&&e.to==='sword'));assert(!result.events.some(e=>e.ascension?.origin==='gift'&&e.to==='mage'));assert(!result.events.some(e=>e.ascension?.gifts.includes('living_light')));
  const retreat=prepRound(one('renewing_dawn',5),1);cycle(retreat,E.retreatLimit(retreat)-1);const q=round(retreat);assert(q.retreated);assert.equal(retreat.ascension.encounter,null);assert(!q.events.some(e=>e.ascension?.gifts.includes('renewing_dawn')));
 });
 await group('strict snapshot, ordering, owner, capacity, expiry, delayed and malformed counter validation',()=>{
  const s=enter(converted({sword:{crystal_ward:5,undying_light:5,crystal_convergence:5,harmonic_casting:5}}));assert(E.valid(s));
  const invalid=[x=>x.ascension.encounter=null,x=>x.ascension.encounter.round=2,x=>x.ascension.encounter.room.stage++,x=>u(x).barrier.ownerId='mage',x=>u(x).barrier.capacity++,x=>u(x).barrier.basisMaxHP++,x=>u(x).state.harmonic_casting.remainder=100,x=>delete u(x).state.undying_light,x=>u(x).snapshot.undying_light=4,x=>u(x).state.crystal_convergence.charges=6,x=>u(x).snapshot={undying_light:5,crystal_ward:5,crystal_convergence:5,harmonic_casting:5}];
  for(const mut of invalid){const x=clone(s);mut(x);assert(!E.valid(x),JSON.stringify(x.ascension.encounter))}
  cycle(s,1);hero(s).hp=1;G.afterEnemyLoss(s,hero(s),10,[]);assert(E.valid(s));
  for(const mut of [x=>u(x).delayedRecovery.remainingHp++,x=>u(x).delayedRecovery.startRound=2,x=>u(x).delayedRecovery.remainingRounds=4]){const x=clone(s);mut(x);assert(!E.valid(x))}
 });
 await group('old B converted in-fight saves migrate read-only then durable deferred, no opening refresh',async()=>{
  const s=prepRound(one('crystal_ward',5),1);s.combatElapsed=2;cycle(s,3);const rawB=clone(s);delete rawB.ascension.combatVersion;rawB.ascension.encounter=null;const m=H.memoryStorage(),raw=JSON.stringify(rawB);
  m.storage.setItem(S.slotKey(1),raw);const preview=S.inspect(m.storage,1);assert.equal(preview.status,'saved');assert.equal(preview.state.ascension.encounter.mode,'deferred');assert.equal(m.storage.getItem(S.slotKey(1)),raw);
  const x=await H.activate(m.storage,1);assert.equal(x.state.ascension.encounter.mode,'deferred');assert.equal(x.state.combatElapsed,2);assert.equal(x.state.ascension.identity.revision,1);assert(S.backups(m.storage,1).some(b=>S.backupExport(m.storage,1,b.key)===raw));
  const report=S.step(x.session,x.state,s.savedAt+1000,()=>.5);assert(report.waiting);assert.equal(x.state.ascension.encounter.mode,'deferred');
  for(const e of x.state.combat.enemies)e.hp=1;const done=S.step(x.session,x.state,s.savedAt+2000,()=>.5);assert(done.defeated);assert.equal(x.state.ascension.encounter,null);await H.close(x.session)
 });
 await group('B combat-schema upgrade failure preserves exact original slot and retries once',async()=>{
  const s=one('crystal_ward',5),b=clone(s);delete b.ascension.combatVersion;b.ascension.encounter=null;
  const m=H.memoryStorage(),raw=JSON.stringify(b),key=S.slotKey(1);m.storage.setItem(key,raw);
  const session=await H.open(m.storage,1);m.storage.failWrite=k=>k===key;
  const failed=await S.activate(session);assert(!failed.ok);assert.equal(m.storage.getItem(key),raw);assert(S.backups(m.storage,1).some(x=>S.backupExport(m.storage,1,x.key)===raw));await H.close(session);
  delete m.storage.failWrite;const retry=await H.activate(m.storage,1);assert.equal(retry.state.ascension.encounter.mode,'deferred');assert.deepEqual(retry.state.ascension.archive,b.ascension.archive);assert.equal(retry.state.crystals,b.crystals);assert.equal(retry.state.ascension.identity.revision,b.ascension.identity.revision+1);await H.close(retry.session);
 });
 await group('8h manifested deterministic online/offline and exact save reload at partial round',async()=>{
  const config={sword:{dawnstrike:5,divine_intervention:5,unyielding_resolve:5,crystal_ward:5,undying_light:5},mage:{crystal_convergence:5,harmonic_casting:5,aetherflow:5,final_judgment:5,unrelenting_radiance:5},healer:{heart_of_crystal:5,everlasting_bloom:5,renewing_dawn:5,arcane_conduit:5,wellspring:5},ranger:{crystals_guidance:5,revealing_light:5,resonant_strikes:5,living_light:5,bastion_of_light:5}};
  const s=enter(converted(config));const r=rng(96);E.tick(s,r);E.tick(s,r);const m=H.memoryStorage();m.storage.setItem(S.slotKey(1),JSON.stringify(s));const x=await H.activate(m.storage,1),a=x.state,b=clone(s);assert.deepEqual(a,b);
  const ra=rng(190),rb=rng(190);const out=S.simulate(x.session,a,28800,s.savedAt,ra);assert.equal(out.seconds,28800);assert(!out.blocked,out.reason);
  for(let i=0;i<28800;i++){const q=E.tick(b,rb);assert(!q.blocked,q.reason)}
  assert.deepEqual(a,b);assert(E.valid(a),JSON.stringify(A.validateSave(a,{playable:true})));assert(S.write(x.session,a,s.savedAt+28800000).ok);assert.deepEqual(S.read(m.storage,1),a);await H.close(x.session)
 });
 await group('all 24 native specializations with manifested combat Gifts and real engine rounds',()=>{
  const branches=[['sword','VANGUARD'],['mage','ARCANIST'],['ranger','WAYFARER'],['healer','LUMINARY'],['grove','GROVEKEEPER'],['moon','MOONSTALKER'],['grave','GRAVE_KNIGHT'],['ash','PYROMANCER']];
  for(const [job,kit] of branches)for(const branch of Object.keys(E[kit])){
   const gifts={crystals_guidance:5,crystal_ward:5,dawnstrike:5,harmonic_casting:5,crystal_convergence:5};
   const s=enter(converted({sword:gifts},91,x=>{
    special(x,'sword',branch,job);const h=hero(x);for(let i=0;i<E.specializationNodes(h,branch).length;i++)while(E.specializationNodes(h,branch)[i].rank<E.specializationNodes(h,branch)[i].max)assert(E.investSpecialization(x,'sword',branch,i),branch+' '+i);
   }));
   prepRound(s,3);const h=hero(s);for(const a of E.activeAbilities(h))unlock(h,a.id);for(const e of s.combat.enemies){e.atk=40;e.range=15}
   let owned=0,casts=0,rounds=0;const skillSet=new Set();
   for(let i=0;i<40;i++){
    if(s.phase!=='fight')break;
    const q=round(s);rounds++;
    assert(E.valid(s),branch+' '+JSON.stringify(A.validateSave(s,{playable:true})));
    for(const ev of q.events||[]){if(ev.ascension?.ownerId===h.id){owned++;for(const g of ev.ascension.gifts)skillSet.add(g)}if(ev.from===h.id&&ev.ascension?.origin==='art')casts++}
   }
   assert(rounds>0&&owned>0,branch+' no Gift events');branchResults.push({job,branch,rounds,ownedEvents:owned,taggedArtPackets:casts,gifts:[...skillSet],entryResource:E.resourceName(h)});
  }
  assert.equal(branchResults.length,24);
 });
 await group('rank-zero/no-manifest native parity and no RNG additions',()=>{
  const a=converted(),b=normalized(a);b.savedAt=a.savedAt;const ra=rng(778),rb=rng(778);E.simulate(a,7200,ra);E.simulate(b,7200,rb);assert.deepEqual(normalized(a),normalized(b));
 });
 console.log('TRN-013C '+rankResults.length+' rank cases + '+integration.length+' integration groups passed');
 if(process.env.TRN_C_QA_JSON)fs.writeFileSync(process.env.TRN_C_QA_JSON,JSON.stringify({baseline:'3da0f814f10c8648457e62ffa21193b7313e685e',rankCases:rankResults,integration,branchResults,passed:rankResults.length+integration.length,failed:0},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
