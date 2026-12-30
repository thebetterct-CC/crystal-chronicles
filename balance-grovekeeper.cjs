'use strict';
// Synthetic fixed-duration support-role comparison, not a natural campaign.
const E=require('./dist/engine'),B=require(process.argv[2]),assert=require('node:assert/strict');
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const rows=[];
for(const [engine,branch] of [[B,'legacy'],[E,'shared'],...Object.keys(E.GROVEKEEPER).map(b=>[E,b]),...Object.keys(E.LUMINARY).map(b=>[E,b])])for(const level of [15,30,60])for(const [scenario,n,atk,range,boss] of [['boss',1,120,9,true],['pack',4,65,9,false],['ranged',4,65,30,false]])for(const seed of [19,37,53,71,89,103,127,151,173,197,211,233]){
 Math.random=rng(seed);const s=engine.initial(),h=s.heroes[3],lum=Object.hasOwn(E.LUMINARY,branch),job=lum?'healer':'grove';s.jobCrystals.grove=1;if(!lum)assert(engine.changeJob(s,h.id,job));
 for(const [i,x] of s.heroes.entries()){x.level=level;x.jobWins=engine.rankCost(98);x.points=75;x.skills=[6,6,6];for(const a of engine.activeAbilities(x))x.abilityRanks[a.id]=2;x.hp=engine.stats(s,x).maxHP;x.mp=engine.maxMP(x);Object.assign(s.combat.party[i],{x:28-i*2,y:30+i*2,cd:0})}
 if(!['legacy','shared'].includes(branch)){const max=lum?engine.VG_MAX:engine.GR_MAX;max.forEach((count,i)=>{for(let j=0;j<count;j++)assert(engine.investSpecialization(s,h.id,branch,i))})}
 if(branch==='legacy'){for(const a of engine.activeAbilities(h))h.artPaths??={},h.artPaths[a.id]=[3,3,1]}
 h.instincts={[job]:4};s.phase='fight';s.round=0;s.combat.guardian=-1;const base=s.combat.enemies[0];s.combat.enemies=Array.from({length:n},(_,i)=>({...base,id:'bench'+i,hp:1e7,maxHP:1e7,atk:Math.round(atk*level/30),def:level,x:36+i*2,y:30+i*3,range,cd:0,attackCount:0,boss:boss&&i===0,role:null,taunt:0,rewarded:false}));s.enemy.hp=s.enemy.maxHP=n*1e7*n;
 let ownHealing=0,ownDamage=0,caps=0;const random=rng(seed+1);
 for(let t=0;t<90&&s.phase==='fight';t++){const o=engine.tick(s,random);for(const x of o.events||[])if(x.from===h.id){if(x.type==='heal')ownHealing+=x.amount;if(x.type==='attack')ownDamage+=x.amount;if(x.type==='buff'&&['Ancient Forest','Springtide','Wild Reprisal'].includes(x.skill))caps++}}
 assert(engine.valid(s));const m=s.combat.grovekeeperMetrics?.[h.id]||{};rows.push({branch,level,scenario,seed,ownHealing,ownDamage,taken:s.combat.metrics.taken,stuns:s.combat.metrics.stuns,capstones:(m.ancientForest||0)+(m.springtide||0)+(m.wildReprisal||0),flourish:m.flourishGained||0});
}
console.log('Synthetic support-role bench:',rows.length,'90-round fights, 12 seeds × 3 levels × 3 encounters × 8 configurations');
for(const branch of new Set(rows.map(r=>r.branch)))for(const scenario of ['boss','pack','ranged']){const group=rows.filter(r=>r.branch===branch&&r.scenario===scenario),avg=k=>Math.round(group.reduce((n,r)=>n+r[k],0)/group.length*10)/10;console.log(branch,scenario,'heal',avg('ownHealing'),'dmg',avg('ownDamage'),'taken',avg('taken'),'stuns',avg('stuns'),'caps',avg('capstones'),'F',avg('flourish'))}
