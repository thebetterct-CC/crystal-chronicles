'use strict';
(async()=>{
const H=require('./test-save-harness.cjs');
const assert=require('node:assert/strict'),E=require('./dist/engine'),Saves=require('./dist/saves'),Trial=require('./dist/biome-trial');
global.window={};require('./dist/trial');
const baseline=window.foundingTrial,original=JSON.stringify(baseline),clone=x=>JSON.parse(JSON.stringify(x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const keys=Trial.kits.map(k=>Object.keys(k));
function check(s){assert(E.valid(s));for(const h of s.heroes){const v=E.resourceValue(s,h);assert(Number.isFinite(v)&&v>=0&&v<=E.resourceMax(h));}}
let results=[];
for(let i=0;i<81;i++){
 const branches=keys.map((k,j)=>k[Math.floor(i/3**j)%3]);const s=Trial.create(baseline,branches);
 for(const [j,h] of s.heroes.entries()){assert.deepEqual(h.specializations[Trial.keys[j]].ranks,[3,3,1]);assert.equal(h.points,0);}
 const r=rng(4700+i);const start=s.totalKills;for(let k=0;k<120;k++){E.tick(s,r);check(s);}
 const copy=clone(s);E.migrate(copy);assert.deepEqual(E.tick(s,rng(6000+i)),E.tick(copy,rng(6000+i)));assert.deepEqual(s,copy);
 results.push({branches,kills:s.totalKills-start,stuns:s.lastBattle?.stuns??0});
}
assert.equal(JSON.stringify(baseline),original);
for(let j=0;j<4;j++){
 const s=Trial.create(baseline,Array(4).fill(keys[j][0]),Array(4).fill(Trial.keys[j]));const r=rng(900+j);
 for(let t=0;t<120;t++){E.tick(s,r);check(s)}
}
for(let i=0;i<3;i++){
 const s=Trial.create(baseline,keys.map((k,j)=>k[(i+j)%3])),a=clone(s),b=clone(s),r=rng(210+i),q=rng(210+i);
 const originalRandom=Math.random;try{Math.random=r;for(let k=0;k<1800;k++)E.tick(a,r);Math.random=q;E.simulate(b,1800,q)}finally{Math.random=originalRandom}assert.deepEqual(a,b);check(a);check(b);
}
const {storage:store}=H.memoryStorage();
for(let slot=1;slot<=3;slot++){const s=Trial.create(baseline,keys.map(k=>k[slot-1]));s.savedAt=12345;const x=await H.seedLegacy(store,slot,s);check(Saves.read(store,slot));await H.close(x.session)}
console.log('81 mixed specialization combinations, 4 duplicate parties, 3 native 1800s deterministic online/offline parity cases, 3 isolated save slots passed.');
console.log('Native 120s trial kills: min',Math.min(...results.map(x=>x.kills)),'max',Math.max(...results.map(x=>x.kills)),'(diagnostic only, not balance acceptance)');

})().catch(e=>{console.error(e);process.exitCode=1});
