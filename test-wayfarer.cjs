'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=Object.values(E.WAYFARER).map(x=>x.art);
function setup(branch,rank=99,max=true){
 const s=E.initial(),h=s.heroes[0];h.jobWins=0;s.jobCrystals.ranger=1;assert(E.changeJob(s,h.id,"ranger"));h.jobWins=E.rankCost(rank);h.points=75;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;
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
function v(s,i=0){return s.combat.party[i].wayfarer??={focus:25,gainRound:-1,gained:0,capReady:0,previous:null,coordinatedRound:-1,exploitRound:-1}}
function only(h,id){for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id}
function mute(s){for(const u of s.combat.party.slice(1))u.stun=999}

for(const branch of Object.keys(E.WAYFARER)){
 const s=setup(branch),h=s.heroes[0];assert.equal(h.points,48);assert(E.valid(s));assert.deepEqual(h.specializations.ranger.ranks,E.VG_MAX);
 for(const other of Object.keys(E.WAYFARER))assert(!E.investSpecialization(s,h.id,other,0));
 assert(E.resetSpecialization(s,h.id));assert.equal(h.points,75);assert(!E.wfBranch(h));
 const early=setup(branch,2,false),a=early.heroes[0];assert(!E.investSpecialization(early,a.id,branch,1));a.jobWins=E.rankCost(8);assert(E.investSpecialization(early,a.id,branch,1));
 early.phase='fight';assert(E.resetSpecialization(early,a.id));assert(a.wayfarerReset);assert(!E.resetSpecialization(early,a.id));early.phase='travel';E.migrate(early);assert.equal(a.points,75);assert(!E.wfBranch(a));
 const switched=setup(branch),b=switched.heroes[0];assert(E.changeJob(switched,b.id,'sword'));assert(!E.wfBranch(b));assert(E.changeJob(switched,b.id,'ranger'));assert.equal(E.wfBranch(b),branch);assert.equal(b.points,48);assert(E.valid(switched));
}
{
 const s=E.initial(),h=s.heroes[2];delete s.wayfarerVersion;h.jobWins=E.MAX_JOB_WINS;for(const id of arts)h.abilityRanks[id]=2;h.artPaths=Object.fromEntries(arts.map(id=>[id,[3,3,1]]));const sp=h.points,combat=clone(s.combat);assert(E.valid(s));E.migrate(s);assert.equal(h.points,sp+39);assert.deepEqual(h.artPaths,{});assert.deepEqual(s.combat,combat);E.migrate(s);assert.equal(h.points,sp+39);
 const a=s.heroes[0];delete s.wayfarerVersion;a.jobBook={ranger:{jobWins:E.MAX_JOB_WINS,points:2,abilityRanks:{volley:2}}};a.artPaths={volley:[3,3,1]};E.migrate(s);assert.equal(a.jobBook.ranger.points,15);
 const bad=E.initial();delete bad.wayfarerVersion;bad.heroes[0].artPaths={volley:[3,3,1]};E.migrate(bad);assert(bad.heroes[0].wayfarerMigrationWarning);assert.deepEqual(bad.heroes[0].artPaths.volley,[3,3,1]);
}
{
 const s=fight(setup('deadeye'),1);mute(s);only(s.heroes[0],'twin_shot');v(s).focus=100;const o=roundTick(s,()=>.5);assert.equal(v(s).capReady,13);assert(o.events.some(e=>e.skill==='Perfect Shot'));assert.equal(v(s).focus,60);assert(E.valid(s));
 const q=fight(setup('deadeye'),2);mute(q);only(q.heroes[0],'twin_shot');v(q).focus=100;q.heroes[0].target='Weakest';q.combat.enemies[0].hp=1;const out=roundTick(q,()=>.5);assert.equal(v(q).focus,100);assert.equal(v(q).capReady,0);assert(!q.combat.wayfarerMetrics?.[q.heroes[0].id]?.measuredDrawMP);assert(out.events.some(e=>e.to==='e1'&&e.skill==='Twin Shot'));
}
{
 const s=fight(setup('pathfinder'),1,{boss:true});only(s.heroes[0],'hunters_mark');v(s).focus=100;roundTick(s,()=>.5);
 let q=s.combat.enemies[0].scout;assert(q&&q.until===3);assert.equal(s.combat.enemies[0].scoutReady,5);assert(Math.abs(q.bonus-.2)<1e-9);assert.equal(v(s).capReady,13);assert(s.combat.wayfarerMetrics[s.heroes[0].id].scoutHits>0);
 assert(E.valid(s));for(let i=0;i<3;i++)roundTick(s,()=>.5);assert(!s.combat.enemies[0].scout);
}
{
 const s=fight(setup('windrunner'),6);mute(s);only(s.heroes[0],'volley');v(s).focus=100;s.combat.enemies[0].hp=1;const out=roundTick(s,()=>.5);
 assert(out.events.some(e=>e.skill==='Arrow Tempest'));assert.equal(v(s).capReady,13);assert.equal(s.combat.wayfarerMetrics[s.heroes[0].id].tailwind,1);assert.equal(s.combat.wayfarerMetrics[s.heroes[0].id].relay,1);
 const solo=fight(setup('windrunner'),1);mute(solo);only(solo.heroes[0],'volley');v(solo).focus=100;roundTick(solo,()=>.5);assert.equal(v(solo).capReady,0);assert(!solo.combat.wayfarerMetrics[solo.heroes[0].id].empowered);
}
for(const branch of Object.keys(E.WAYFARER))for(const rank of [2,4,8,12,14,22,32,42,52,60,75,99])for(const gear of [false,true]){
 const s=setup(branch,rank),h=s.heroes[0],rand=rng(rank+314);
 if(gear)for(const slot of E.EQUIPMENT_SLOTS){const g=E.fieldGear(s,h,slot.id,30,'rare',rand);if(g)h.gear[slot.id]=g}
 fight(s,rank%2?4:2,{boss:rank%2===0,atk:20});
 for(let t=0;t<36;t++){roundTick(s,rand);assert(E.valid(s));const q=s.combat.party[0].wayfarer;if(q){assert(q.focus>=0&&q.focus<=100);assert(q.gained<=25)}}
 const save=clone(s);E.migrate(save);assert.deepEqual(roundTick(s,rng(rank)),roundTick(save,rng(rank)));assert.deepEqual(s,save);
}
console.log('Wayfarer: 21 nodes, 72 rank/gear scenarios, gates, reset queues, active/archived legacy refunds, Deadeye retarget, Scout duration and lock, Tailwind/Relay, solo limits and saved replay passed.');
// Selected branch Volley gear cap, multi-Pathfinder target lock, independent save slots.
for(const branch of Object.keys(E.WAYFARER)){
 const s=setup(branch),h=s.heroes[0],random=rng(42);
 for(const slot of E.EQUIPMENT_SLOTS.slice(0,4))h.gear[slot.id]=E.generateGear(s.nextId++,h.id,slot.id,30,'rare','ranger',random,1);
 fight(s,8);mute(s);only(h,'volley');h.mp=E.MP_COST.volley;v(s).focus=100;
 for(const e of s.combat.enemies)e.mark=10;
 roundTick(s,()=>.5);assert.equal(s.combat.wayfarerMetrics[h.id].volleyGearMP,6);assert(E.valid(s));
}
{
 const s=setup('pathfinder');
 for(const h of s.heroes.slice(1)){
  if(E.jobOf(h).id!=='ranger'){h.jobWins=0;s.jobCrystals.ranger=1;assert(E.changeJob(s,h.id,'ranger'))}
  h.jobWins=E.MAX_JOB_WINS;h.points=75;for(const id of arts)h.abilityRanks[id]=2;
  for(let i=0;i<7;i++)for(let k=0;k<E.VG_MAX[i];k++)assert(E.investSpecialization(s,h.id,'pathfinder',i));
 }
 fight(s,1,{boss:true,atk:20});for(let i=0;i<4;i++){only(s.heroes[i],'hunters_mark');v(s,i).focus=100}
 const e=s.combat.enemies[0];let last=-99,lock=0;
 for(let t=0;t<60;t++){roundTick(s,()=>.5);if(e.scoutReady!==lock){assert(s.round-last>=4);last=s.round;lock=e.scoutReady;}assert(E.valid(s))}
 assert(lock>0);
}
{
 const Saves=require('./dist/saves'),{storage:storage}=H.memoryStorage();
 for(const [i,branch] of Object.keys(E.WAYFARER).entries()){
  const s=fight(setup(branch),4,{atk:20});v(s).focus=100;roundTick(s,rng(5));s.savedAt=12345;const opened=await H.seedLegacy(storage,i+1,s),session=opened.session;
  const a=opened.state,b=E.migrate(clone(s));assert.deepEqual(a,Saves.read(storage,i+1));
  const ra=rng(123+i),rb=rng(123+i),originalRandom=Math.random;Math.random=ra;const out=Saves.simulate(session,a,28800,12345,ra);const before=b.totalKills;Math.random=rb;
  for(let t=0;t<28800;t++)E.tick(b,rb);Math.random=originalRandom;
  assert.equal(out.seconds,28800);assert.equal(out.kills,b.totalKills-before);assert.deepEqual(H.native(a),H.native(b));assert(E.valid(a));
  assert(Saves.write(session,a,28812345).ok);assert.deepEqual(Saves.read(storage,i+1),a);await H.close(session);
 }
}
console.log('Extended RC: three selected Volley gear caps, four-Pathfinder shared target lock, independent save slots and three 8-hour seeded offline/online parity runs passed.');

})().catch(e=>{console.error(e);process.exitCode=1});
