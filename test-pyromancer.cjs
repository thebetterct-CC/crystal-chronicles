'use strict';
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine');
const clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const arts=['inferno','cinder_seal','phoenix_lance'];
function setup(branch,rank=99){
 const s=E.initial(),h=s.heroes[0];h.jobWins=0;s.jobCrystals.ash=1;assert(E.changeJob(s,h.id,'ash'));h.jobWins=E.rankCost(rank);h.points=75;h.level=30;h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const id of arts)h.abilityRanks[id]=2;
 if(branch)for(let i=0;i<3;i++)if(rank>=E.PYR_GATES[i])for(let n=0;n<E.PYR_MAX[i];n++)assert(E.investSpecialization(s,h.id,branch,i));return s;
}
function fight(s,n=1,{boss=false,atk=1,def=5,hp=1e7}={}){
 s.phase='fight';s.round=0;s.combat.guardian=-1;
 const seed=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...seed,id:'e'+i,boss:boss&&i===0,elite:false,hp,maxHP:hp,atk,def,x:37+i*2,y:34+i*2,px:37+i*2,py:34+i*2,range:9,cd:0,attackCount:0,taunt:0,tauntedBy:null,weight:1/n,role:null,rewarded:false}));
 for(const [i,h] of s.heroes.entries()){const u=s.combat.party[i];Object.assign(u,{x:29-i*2,y:34+i*2,px:29-i*2,py:34+i*2,guard:0,ward:0,stun:i?999:0});h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);for(const a of E.activeAbilities(h))u.cooldowns[a.id]=0}
 s.enemy.hp=s.enemy.maxHP=hp*n;s.enemy.boss=boss;s.enemy.atk=atk;return s;
}
const only=(h,id)=>{for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id};
const tick=s=>roundTick(s,()=>.5);
if(require.main===module){
for(const b of Object.keys(E.PYROMANCER)){
 const s=setup(b),h=s.heroes[0];assert.equal(h.points,62);assert(E.valid(s));assert.deepEqual(h.specializations.ash.ranks,[3,3,1]);assert(!E.investSpecialization(s,h.id,Object.keys(E.PYROMANCER).find(x=>x!==b),0));assert(E.resetSpecialization(s,h.id));assert.equal(h.points,75);
 const q=setup(b),a=q.heroes[0];fight(q);assert(E.resetSpecialization(q,a.id));assert(a.pyromancerReset);assert(!E.resetSpecialization(q,a.id));q.phase='travel';E.migrate(q);assert.equal(a.points,75);assert(!E.pyrBranch(a));
 const w=setup(b),z=w.heroes[0];w.jobCrystals.sword=1;assert(E.changeJob(w,z.id,'sword'));assert(E.changeJob(w,z.id,'ash'));assert.equal(E.pyrBranch(z),b);assert.equal(z.points,62);assert(E.valid(w));
}
{
 const s=setup(),h=s.heroes[0];delete s.pyromancerVersion;h.artPaths=Object.fromEntries(arts.map(a=>[a,[3,3,1]]));E.migrate(s);assert.equal(h.points,114);assert.deepEqual(h.artPaths,{});E.migrate(s);assert.equal(h.points,114);
 const a=setup(),z=a.heroes[0];a.jobCrystals.sword=1;assert(E.changeJob(a,z.id,'sword'));delete a.pyromancerVersion;z.artPaths={inferno:[3,3,1]};E.migrate(a);assert.equal(z.jobBook.ash.points,88);
 const bad=setup(),q=bad.heroes[0];delete bad.pyromancerVersion;q.artPaths={inferno:[1,3,1]};E.migrate(bad);assert(q.pyromancerMigrationWarning);assert.equal(q.points,75);assert.deepEqual(q.artPaths.inferno,[1,3,1]);
}
{
 const s=fight(setup('phoenix')),h=s.heroes[0],a=s.combat.party[0];only(h,'inferno');const mp=h.mp;assert.equal(E.resourceValue(s,h),0);tick(s);assert.equal(E.resourceValue(s,h),13);assert.equal(h.mp,mp);only(h,'cinder_seal');tick(s);assert.equal(E.resourceValue(s,h),23);only(h,'none');tick(s);assert.equal(E.resourceValue(s,h),30);
 a.pyromancer.heat=80;only(h,'phoenix_lance');h.hp=Math.floor(h.hp*.6);const o=tick(s);assert(o.events.some(e=>e.skill==='Phoenix Ascension'));assert.equal(E.resourceValue(s,h),0);assert.equal(a.pyromancer.capReady,s.round+16);assert.equal(h.mp,mp);
}
{
 const s=fight(setup('wildfire'),4),h=s.heroes[0],e=s.combat.enemies[0];only(h,'inferno');tick(s);assert.equal(e.pyrBurn.intensity,4);only(h,'none');tick(s);tick(s);assert.equal(e.pyrBurn.intensity,5);e.pyrBurn.intensity=5;e.hp=1;const o=tick(s);assert(o.events.filter(e=>e.skill==='Conflagration').length<=3);assert(o.events.some(e=>e.skill==='Conflagration'));assert.equal(s.combat.pyromancerMetrics[h.id].capstones,1);
}
{
 const s=fight(setup('hellforger'),1,{boss:true}),h=s.heroes[0],a=s.combat.party[0],e=s.combat.enemies[0];only(h,'cinder_seal');tick(s);assert.equal(e.molten[h.id].stacks,1);e.molten[h.id].stacks=5;a.cooldowns.cinder_seal=0;tick(s);assert.equal(e.molten[h.id].furnaceUntil,s.round+3);assert.equal(a.pyromancer.capReady,s.round+12);
}
for(const b of Object.keys(E.PYROMANCER))for(const rank of [2,14,42,99])for(const n of [1,4]){
 const s=fight(setup(b,rank),n,{boss:n===1}),h=s.heroes[0],r=rng(rank+n);
 for(let i=0;i<32;i++){roundTick(s,r);assert(E.valid(s));assert(E.resourceValue(s,h)>=0);assert(E.resourceValue(s,h)<=E.resourceMax(h))}
 const saved=clone(s);E.migrate(saved);assert.deepEqual(roundTick(s,rng(15)),roundTick(saved,rng(15)));assert.deepEqual(s,saved);
}
console.log('PYR: exclusive ranks, exact active/archived refunds and malformed prerequisites, queued reset, Heat generation and Ascension, Burn intensity/death, Furnace Heart, 24 rank/encounter cases and replay passed.');
}
module.exports={setup,fight,rng};
