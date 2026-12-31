'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine'),Saves=require('./dist/saves');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=['grave_oath','soul_reaver','sepulchral_sweep'];
function setup(branch,rank=99,max=true){const s=E.initial(),h=s.heroes[0];h.jobWins=0;s.jobCrystals.grave=1;assert(E.changeJob(s,h.id,'grave'));h.jobWins=E.rankCost(rank);h.points=60;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;if(branch){assert(E.investSpecialization(s,h.id,branch,0));if(max)for(let i=0;i<3;i++)if(rank>=E.GK_GATES[i])for(let j=i===0?1:0;j<E.GK_MAX[i];j++)assert(E.investSpecialization(s,h.id,branch,i));}return s}
function fight(s,n=1,{boss=false,atk=40,enemyHP=1e7,activeAllies=false}={}){s.phase='fight';s.round=0;s.combat.guardian=-1;const seed=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...seed,id:'e'+i,boss:boss&&i===0,elite:false,hp:enemyHP,maxHP:enemyHP,atk,def:5,x:37+i*2,y:34+i*2,px:37+i*2,py:34+i*2,range:9,cd:0,attackCount:0,taunt:0,tauntedBy:null,weight:1/n,role:null,rewarded:false}));for(const [i,h] of s.heroes.entries()){const u=s.combat.party[i];Object.assign(u,{x:29-i*2,y:34+i*2,px:29-i*2,py:34+i*2,guard:0,ward:0,stun:i&&!activeAllies?999:0});h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const a of E.activeAbilities(h))u.cooldowns[a.id]=0;delete u.grave;}s.enemy.hp=s.enemy.maxHP=enemyHP*n;s.enemy.boss=boss;s.enemy.atk=atk;return s}
const v=(s,i=0)=>s.combat.party[i].grave??={blood:30,souls:2,gainRound:-1,gained:0,hitRound:-1,capReady:0},only=(h,id)=>{for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id},tick=s=>roundTick(s,()=>.5);
for(const branch of Object.keys(E.GRAVE_KNIGHT)){
 const s=setup(branch),h=s.heroes[0];assert.equal(h.points,47);assert(E.valid(s));assert.deepEqual(h.specializations.grave.ranks,E.GK_MAX);for(const other of Object.keys(E.GRAVE_KNIGHT))assert(!E.investSpecialization(s,h.id,other,0));
 assert(E.changeJob(s,h.id,'sword'));assert(!E.gkBranch(h));assert(E.changeJob(s,h.id,'grave'));assert.equal(E.gkBranch(h),branch);assert.equal(h.points,47);assert(E.valid(s));
 s.phase='fight';assert(!E.changeJob(s,h.id,'sword'));assert(E.resetSpecialization(s,h.id));assert(!E.resetSpecialization(s,h.id));assert(E.valid(s));s.phase='travel';E.migrate(s);assert.equal(h.points,60);assert(!E.gkBranch(h));
 const early=setup(branch,2,false),a=early.heroes[0];assert(!E.investSpecialization(early,a.id,branch,1));a.jobWins=E.rankCost(14);assert(!E.investSpecialization(early,a.id,branch,1));assert(E.investSpecialization(early,a.id,branch,0));assert(E.investSpecialization(early,a.id,branch,1));assert(!E.investSpecialization(early,a.id,branch,2));early.phase='fight';assert(!E.investSpecialization(early,a.id,branch,0));
}
{
 const s=setup(null),h=s.heroes[0];delete s.graveVersion;h.artPaths=Object.fromEntries(arts.map(id=>[id,[3,3,1]]));E.migrate(s);assert.equal(h.points,99);assert.deepEqual(h.artPaths,{});E.migrate(s);assert.equal(h.points,99);
 const a=setup(null),p=a.heroes[0];assert(E.changeJob(a,p.id,'sword'));delete a.graveVersion;p.artPaths={grave_oath:[3,3,1]};E.migrate(a);assert.equal(p.jobBook.grave.points,73);
 const invalid=E.initial();delete invalid.graveVersion;invalid.heroes[0].artPaths={grave_oath:[3,3,1]};E.migrate(invalid);assert(invalid.heroes[0].graveMigrationWarning);assert.deepEqual(invalid.heroes[0].artPaths.grave_oath,[3,3,1]);
 const x=setup('bloodreaver'),y=x.heroes[0];y.abilityRanks.grave_oath=0;y.skills[E.skillBranches(y).find(b=>b.ability.id==='soul_reaver').passive]=3;assert(E.resetSpecialization(x,y.id,{from:'soul_reaver',to:'grave_oath'}));assert.equal(y.points,63);assert.equal(y.abilityRanks.grave_oath,2);assert.equal(y.abilityRanks.soul_reaver,0);
}
{
 const s=fight(setup('bloodreaver'),1,{atk:25}),h=s.heroes[0];only(h,null);h.mp=3;E.restoreMP(h,500);assert.equal(h.mp,3);assert.equal(E.resourceValue(s,h),30);assert.equal(E.resourceMax(h),100);assert.equal(E.resourceCost(h,'soul_reaver'),20);tick(s);assert.equal(h.mp,3);assert.equal(v(s).blood,48);assert.equal(v(s).gained,18);
 h.trainingRanks={focus:20};assert.equal(E.bloodBonus(h),4);s.combat.enemies[0].cd=5;tick(s);assert.equal(v(s).blood,62);
 const y=fight(setup('bloodreaver'),3,{atk:30}),a=y.heroes[0];only(a,null);a.hp=Math.floor(E.stats(y,a).maxHP*.3);a.trainingRanks={focus:20};tick(y);assert.equal(v(y).gained,22);assert.equal(v(y).blood,52);assert.equal(v(y).hitRound,1);
 const z=fight(setup('bloodreaver'),1,{atk:1}),b=z.heroes[0];only(b,'grave_oath');v(z).blood=55;b.hp=Math.floor(E.stats(z,b).maxHP*.2);z.combat.party[0].guard=4;const out=tick(z);assert(out.events.some(e=>e.skill==='Crimson Rebirth'));assert.equal(v(z).capReady,13);assert(v(z).blood<=17);assert.equal(b.mp,E.maxMP(b));
 const res=fight(setup('bloodreaver'),1,{atk:1}),q=res.heroes[0];only(q,'soul_reaver');q.hp=Math.floor(E.stats(res,q).maxHP*.3);v(res).blood=20;assert(tick(res).used.includes('Soul Reaver'));
 const drain=fight(setup('bloodreaver'),1,{atk:1,boss:true});drain.round=7;drain.combat.guardian=2;drain.combat.enemies[0].role='Hexer';const dh=drain.heroes[0];dh.mp=20;only(dh,null);tick(drain);assert.equal(dh.mp,20);
}
{
 const s=fight(setup('dreadwarden'),2,{activeAllies:true,atk:2}),h=s.heroes[0];only(h,'sepulchral_sweep');tick(s);assert(s.combat.enemies.every(e=>e.dread?.pct===14&&e.dread.until===4));assert(E.valid(s));
 const z=fight(setup('dreadwarden'),2,{activeAllies:true,atk:1});const a=z.heroes[0];only(a,'grave_oath');z.heroes[1].hp=Math.floor(E.stats(z,z.heroes[1]).maxHP*.2);const out=tick(z);assert(out.events.some(e=>e.skill==='Eternal Vigil'));assert(z.combat.party.slice(1).every(u=>u.divineBarrier?.kind==='grave'));assert.equal(v(z).capReady,13);assert(E.valid(z));
}
{
 const s=fight(setup('soulreaper'),2,{atk:1}),h=s.heroes[0];only(h,'sepulchral_sweep');v(s).souls=10;h.hp=Math.floor(E.stats(s,h).maxHP*.5);const out=tick(s);assert(out.events.some(e=>e.skill==='Final Harvest'));assert.equal(v(s).souls,2);assert.equal(v(s).capReady,13);
 const z=fight(setup('soulreaper'),3,{enemyHP:1,atk:1}),a=z.heroes[0];only(a,'sepulchral_sweep');tick(z);assert.equal(v(z).gained,3);assert.equal(v(z).souls,5);
 const b=fight(setup('soulreaper'),1,{boss:true,atk:1});only(b.heroes[0],'sepulchral_sweep');v(b).souls=5;assert(!tick(b).used.includes('Sepulchral Sweep'));assert.equal(v(b).souls,6);
}
for(const branch of Object.keys(E.GRAVE_KNIGHT))for(const rank of [2,14,42])for(const n of [1,4]){
 const s=fight(setup(branch,rank),n,{boss:n===1,atk:25,activeAllies:true});const rand=rng(rank+n);for(let t=0;t<40;t++){roundTick(s,rand);assert(E.valid(s));const q=s.combat.party[0].grave;if(q){assert(q.blood>=0&&q.blood<=100&&q.souls>=0&&q.souls<=10);assert(q.gained<=(branch==='soulreaper'?3:22))}}
 const copy=clone(s);assert.deepEqual(roundTick(s,rng(rank)),roundTick(copy,rng(rank)));assert.deepEqual(s,copy);
 const {storage:storage}=H.memoryStorage();s.savedAt=12345;const x=await H.seedLegacy(storage,1,s);assert(E.valid(Saves.read(storage,1)));await H.close(x.session);
}
console.log('GRK-001: 3 exclusive 13-SP branches; gate/respec/exchange, legacy active/archive refunds, Blood cap/low-HP/emergency/mana drain, Dread/Vigil, Souls/Final Harvest, 18 rank/encounter replay/save scenarios passed.');
{
 for(const b of Object.keys(E.GRAVE_KNIGHT)){
  const s=setup(b),h=s.heroes[0],a=clone(s),c=clone(s),r1=rng(99),r2=rng(99);
  const original=Math.random;Math.random=r1;E.simulate(a,1800,r1);Math.random=r2;for(let i=0;i<1800;i++)E.tick(c,r2);Math.random=original;
  assert.deepEqual(a,c);assert(E.valid(a));assert(a.totalKills>0);
  // Native encounter spawning replaces stale unit resource records.
  const before=s.combat.party[0];v(s).blood=99;v(s).souls=9;for(let i=0;i<500&&before===s.combat.party[0];i++)E.tick(s,rng(i+1));assert.notEqual(s.combat.party[0],before);assert.equal(s.combat.party[0].grave.blood,30);assert.equal(s.combat.party[0].grave.souls,2);
 }
}
console.log('GRK-001: three native-route 1,800-second offline/online parity runs and combat-unit resource reset passed.');

})().catch(e=>{console.error(e);process.exitCode=1});
