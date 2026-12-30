'use strict';
const E=require('./dist/engine'),B=require(process.argv[2]||'/tmp/vg-foundation/dist/engine.js'),assert=require('node:assert/strict');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const signatures={foundation:'guard_break',bastion:'iron_aegis',commander:'guard_break',retaliator:'crescent_slash'};
function run(engine,branch,seed){
 const random=rng(seed);Math.random=random;
 const s=engine.initial(),v=s.heroes[0],other=['starfire','twin_shot','dawnlight'];
 let farmStart=null;
 for(let t=0;t<5400;t++){
  if(t%10===0){
   for(const [i,h] of s.heroes.entries()){
    const art=i?other[i-1]:signatures[branch];
    if(!engine.abilityUnlocked(h,art))engine.buyAbility(s,h.id,art);
    if(i===0&&branch!=='foundation'){
     if(s.phase!=='fight'&&!engine.vgBranch(h))engine.investSpecialization(s,h.id,branch,0);
     if(engine.vgBranch(h))for(let k=1;k<7;k++)for(let j=0;j<3;j++)if(!engine.investSpecialization(s,h.id,branch,k))break;
    }else if(i===0&&branch==='foundation'&&engine.jobRank(h)>=2)for(let k=0;k<3;k++)for(let j=0;j<3;j++)if(!engine.investPath(s,h.id,art,k))break;
    for(const a of engine.activeAbilities(h))if(engine.canBuyAbility(h,a.id))engine.buyAbility(s,h.id,a.id);
    if(i===0&&engine.jobRank(h)<2&&branch!=='foundation'){/* reserve for branch root */}else if(h.points>1){engine.raiseInstinct(s,h.id);engine.buySkill(s,h.id,t/10%3)}
    for(const id of ['power','guard','vitality'])if(engine.trainingRank(h,id)<3&&s.gold>=engine.trainCost(h,id))engine.train(s,h.id,id);
   }
   engine.buyBless(s,'might');engine.buyBless(s,'life');
   if(t>=3600&&farmStart===null&&engine.biomeCompleted(s,0)&&engine.selectBiome(s,0))farmStart={t,kills:s.totalKills,loot:s.lootCount,gold:s.totalGold};
   if(farmStart===null&&s.stall&&s.expeditionMode==='recovery'&&s.phase==='rest')engine.resumeProgression(s);
  }
  engine.tick(s,random);
 }
 assert(engine.valid(s));return {seed,branch,seconds:s.seconds,rank:engine.jobRank(v),level:v.level,selected:branch==='foundation'?null:engine.vgBranch(v),clears:s.totalClears,unlocked:s.unlocked,retreats:s.retreats,kills:s.totalKills,loot:s.lootCount,gold:s.totalGold,farmStart:farmStart?.t??null,farmKillsPerHour:farmStart?Math.round((s.totalKills-farmStart.kills)*3600/(5400-farmStart.t)):null,farmLootPerHour:farmStart?Math.round((s.lootCount-farmStart.loot)*3600/(5400-farmStart.t)):null};
}
const rows=[];for(const branch of Object.keys(signatures))for(const seed of [19239,827,1663])rows.push(run(branch==='foundation'?B:E,branch,seed));
console.log(JSON.stringify({notes:'3 seeds per build. Native new game, 5400 seconds per trial. Automated investment every 10 sec, branch signature first, training cap 3, Might/Life blessings, recovery resume, select biome 0 farm after minute 60 if liberated. Dynamic earned SP only; different choices appropriate per build, not equal point spend at every moment; RNG seeded but diverges with decisions. Farm rate includes transition time. Not max-rank campaign proof.',rows},null,2));
