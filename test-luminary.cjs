'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=Object.values(E.LUMINARY).map(x=>x.art);
function setup(branch,rank=99,max=true){
 const s=E.initial(),h=s.heroes[0];h.jobWins=0;s.jobCrystals.healer=1;assert(E.changeJob(s,h.id,"healer"));h.jobWins=E.rankCost(rank);h.points=75;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;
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
function v(s,i=0){return s.combat.party[i].luminary??={radiance:25,gainRound:-1,gained:0,capReady:0,miracleReady:0}}
function only(h,id){for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id}
function mute(s){for(const u of s.combat.party.slice(1))u.stun=999}

for(const branch of Object.keys(E.LUMINARY)){
 const s=setup(branch),h=s.heroes[0];assert.equal(h.points,48);assert(E.valid(s));assert.deepEqual(h.specializations.healer.ranks,E.VG_MAX);
 for(const other of Object.keys(E.LUMINARY))assert(!E.investSpecialization(s,h.id,other,0));
 assert(E.resetSpecialization(s,h.id));assert.equal(h.points,75);assert(!E.luBranch(h));
 const early=setup(branch,2,false),a=early.heroes[0];assert(!E.investSpecialization(early,a.id,branch,1));a.jobWins=E.rankCost(8);assert(E.investSpecialization(early,a.id,branch,1));
 early.phase='fight';assert(E.resetSpecialization(early,a.id));assert(a.healerReset);assert(!E.resetSpecialization(early,a.id));early.phase='travel';E.migrate(early);assert.equal(a.points,75);assert(!E.luBranch(a));
 const switched=setup(branch),b=switched.heroes[0];assert(E.changeJob(switched,b.id,'sword'));assert(!E.luBranch(b));assert(E.changeJob(switched,b.id,'healer'));assert.equal(E.luBranch(b),branch);assert.equal(b.points,48);assert(E.valid(switched));
}
{
 const s=E.initial(),h=s.heroes[3];delete s.healerVersion;h.jobWins=E.MAX_JOB_WINS;for(const id of arts)h.abilityRanks[id]=2;h.artPaths=Object.fromEntries(arts.map(id=>[id,[3,3,1]]));const sp=h.points,combat=clone(s.combat);assert(E.valid(s));E.migrate(s);assert.equal(h.points,sp+39);assert.deepEqual(h.artPaths,{});assert.deepEqual(s.combat,combat);E.migrate(s);assert.equal(h.points,sp+39);
 const a=s.heroes[0];delete s.healerVersion;a.jobBook={healer:{jobWins:E.MAX_JOB_WINS,points:2,abilityRanks:{sanctuary:2}}};a.artPaths={sanctuary:[3,3,1]};E.migrate(s);assert.equal(a.jobBook.healer.points,15);
 const bad=E.initial();delete bad.healerVersion;bad.heroes[0].artPaths={sanctuary:[3,3,1]};E.migrate(bad);assert(bad.heroes[0].healerMigrationWarning);assert.deepEqual(bad.heroes[0].artPaths.sanctuary,[3,3,1]);
}

{
 const s=fight(setup('seraph'),1,{atk:1}),h=s.heroes[0];only(h,'dawnlight');v(s).radiance=100;h.hp=Math.floor(E.stats(s,h).maxHP*.2);const o=roundTick(s,()=>.5);assert(o.events.some(e=>e.skill==='Greater Miracle'));assert.equal(v(s).capReady,13);assert.equal(v(s).radiance,55);assert.equal(v(s).miracleReady,7);assert(E.valid(s));
}
{
 const s=fight(setup('aegis'),2,{atk:2}),h=s.heroes[0];only(h,'radiant_ward');v(s).radiance=100;const o=roundTick(s,()=>.5);assert(o.events.some(e=>e.skill==='Divine Barrier'||e.skill==='Citadel of Light'));assert(s.combat.party.some(a=>a.divineBarrier));assert(E.valid(s));
}
{
 const s=fight(setup('inquisitor'),3,{atk:1}),h=s.heroes[0];only(h,'sanctuary');v(s).radiance=25;const o=roundTick(s,()=>.5);assert(o.events.some(e=>e.skill==='Sacred Judgment'));assert(!o.events.some(e=>e.skill==='Day of Reckoning'));assert.equal(v(s).radiance,7);
 const cap=fight(setup('inquisitor'),3,{atk:1});only(cap.heroes[0],'sanctuary');v(cap).radiance=100;const out=roundTick(cap,()=>.5);assert(out.events.some(e=>e.skill==='Day of Reckoning'));assert.equal(v(cap).capReady,13);
}
for(const branch of Object.keys(E.LUMINARY))for(const rank of [2,4,8,12,14,22,32,42,52,60,75,99])for(const gear of [false,true]){
 const s=setup(branch,rank),h=s.heroes[0],rand=rng(rank+314);if(gear)for(const slot of E.EQUIPMENT_SLOTS){const g=E.fieldGear(s,h,slot.id,30,'rare',rand);if(g)h.gear[slot.id]=g}
 fight(s,rank%2?4:2,{boss:rank%2===0,atk:20});
 for(let t=0;t<36;t++){roundTick(s,rand);assert(E.valid(s));const q=s.combat.party[0].luminary;if(q){assert(q.radiance>=0&&q.radiance<=100);assert(q.gained<=25)}}
 const save=clone(s);E.migrate(save);assert.deepEqual(roundTick(s,rng(rank)),roundTick(save,rng(rank)));assert.deepEqual(s,save);
}
console.log('Luminary: 21 nodes, 72 rank/gear scenarios, gates, resets, legacy refunds, signature/capstone and saved replay passed.');

{
 const Saves=require('./dist/saves'),{storage:storage}=H.memoryStorage();
 for(const [i,branch] of Object.keys(E.LUMINARY).entries()){
  const s=fight(setup(branch),4,{atk:20});v(s).radiance=100;roundTick(s,rng(5));s.savedAt=12345;const opened=await H.seedLegacy(storage,i+1,s),session=opened.session;
  const a=opened.state,b=E.migrate(clone(s));assert.deepEqual(a,Saves.read(storage,i+1));
  const ra=rng(123+i),rb=rng(123+i),originalRandom=Math.random;Math.random=ra;const out=Saves.simulate(session,a,28800,12345,ra);const before=b.totalKills;Math.random=rb;
  for(let t=0;t<28800;t++)E.tick(b,rb);Math.random=originalRandom;
  assert.equal(out.seconds,28800);assert.equal(out.kills,b.totalKills-before);assert.deepEqual(H.native(a),H.native(b));assert(E.valid(a));
  assert(Saves.write(session,a,28812345).ok);assert.deepEqual(Saves.read(storage,i+1),a);await H.close(session);
 }
}
console.log('Luminary: independent save slots and three 8-hour seeded offline/online parity runs passed.');

})().catch(e=>{console.error(e);process.exitCode=1});
