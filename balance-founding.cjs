'use strict';
const E=require('./dist/engine'),B=require(process.argv[2]),assert=require('node:assert/strict');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const kits=[E.VANGUARD,E.ARCANIST,E.WAYFARER,E.LUMINARY];
const teams=Array.from({length:9},(_,i)=>{let a=Math.floor(i/3),b=i%3;return [a,b,(a+b)%3,(a+2*b)%3].map((k,j)=>Object.keys(kits[j])[k])});
function run(engine,branch,seed){
 const random=rng(seed);Math.random=random;
 const s=engine.initial(),v=s.heroes[3],other=['guard_break','starfire','twin_shot','dawnlight'];
 let farmStart=null;
 for(let t=0;t<5400;t++){
  if(process.env.REGENERATE_TRIAL==='1'&&t>=3500&&branch[0]==='retaliator'&&branch[1]==='spellweaver'&&seed===827&&s.phase!=='fight'&&!run.sample){
   const trial=JSON.parse(JSON.stringify(s));run.sample=true;
   for(const h of trial.heroes){assert(E.resetSpecialization(trial,h.id));h.jobWins=E.rankCost(99);h.points=27;h.skills=[9,6,4];h.instincts={[E.jobOf(h).id]:4};for(const a of E.activeAbilities(h))h.abilityRanks[a.id]=2;h.hp=E.stats(trial,h).maxHP;h.mp=E.maxMP(h)}
   assert(E.valid(trial));require('fs').writeFileSync('dist/trial.js','window.foundingTrial='+JSON.stringify(trial)+';\n');
  }
  if(t%10===0){
   for(const [i,h] of s.heroes.entries()){
    const art=branch==='legacy'?other[i]:kits[i][branch[i]].art;
    if(!engine.abilityUnlocked(h,art))engine.buyAbility(s,h.id,art);
    if(branch!=='legacy'){
     if(s.phase!=='fight'&&!h.specializations?.[engine.jobOf(h).id]?.branch)engine.investSpecialization(s,h.id,branch[i],0);
     if(h.specializations?.[engine.jobOf(h).id]?.branch)for(let k=1;k<7;k++)for(let j=0;j<3;j++)if(!engine.investSpecialization(s,h.id,branch[i],k))break;
    }else if(branch==='legacy'&&engine.jobRank(h)>=2)for(let k=0;k<3;k++)for(let j=0;j<3;j++)if(!engine.investPath(s,h.id,art,k))break;
    for(const a of engine.activeAbilities(h))if(engine.canBuyAbility(h,a.id))engine.buyAbility(s,h.id,a.id);
    if(engine.jobRank(h)<2&&branch!=='legacy'){/* reserve for branch root */}else if(h.points>1){engine.raiseInstinct(s,h.id);engine.buySkill(s,h.id,Math.floor(t/10)%3)}
    for(const id of ['power','guard','vitality'])if(engine.trainingRank(h,id)<3&&s.gold>=engine.trainCost(h,id))engine.train(s,h.id,id);
   }
   engine.buyBless(s,'might');engine.buyBless(s,'life');
   if(t>=3600&&farmStart===null&&engine.biomeCompleted(s,0)&&engine.selectBiome(s,0))farmStart={t,kills:s.totalKills,loot:s.lootCount,gold:s.totalGold};
   if(farmStart===null&&s.stall&&s.expeditionMode==='recovery'&&s.phase==='rest')engine.resumeProgression(s);
  }
  engine.tick(s,random);
 }
 assert(engine.valid(s));if(branch!=='legacy')assert.deepEqual(s.heroes.map(h=>h.specializations?.[engine.jobOf(h).id]?.branch),branch);return {seed,branch,seconds:s.seconds,rank:engine.jobRank(v),level:v.level,selected:branch==='legacy'?null:s.heroes.map(h=>h.specializations?.[engine.jobOf(h).id]?.branch),clears:s.totalClears,unlocked:s.unlocked,retreats:s.retreats,kills:s.totalKills,loot:s.lootCount,gold:s.totalGold,farmStart:farmStart?.t??null,farmKillsPerHour:farmStart?Math.round((s.totalKills-farmStart.kills)*3600/(5400-farmStart.t)):null,farmLootPerHour:farmStart?Math.round((s.lootCount-farmStart.loot)*3600/(5400-farmStart.t)):null};
}
const rows=[];for(const branch of ['legacy',...teams])for(const seed of [19239,827,1663])rows.push(run(branch==='legacy'?B:E,branch,seed));
console.log(JSON.stringify({notes:'3 seeds per build. Native new game, 5400 seconds per trial. Automated investment every 10 sec, branch signature first, training cap 3, Might/Life blessings, recovery resume, select biome 0 farm after minute 60 if liberated. Dynamic earned SP only; different choices appropriate per build, not equal point spend at every moment; RNG seeded but diverges with decisions. Farm rate includes transition time. Not max-rank campaign proof.',rows},null,2));
