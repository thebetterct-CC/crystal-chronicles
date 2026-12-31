'use strict';
const {roundTick}=require('./test-round-helper.cjs');
const E=require('./dist/engine'),assert=require('node:assert/strict'),fs=require('fs');
const kits=[E.VANGUARD,E.ARCANIST,E.WAYFARER,E.LUMINARY];
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const builds=kits.reduce((a,k)=>a.flatMap(x=>Object.keys(k).map(b=>[...x,b])),[[]]);
const results=[];
for(const build of builds)for(const [n,atk] of [[1,145],[4,85]])for(const seed of [41,82,123]){
 const rand=rng(seed);Math.random=rand;const s=E.initial();
 s.heroes.forEach((h,i)=>{h.level=30;h.jobWins=E.rankCost(99);h.points=75;h.skills=[9,6,4];h.instincts={[E.jobOf(h).id]:4};for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=2;
 for(let j=0;j<7;j++)for(let k=0;k<E.VG_MAX[j];k++)assert(E.investSpecialization(s,h.id,build[i],j));
 h.hp=E.stats(s,h).maxHP;h.mp=E.maxMP(h);Object.assign(s.combat.party[i],{x:27-i*3,y:32+i*3});});
 s.phase='fight';s.round=0;s.combat.guardian=-1;const f=s.combat.enemies[0];
 s.combat.enemies=Array.from({length:n},(_,i)=>({...f,id:'foe'+i,hp:1e7,maxHP:1e7,boss:n===1,atk,def:20,cd:0,attackCount:0,x:35+i*3,y:32+i*3,range:12,role:null,rewarded:false,taunt:0,tauntedBy:null}));
 for(let t=0;t<60&&s.phase==='fight';t++){roundTick(s,rand);if(t===12){const copy=E.migrate(JSON.parse(JSON.stringify(s)));assert(E.valid(copy));Math.random=rng(seed+t);roundTick(copy,Math.random);Math.random=rng(seed+t);roundTick(s,Math.random);assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(copy)));Math.random=rand;t++}}
 assert(E.valid(s));results.push({build,n,seed,damage:Math.round(n*1e7-s.combat.enemies.reduce((a,e)=>a+e.hp,0)),taken:s.combat.metrics.taken,stuns:s.combat.metrics.stuns,round:s.round});
}
fs.writeFileSync('docs/FOUNDING-COMBAT.json',JSON.stringify(results,null,2)+'\n');console.log(results.length,'combat trials passed');
