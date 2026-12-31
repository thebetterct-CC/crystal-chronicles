'use strict';
const {roundTick}=require('./test-round-helper.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine'),{setup,fight,rng}=require('./test-pyromancer.cjs');
const clone=x=>JSON.parse(JSON.stringify(x));
function add(s,i,job,branch){const h=s.heroes[i];s.jobCrystals[job]=1;if(E.jobOf(h).id!==job){h.jobWins=0;assert(E.changeJob(s,h.id,job));}h.level=30;h.jobWins=E.MAX_JOB_WINS;h.points=75;for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=2;if(branch)for(let n=0;n<3;n++)for(let k=0;k<E.PYR_MAX[n];k++)assert(E.investSpecialization(s,h.id,branch,n));return h}
const only=(h,id)=>{for(const a of E.activeAbilities(h))h.abilityAuto[a.id]=a.id===id};
for(const b of Object.keys(E.PYROMANCER)){
 const s=setup(b);add(s,1,'ash',b);fight(s,4,{def:80});s.combat.party[1].stun=0;
 for(let t=0;t<60;t++){roundTick(s,rng(t+42));assert(E.valid(s));for(const h of s.heroes.slice(0,2))assert(E.resourceValue(s,h)>=0&&E.resourceValue(s,h)<=E.resourceMax(h));for(const e of s.combat.enemies){if(e.pyrBurn){assert.equal(e.pyrBurn.source,e.burnBy);assert(e.pyrBurn.intensity<=5)}assert(Object.values(e.molten||{}).every(q=>q.stacks<=5));}}
 const h=s.heroes[0];if(b==='hellforger')for(const x of s.heroes.slice(0,2))assert(s.combat.enemies.filter(e=>e.molten?.[x.id]).length<=1);if(b==='phoenix')assert.notEqual(s.combat.party[0].pyromancer,s.combat.party[1].pyromancer);
 const q=clone(s);E.migrate(q);assert.deepEqual(roundTick(s,rng(77)),roundTick(q,rng(77)));assert.deepEqual(s,q);
}
{
 const s=fight(setup('phoenix'));const h=s.heroes[0],a=s.combat.party[0];only(h,'inferno');h.trainingRanks={focus:30};const item=E.generateGear(s.nextId++,h.id,'weapon',30,'rare','mage',rng(13));h.gear.weapon={...item,mp:50,regen:4};h.mp=E.maxMP(h);const initial=h.mp;
 roundTick(s,()=>.5);assert.equal(a.pyromancer.heat,Math.floor(13*1.2));assert.equal(h.mp,initial);assert.equal(E.mpCost(h,'phoenix_lance'),60);assert.equal(E.abilityRoundCooldown(h,'inferno'),6);
 a.pyromancer.heat=100;only(h,'none');roundTick(s,()=>.5);assert.equal(a.pyromancer.heat,100);a.pyromancer.heat=0;s.round=4;roundTick(s,()=>.5);assert.equal(a.pyromancer.heat,Math.floor(7*1.2)+3);
}
{
 const s=setup('phoenix');add(s,1,'star');add(s,2,'star');add(s,3,'star');fight(s,6);for(const u of s.combat.party)u.stun=0;
 const h=s.heroes[0],a=s.combat.party[0];only(h,'none');for(const z of s.heroes.slice(1)){z.mp=24;only(z,'constellation');}
 for(let t=0;t<40;t++){roundTick(s,rng(t+91));assert(a.pyromancer.supportUsed<=10);assert(a.pyromancer.heat<=100);assert(E.valid(s))}assert(s.combat.pyromancerMetrics[h.id].supportHeat>0);
}
{
 const s=fight(setup('phoenix'),6),h=s.heroes[0],a=s.combat.party[0];only(h,'none');a.pyromancer={heat:70,capReady:0,seal:null,supportWindow:-1,supportUsed:0};
 for(const e of s.combat.enemies){e.role='Hexer';e.x=a.x+1;e.y=a.y;e.range=20;e.cd=0;}
 roundTick(s,()=>.5);assert.equal(s.combat.pyromancerMetrics[h.id].heatDrained,10);assert.equal(a.pyromancer.heat,67);assert(E.valid(s));
}
for(const b of Object.keys(E.PYROMANCER)){
 const a=setup(b),q=clone(a);const ra=rng(333),rb=rng(333),old=Math.random;try{Math.random=ra;for(let t=0;t<1800;t++)E.tick(a,ra);Math.random=rb;E.simulate(q,1800,rb)}finally{Math.random=old}assert.deepEqual(a,q);assert(E.valid(a));
}
console.log('PYR-007: 3 duplicate branch fixtures, deterministic replay, gear/training efficiency cap, support cap, six-Hexer depletion cap, 3 native-route 1800-second parity cases passed.');
