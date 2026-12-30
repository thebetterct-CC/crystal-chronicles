'use strict';
// Diagnostic equal-branch-SP fixed-round probes, not campaign estimates.
const fs=require('node:fs'),assert=require('node:assert/strict'),E=require('./dist/engine'),B=require(process.argv[2]||'/tmp/mon-base/dist/engine.js');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const specs=['legacy','pathless','moonfang','eclipse','silverwarden','deadeye','pathfinder'];
const scenarios=[
 {id:'boss',n:1,attack:100,def:25,level:30,role:null},
 {id:'armor',n:1,attack:145,def:90,level:30,role:null},
 {id:'pack4',n:4,attack:55,def:25,level:30,role:null},
 {id:'support6',n:6,attack:42,def:25,level:30,role:'Shaman'},
 {id:'silver-quiver',n:4,attack:75,def:25,level:30,gear:1,role:null},
 {id:'dusk-masque',n:4,attack:75,def:25,level:30,gear:5,role:null},
 {id:'late-pressure',n:6,attack:420,def:210,level:100,role:'Hexer'}
];
function run(build,q,seed){
 const X=build==='legacy'?B:E,rand=rng(seed);Math.random=rand;const s=X.initial(),h=s.heroes[2],peer=['deadeye','pathfinder'].includes(build),job=peer?'ranger':'moon';
 if(job==='moon'){s.jobCrystals.moon=1;assert(X.changeJob(s,h.id,job))}
 for(const a of s.heroes){a.level=q.level;a.jobWins=X.rankCost(99);a.points=13;a.skills=[6,6,6];a.instincts={[X.jobOf(a).id]:4};for(const art of X.activeAbilities(a))a.abilityRanks[art.id]=2;a.hp=X.stats(s,a).maxHP;a.mp=X.maxMP(a)}
 if(build==='legacy'){h.artPaths={moonpiercer:[3,3,1]};h.points-=13}
 else if(build==='pathless'){}else if(peer){for(let i=0;i<X.VG_MAX.length;i++){for(let k=0;k<X.VG_MAX[i]&&h.points>=X.VG_COST[i];k++)assert(X.investSpecialization(s,h.id,build,i));if(h.points<X.VG_COST[i])break}}else for(let i=0;i<3;i++)for(let k=0;k<X.MO_MAX[i];k++)assert(X.investSpecialization(s,h.id,build,i));
 if(q.gear!=null)for(const {id} of X.EQUIPMENT_SLOTS.slice(0,4))h.gear[id]={slot:id,setId:q.gear,atk:0,def:0,hp:0,affixes:[]};
 s.phase='fight';s.round=0;s.combat.guardian=-1;const e=s.combat.enemies[0];
 s.combat.enemies=Array.from({length:q.n},(_,i)=>({...e,id:'b'+i,hp:1e8,maxHP:1e8,boss:q.n===1||i===0,elite:false,atk:q.attack,def:q.def,x:39+i*4,y:29+i*3,px:39+i*4,py:29+i*3,range:9,cd:0,attackCount:0,taunt:0,mark:0,blind:0,chill:0,weight:1/q.n,role:i===1?q.role:null,rewarded:false}));
 s.combat.party.forEach((u,i)=>Object.assign(u,{x:27-i*3,y:30+i*3,px:27-i*3,py:30+i*3,guard:0,ward:0,stun:0}));
 let damage=0,ally=0,marked=0,blinded=0,mpZero=0,ticks=0,focusFull=0;
 for(let t=0;t<60&&s.phase==='fight';t++){const o=X.tick(s,rand);ticks++;for(const k of o.events||[]){if(k.type==='attack'){if(k.from===h.id)damage+=k.amount;else if(s.heroes.some(y=>y.id===k.from))ally+=k.amount}}marked+=s.combat.enemies.filter(e=>e.mark>0).length;blinded+=s.combat.enemies.filter(e=>e.blind>0).length;if(h.mp<X.MP_COST[X.activeAbilities(h)[0].id])mpZero++;if(s.combat.party[2]?.moonstalker?.focus>=100)focusFull++}
 const m=s.combat.moonstalkerMetrics?.[h.id]||s.lastBattle?.moonstalkerMetrics?.[h.id]||{};
 return {scenario:q.id,build,seed,spentSP:13-h.points,ticks,damage,ally,party:damage+ally,taken:s.combat.metrics.taken,stuns:s.combat.metrics.stuns,markUptime:marked/(q.n*ticks),blindUptime:blinded/(q.n*ticks),lowMPRounds:mpZero,focusFull,capstones:m.capstones||0,focusGained:m.focusGained||0,focusClipped:m.focusClipped||0,quarryHits:m.quarryAllyHits||0};
}
const data=[];for(const q of scenarios)for(const b of specs)for(const seed of [41,82,123,164])data.push(run(b,q,seed));
fs.writeFileSync('docs/MOONSTALKER-BALANCE-v0.46-dev.json',JSON.stringify({note:'Synthetic 60-round high-HP scenarios; not observed native farming. Legacy fully invests Moonpiercer path, selected moon branches 13 SP, pathless zero; Wayfarer peer spends as many as feasible under 13 SP.',data},null,2)+'\n');
console.log('scenario | build | SP | own | ally | total | dmg taken | stuns | mark% | blind% | low MP turns | caps');
const average=(xs,k)=>xs.reduce((n,x)=>n+x[k],0)/xs.length;
for(const q of scenarios)for(const b of specs){const a=data.filter(x=>x.scenario===q.id&&x.build===b);console.log([q.id,b,...['spentSP','damage','ally','party','taken','stuns','markUptime','blindUptime','lowMPRounds','capstones'].map(k=>Math.round(average(a,k)*(k.endsWith('Uptime')?100:10))/ (k.endsWith('Uptime')?1:10))].join(' | '))}
console.log(data.length+' diagnostic trials');
