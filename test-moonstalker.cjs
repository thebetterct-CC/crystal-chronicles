'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine'),S=require('./dist/saves');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=['moonpiercer','lunar_brand','eclipse_rain'];
const data=(s,i=0)=>s.combat.party[i].moonstalker??={focus:0,capReady:0,quarry:null,sharedUntil:0};
function select(s,i,branch,rank=99,ranks=[3,3,1]){const h=s.heroes[i];s.jobCrystals.moon=1;assert(E.changeJob(s,h.id,'moon'));h.level=30;h.jobWins=E.rankCost(rank);h.points=75;for(const id of arts)h.abilityRanks[id]=2;for(let j=0;j<3;j++)for(let k=0;k<ranks[j];k++)assert(E.investSpecialization(s,h.id,branch,j));return h}
function setup(branch,rank=99,ranks=[3,3,1]){const s=E.initial();select(s,0,branch,rank,ranks);return s}
function fight(s,n=1,mark=0){s.phase='fight';s.round=0;s.combat.guardian=-1;const e=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...e,id:'t'+i,hp:1e7,maxHP:1e7,boss:i===0,elite:false,atk:1,def:5,x:35+i*2,y:34+i,px:35+i*2,py:34+i,range:9,cd:99,attackCount:0,taunt:0,mark,blind:0,chill:0,weight:1/n,role:null,rewarded:false}));for(const [i,h] of s.heroes.entries()){const u=s.combat.party[i];Object.assign(u,{x:27-i*2,y:34+i,px:27-i*2,py:34+i,guard:0,ward:0,stun:0});h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const a of E.activeAbilities(h))u.cooldowns[a.id]=0}return s}
function only(h,id){for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id}
function mute(s,from=1){for(const u of s.combat.party.slice(from))u.stun=999}
function tick(s,r=.5){return roundTick(s,()=>r)}
const hits=(o,id)=>o.events.filter(x=>x.type==='attack'&&x.from===id).reduce((n,x)=>n+x.amount,0);
for(const b of Object.keys(E.MOONSTALKER)){
 const s=setup(b),h=s.heroes[0];assert.equal(h.points,62);assert(E.valid(s));assert.deepEqual(h.specializations.moon.ranks,[3,3,1]);
 for(const other of Object.keys(E.MOONSTALKER))assert(!E.investSpecialization(s,h.id,other,0));
 assert.equal(E.pathNodes(h,arts[0]).length,0);assert(!E.investPath(s,h.id,arts[0],0));
 assert(E.resetSpecialization(s,h.id));assert.equal(h.points,75);assert(!E.moBranch(h));
 const a=setup(b,2,[1,0,0]),x=a.heroes[0];assert(!E.investSpecialization(a,x.id,b,1));x.jobWins=E.rankCost(14);assert(!E.investSpecialization(a,x.id,b,1));assert(E.investSpecialization(a,x.id,b,0));assert(E.investSpecialization(a,x.id,b,1));x.jobWins=E.rankCost(42);assert(!E.investSpecialization(a,x.id,b,2));assert(E.investSpecialization(a,x.id,b,1));assert(E.investSpecialization(a,x.id,b,2));assert(E.valid(a));
 fight(a);data(a).focus=40;assert(!E.investSpecialization(a,x.id,b,0));assert(!E.changeJob(a,x.id,'sword'));assert(E.resetSpecialization(a,x.id));assert(x.moonReset);a.phase='travel';E.migrate(a);assert.equal(x.points,75);assert.equal(a.combat.party[0].moonstalker,undefined);
 const sw=setup(b),y=sw.heroes[0];assert(E.changeJob(sw,y.id,'sword'));assert(E.changeJob(sw,y.id,'moon'));assert.equal(E.moBranch(y),b);assert.equal(y.points,62);assert(E.valid(sw));
}
{
 const s=E.initial(),h=s.heroes[0];s.jobCrystals.moon=1;assert(E.changeJob(s,h.id,'moon'));h.jobWins=E.MAX_JOB_WINS;for(const id of arts)h.abilityRanks[id]=2;h.artPaths=Object.fromEntries(arts.map(id=>[id,[3,3,1]]));delete s.moonVersion;const points=h.points;assert(E.valid(s));E.migrate(s);assert.equal(h.points,points+39);assert.deepEqual(h.artPaths,{});E.migrate(s);assert.equal(h.points,points+39);
 const a=E.initial(),x=a.heroes[0];x.jobBook={moon:{jobWins:E.MAX_JOB_WINS,points:3,abilityRanks:{moonpiercer:2}}};x.artPaths={moonpiercer:[3,3,1],guard_break:[1,0,0]};delete a.moonVersion;E.migrate(a);assert.equal(x.jobBook.moon.points,16);assert.deepEqual(x.artPaths,{guard_break:[1,0,0]});E.migrate(a);assert.equal(x.jobBook.moon.points,16);
 const bad=E.initial(),z=bad.heroes[0];z.artPaths={moonpiercer:[3,3,1]};delete bad.moonVersion;E.migrate(bad);assert(z.moonMigrationWarning);assert.deepEqual(z.artPaths.moonpiercer,[3,3,1]);assert.equal(z.points,1);assert(E.valid(bad));
}
{
 const s=fight(setup('moonfang'),1,20),h=s.heroes[0];mute(s);only(h,null);tick(s);assert.equal(data(s).focus,15);s.combat.enemies[0].mark=0;tick(s);assert.equal(data(s).focus,25);data(s).focus=98;tick(s);assert.equal(data(s).focus,100);
 const q=fight(setup('moonfang'),4,20);mute(q);only(q.heroes[0],'eclipse_rain');tick(q);assert.equal(data(q).focus,5);assert.equal(q.combat.moonstalkerMetrics.sword.focusRequested,5);
 const u=fight(setup('moonfang'),1,20);mute(u);only(u.heroes[0],'moonpiercer');u.combat.enemies[0].x=96;u.combat.party[0].x=0;data(u).focus=50;const mp=u.heroes[0].mp;tick(u);assert.equal(data(u).focus,50);assert.equal(u.heroes[0].mp,mp);assert.equal(u.heroes[0].abilityUses.moonpiercer,0);
}
{
 const q=fight(setup('moonfang'),1,20);mute(q);only(q.heroes[0],'moonpiercer');data(q).focus=50;const base=clone(q);data(base).focus=49;
 const hit=tick(q),normal=tick(base);assert.equal(data(q).focus,10);assert.equal(data(q).capReady,11);assert(hit.events.some(x=>x.skill==='Apex Predator'));assert(hits(hit,'sword')>hits(normal,'sword')*1.45);assert.equal(data(base).focus,59);assert.equal(data(base).capReady,0);
 // Locked or disabled does not spend Focus; unmarked shot does not empower.
 data(q).focus=100;q.combat.party[0].cooldowns.moonpiercer=0;tick(q);assert.equal(data(q).focus,100);assert.equal(data(q).capReady,11);
 const unmarked=fight(setup('moonfang'),1,0);mute(unmarked);only(unmarked.heroes[0],'moonpiercer');data(unmarked).focus=50;tick(unmarked);assert.equal(data(unmarked).focus,50);
 const disabled=fight(setup('moonfang'),1,20);mute(disabled);only(disabled.heroes[0],null);data(disabled).focus=50;tick(disabled);assert.equal(data(disabled).focus,65);
 // Equal-rank damage nodes: crit chance at deterministic .15; 8% base cannot crit.
 const r1=fight(setup('moonfang',99,[2,0,0]),1,20),r2=fight(setup('moonfang',99,[2,3,0]),1,20);for(const a of [r1,r2]){mute(a);only(a.heroes[0],'moonpiercer')}
 assert(hits(tick(r2,.15),'sword')>hits(tick(r1,.15),'sword'));
}
{
 const q=fight(setup('eclipse'),5,0);mute(q);only(q.heroes[0],'lunar_brand');data(q).focus=50;const o=tick(q);
 assert.equal(q.combat.enemies.filter(e=>e.blind>0).length,3);assert.equal(Math.max(...q.combat.enemies.map(e=>e.blind)),5);assert.equal(q.combat.enemies.filter(e=>e.blind===3).length,2);assert(o.events.some(e=>e.skill==='Total Eclipse'));assert.equal(data(q).focus,0);assert.equal(q.combat.moonstalkerMetrics.sword.eclipseExtraTargets,2);
 const solo=fight(setup('eclipse'));mute(solo);only(solo.heroes[0],'lunar_brand');data(solo).focus=50;tick(solo);assert.equal(data(solo).capReady,0);assert.equal(data(solo).focus,50);
 const b=fight(setup('eclipse',99,[3,0,0]),1,0),c=fight(setup('eclipse',99,[3,3,0]),1,0);for(const s of [b,c]){mute(s);only(s.heroes[0],'moonpiercer');s.combat.enemies[0].blind=9}assert(hits(tick(c),'sword')>hits(tick(b),'sword')*1.15);
 const inst=fight(setup('eclipse'),1,20);mute(inst);only(inst.heroes[0],null);inst.heroes[0].instincts={moon:4};inst.round=4;tick(inst);assert.equal(inst.combat.enemies[0].blind,3);assert.equal(data(inst).focus,15);
}
{
 const s=fight(setup('silverwarden'),1,20);only(s.heroes[0],'lunar_brand');for(const h of s.heroes.slice(1))only(h,null);data(s).focus=50;const o=tick(s);
 assert.equal(data(s).quarry,'t0');assert.equal(data(s).sharedUntil,4);assert.equal(data(s).capReady,11);assert.equal(data(s).focus,5);assert(o.events.some(e=>e.skill==='Convergence'));assert(s.combat.moonstalkerMetrics.sword.quarryAllyHits>0);
 const r=fight(setup('silverwarden'),1,0);mute(r);only(r.heroes[0],'lunar_brand');tick(r);assert.equal(r.combat.enemies[0].mark,9);
 const q=E.initial();select(q,0,'silverwarden');select(q,1,'silverwarden');fight(q,1,20);for(const h of q.heroes)only(h,null);for(let i=0;i<2;i++){data(q,i).quarry='t0';data(q,i).sharedUntil=9}const single=clone(q);data(single,1).quarry=null;const none=clone(single);data(none).quarry=null;
 const two=tick(q),one=tick(single),zero=tick(none);assert.equal(hits(two,'ranger'),hits(one,'ranger'));assert(hits(one,'ranger')>hits(zero,'ranger'));
 // Strongest normal/empowered provider, no multiplicative duplicate effect. Dead quarry clears on next turn.
 q.combat.enemies[0].mark=0;tick(q);assert.equal(data(q).quarry,null);assert.equal(data(q).sharedUntil,0);
}
{
 const s=fight(setup('silverwarden'),4,20);data(s).focus=75;only(s.heroes[0],'lunar_brand');tick(s);const copy=clone(s);assert(E.valid(copy));E.migrate(copy);
 for(let i=0;i<15;i++){roundTick(s,rng(i+1));roundTick(copy,rng(i+1))}assert.deepEqual(clone(copy),clone(s));
 const corrupted=clone(s);data(corrupted).focus=101;assert(!E.valid(corrupted));
}
console.log('MON-001: three trees, seven-rank/13-SP gate and reset, active/archived migration, bounded Focus, capstone triggers/lock, movement/disabled fallback, marked/Blind coefficients, instinct, duplicate quarry, save/reload determinism passed.');
{
 const {storage:storage}=H.memoryStorage();
 for(const [i,branch] of Object.keys(E.MOONSTALKER).entries()){
  const s=fight(setup(branch),4,20);data(s).focus=55;roundTick(s,rng(5));s.savedAt=12345;const opened=await H.seedLegacy(storage,i+1,s),session=opened.session;const a=opened.state,b=E.migrate(clone(s));assert.deepEqual(a,S.read(storage,i+1));
  const ra=rng(812+i),rb=rng(812+i),oldRandom=Math.random;Math.random=ra;const out=S.simulate(session,a,28800,12345,ra);Math.random=rb;const before=b.totalKills;for(let t=0;t<28800;t++)E.tick(b,rb);Math.random=oldRandom;
  assert.equal(out.seconds,28800);assert.equal(out.kills,b.totalKills-before);assert.deepEqual(H.native(a),H.native(b));assert(E.valid(a));assert(S.write(session,a,28812345).ok);assert.deepEqual(clone(S.read(storage,i+1)),clone(a));await H.close(session);
 }
 assert.equal(S.slots(storage).filter(x=>x.status==="saved").length,3);console.log('Independent save slots and three 8-hour deterministic offline/online parity runs passed.');
}

})().catch(e=>{console.error(e);process.exitCode=1});
