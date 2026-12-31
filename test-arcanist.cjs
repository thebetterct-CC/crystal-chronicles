'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=Object.values(E.ARCANIST).map(x=>x.art);
function setup(branch,rank=99,max=true){
 const s=E.initial(),h=s.heroes[0];h.jobWins=0;s.jobCrystals.mage=1;assert(E.changeJob(s,h.id,"mage"));h.jobWins=E.rankCost(rank);h.points=75;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;
 assert(E.investSpecialization(s,h.id,branch,0));
 if(max)for(let i=1;i<7;i++)if(rank>=E.VG_GATES[i])for(let j=0;j<E.VG_MAX[i];j++)assert(E.investSpecialization(s,h.id,branch,i));
 return s;
}
function fight(s,n=1,{boss=false,atk=45}={}){
 s.phase='fight';s.round=0;s.combat.guardian=-1;
 const seed=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...seed,id:'e'+i,boss:boss&&i===0,elite:false,hp:1e7,maxHP:1e7,atk,def:5,x:37+i*2,y:34+i*2,px:37+i*2,py:34+i*2,range:9,cd:0,attackCount:0,taunt:0,tauntedBy:null,weight:1/n,role:null,rewarded:false}));
 for(const [i,h] of s.heroes.entries()){const u=s.combat.party[i];Object.assign(u,{x:29-i*2,y:34+i*2,px:29-i*2,py:34+i*2,guard:0,ward:0,stun:0});h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const a of E.activeAbilities(h))u.cooldowns[a.id]=0}
 s.enemy.hp=s.enemy.maxHP=1e7*n;s.enemy.boss=boss;s.enemy.atk=atk;
 return s;
}
function v(s,i=0){return s.combat.party[i].arcanist??={resonance:20,gainRound:-1,gained:0,capReady:0,threads:{},lastArt:null,lastRound:-99,discount:0,discountUntil:-1,overflow:0,overflowUntil:-1,wait:0,priorThreads:[]}}
function only(h,id){for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id}
function mute(s){for(const u of s.combat.party.slice(1))u.stun=999}
for(const branch of Object.keys(E.ARCANIST)){
 const s=setup(branch),h=s.heroes[0];assert.equal(h.points,48);assert.deepEqual(h.specializations.mage.ranks,E.VG_MAX);assert(E.valid(s));
 for(const other of Object.keys(E.ARCANIST))assert(!E.investSpecialization(s,h.id,other,0));
 assert(E.resetSpecialization(s,h.id));assert.equal(h.points,75);assert(!E.arcBranch(h));
 const early=setup(branch,2,false),a=early.heroes[0];assert(!E.investSpecialization(early,a.id,branch,1));a.jobWins=E.rankCost(8);assert(E.investSpecialization(early,a.id,branch,1));
 early.phase='fight';assert(E.resetSpecialization(early,a.id));assert(a.arcanistReset);assert(!E.resetSpecialization(early,a.id));assert(E.arcBranch(a));early.phase='travel';E.migrate(early);assert.equal(a.points,75);assert(!E.arcBranch(a));
 const switched=setup(branch),b=switched.heroes[0];switched.jobCrystals.sword=1;assert(E.changeJob(switched,b.id,'sword'));assert(!E.arcBranch(b));assert(E.changeJob(switched,b.id,'mage'));assert.equal(E.arcBranch(b),branch);assert.equal(b.points,48);assert(E.valid(switched));
}
{
 const s=E.initial(),h=s.heroes[1];delete s.arcanistVersion;h.jobWins=E.MAX_JOB_WINS;for(const id of arts)h.abilityRanks[id]=2;h.artPaths=Object.fromEntries(arts.map(id=>[id,[3,3,1]]));const sp=h.points,combat=clone(s.combat);assert(E.valid(s));E.migrate(s);assert.equal(h.points,sp+39);assert.deepEqual(h.artPaths,{});assert.deepEqual(s.combat,combat);E.migrate(s);assert.equal(h.points,sp+39);
 const a=s.heroes[0];delete s.arcanistVersion;a.jobBook={mage:{jobWins:E.MAX_JOB_WINS,points:2,abilityRanks:{starfire:2}}};a.artPaths={starfire:[3,3,1]};E.migrate(s);assert.equal(a.jobBook.mage.points,15);
 const bad=E.initial();delete bad.arcanistVersion;bad.heroes[0].artPaths={starfire:[3,3,1]};E.migrate(bad);assert(bad.heroes[0].arcanistMigrationWarning);assert.deepEqual(bad.heroes[0].artPaths.starfire,[3,3,1]);
}
{
 const s=fight(setup('astralist'),6),h=s.heroes[0];mute(s);only(h,'starfire');v(s).resonance=100;const o=roundTick(s,()=>.5);assert(o.used.includes('Starfire'));assert.equal(v(s).capReady,13);assert(o.events.some(e=>e.skill==='Supernova'));assert(v(s).gained<=30);assert(v(s).resonance<=100);assert(E.valid(s));
 const solo=fight(setup('astralist'),1),a=solo.heroes[0];mute(solo);only(a,'starfire');v(solo).resonance=100;roundTick(solo,()=>.5);assert.equal(v(solo).resonance,100);assert.equal(v(solo).capReady,0);
}
{
 const s=fight(setup('chronomancer'),3),h=s.heroes[0];mute(s);only(h,'frostbind');v(s).resonance=100;const o=roundTick(s,()=>.5);assert(o.used.includes('Frostbind'));assert.equal(v(s).capReady,13);assert.equal(s.combat.arcanistMetrics[h.id].delaysApplied,3);assert.equal(s.combat.arcanistMetrics[h.id].delaysTriggered,3);assert(s.combat.enemies.every(e=>e.temporalResist===9&&e.attackCount===0));assert(E.valid(s));
 const saved=clone(s);E.migrate(saved);assert.deepEqual(roundTick(s,rng(11)),roundTick(saved,rng(11)));assert.deepEqual(saved,s);
}
{
 const s=fight(setup('spellweaver')),h=s.heroes[0],a=s.combat.party[0];mute(s);only(h,'rift_bolt');v(s).resonance=100;v(s).threads={starfire:12,frostbind:12};const o=roundTick(s,()=>.5);assert(o.used.includes('Rift Bolt'));assert.equal(v(s).capReady,13);assert.equal(v(s).overflow,6);assert.deepEqual(v(s).threads,{});assert.equal(s.combat.arcanistMetrics[h.id].dualWeaves,1);assert(E.valid(s));assert.equal(E.mpCost(h,'starfire',a,s.round),E.MP_COST.starfire-6);
 only(h,'starfire');a.cooldowns.starfire=0;roundTick(s,()=>.5);assert(v(s).threads.starfire);const t=v(s).threads.starfire;assert.equal(E.mpCost(h,'starfire',a,s.round),E.MP_COST.starfire);a.cooldowns.starfire=0;roundTick(s,()=>.5);assert.equal(v(s).threads.starfire,t);assert(E.setAbilityAuto(s,h.id,'starfire',false));assert(!v(s).threads.starfire);
}
for(const branch of Object.keys(E.ARCANIST))for(const rank of [2,14,32,42,60,75,99])for(const gear of [false,true]){
 const s=setup(branch,rank),h=s.heroes[0],rand=rng(rank+314);
 if(gear)for(const slot of E.EQUIPMENT_SLOTS){const g=E.fieldGear(s,h,slot.id,30,'rare',rand);if(g)h.gear[slot.id]=g}
 fight(s,rank%2?4:1,{boss:rank%2===0,atk:20});
 for(let t=0;t<36;t++){roundTick(s,rand);assert(E.valid(s));const q=s.combat.party[0].arcanist;if(q){assert(q.resonance>=0&&q.resonance<=100);assert(q.gained<=30)}}
 const save=clone(s);E.migrate(save);assert.deepEqual(roundTick(s,rng(rank)),roundTick(save,rng(rank)));assert.deepEqual(s,save);
}
console.log('Arcanist: 21 nodes, 42 rank/gear scenarios, exclusivity, queues, active/archived migration, isolated Starfire, three-target delay, dual thread capstone, costs, toggle and deterministic replay passed.');

// Selected Starfire's gear recovery must be capped at 6 MP even against 8 marked foes.
for(const branch of Object.keys(E.ARCANIST)){
 const s=setup(branch),h=s.heroes[0],random=rng(42);
 for(const slot of E.EQUIPMENT_SLOTS.slice(0,4))h.gear[slot.id]=E.generateGear(s.nextId++,h.id,slot.id,30,'rare','mage',random,1);
 fight(s,8);mute(s);only(h,'starfire');h.mp=E.MP_COST.starfire;v(s).resonance=100;
 for(const e of s.combat.enemies)e.mark=10;
 const o=roundTick(s,()=>.5);assert(o.used.includes('Starfire'));assert.equal(s.combat.arcanistMetrics[h.id].gearMP,6);assert(E.valid(s));
}
// Temporal lock is target-shared across four independent Chronomancers.
{
 const s=setup('chronomancer');
 for(const h of s.heroes.slice(1)){
  if(E.jobOf(h).id!=='mage'){h.jobWins=0;s.jobCrystals.mage=1;assert(E.changeJob(s,h.id,'mage'))}
  h.jobWins=E.MAX_JOB_WINS;h.points=75;for(const id of arts)h.abilityRanks[id]=2;
  for(let i=0;i<7;i++)for(let k=0;k<E.VG_MAX[i];k++)assert(E.investSpecialization(s,h.id,'chronomancer',i));
 }
 fight(s,1,{boss:true,atk:20});for(let i=0;i<4;i++){only(s.heroes[i],'frostbind');v(s,i).resonance=100}
 const e=s.combat.enemies[0];let last=-99,delays=0;
 for(let t=0;t<60;t++){const q=roundTick(s,()=>.5);for(const event of q.events.filter(x=>x.skill==='Delayed attack')){assert(s.round-last>=12);last=s.round;delays++;assert.equal(event.to,e.id)}assert(E.valid(s))}
 assert(delays>0&&delays<=5);
}
// True save-slot write/read and 8-hour offline parity; same seeded RNG and durable session state.
{
 const Saves=require('./dist/saves'),{storage:storage}=H.memoryStorage();
 for(const [i,branch] of Object.keys(E.ARCANIST).entries()){
  const s=fight(setup(branch),4,{atk:20});v(s).resonance=100;roundTick(s,rng(5));s.savedAt=12345;const opened=await H.seedLegacy(storage,i+1,s),session=opened.session;
  const a=opened.state,b=E.migrate(clone(s));assert.deepEqual(a,Saves.read(storage,i+1));
  const ra=rng(123+i),rb=rng(123+i),originalRandom=Math.random;Math.random=ra;const out=Saves.simulate(session,a,28800,12345,ra);const before=b.totalKills;Math.random=rb;
  for(let t=0;t<28800;t++)E.tick(b,rb);Math.random=originalRandom;
  assert.equal(out.seconds,28800);assert.equal(out.kills,b.totalKills-before);assert.deepEqual(H.native(a),H.native(b));assert(E.valid(a));
  assert(Saves.write(session,a,28812345).ok);assert.deepEqual(Saves.read(storage,i+1),a);await H.close(session);
 }
}
console.log('Extended RC: all three selected Starfire gear caps, four-caster shared boss resistance, independent save slots and three 8-hour seeded offline/online parity runs passed.');

})().catch(e=>{console.error(e);process.exitCode=1});
