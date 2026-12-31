'use strict';
const A=require('node:assert/strict'),E=require('./dist/engine'),fs=require('fs');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const trees={sword:E.VANGUARD,mage:E.ARCANIST,ranger:E.WAYFARER,healer:E.LUMINARY};
function run(seed,branchIndex,hours,reserveCapstone=false){
 const r=rng(seed);Math.random=r;const s=E.initial(),m={},ranks={},modes={},samples=[],specs={},spending={};let lastRank=1,lastSpend=0,maxGap=0,capstones=0;
 const mark=(k,t)=>{m[k]??=t};
 function policy(t){
  let bought=0;
  for(const h of s.heroes){
   const tree=trees[E.jobOf(h).id],branch=Object.keys(tree)[branchIndex];
   const art=tree[branch].art;
   if((!reserveCapstone||!E.abilityUnlocked(h,art))&&E.canBuyAbility(h,art)&&E.buyAbility(s,h.id,art))bought++;
   const nodes=E.specializationNodes(h,branch);
   for(let i=0;i<nodes.length;i++)if(E.investSpecialization(s,h.id,branch,i)){bought++;mark('specialization',t);if(i===1)mark('secondNode',t);if(i===nodes.length-1){capstones++;mark('capstone',t)}}
   for(const id of ['power','guard','vitality','focus'])if(E.trainingRank(h,id)<(id==='focus'?3:Math.min(26,Math.ceil(h.level/2)))&&E.train(s,h.id,id)){bought++;mark('training',t)}
   for(const k of [0,1,2])if(h.points>(reserveCapstone?10:3)&&E.canBuyPassive(h,k)&&E.buySkill(s,h.id,k))bought++;
   for(const a of E.activeAbilities(h))if(h.points>(reserveCapstone?10:3)&&E.canBuyAbility(h,a.id)&&E.buyAbility(s,h.id,a.id))bought++;
  }
  for(const id of ['might','life','wealth'])if(s.bless[id]<10&&E.buyBless(s,id))bought++;
  E.setAutoSellRarity(s,'rare',true);
  if(s.stall&&s.expeditionMode==='recovery'&&s.phase==='rest')E.resumeProgression(s);
  if(bought){maxGap=Math.max(maxGap,t-lastSpend);lastSpend=t;spending.events=(spending.events||0)+1;spending.actions=(spending.actions||0)+bought}
 }
 for(let t=0;t<hours*3600;t++){
  if(t%30===0)policy(t);
  modes[s.expeditionMode]=(modes[s.expeditionMode]||0)+1;
  const o=E.tick(s,r);if(o.defeated)mark('victory',t+1);
  if(s.totalClears)mark('dungeon',t+1);
  if(Object.keys(s.liberated).length)mark('biome',t+1);
  if(E.worldCompleted(s,0))mark('world1',t+1);
  if(s.stall)mark('stall',t+1);
  const rank=E.jobRank(s.heroes[0]);if(rank!==lastRank){ranks[rank]=t+1;lastRank=rank}
  if(t%3600===3599){A(E.valid(s));samples.push({t:t+1,rank,zone:s.unlocked,level:s.heroes[0].level,gold:s.totalGold,clears:s.totalClears})}
  if(rank===99&&m.world1)break;
 }
 for(const h of s.heroes)specs[h.id]=h.specializations;
 A(E.valid(s));return {seed,branchIndex,hours,reserveCapstone,elapsed:s.seconds,milestones:m,ranks,modes,samples,specs,capstones,spending,maxGap:Math.max(maxGap,s.seconds-lastSpend),end:{rank:E.jobRank(s.heroes[0]),level:s.heroes[0].level,unlocked:s.unlocked,kills:s.totalKills,clears:s.totalClears,gold:s.totalGold,retreats:s.retreats,chronicle:E.chronicleSummary(s)}};
}
const seed=Number(process.argv[2]),branch=Number(process.argv[3]),hours=Number(process.argv[4]);const result=run(seed,branch,hours,process.env.RESERVE_CAPSTONE==='1');fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2));console.log(JSON.stringify({seed,branch,hours,elapsed:result.elapsed,milestones:result.milestones,rank32:result.ranks[32],rank99:result.ranks[99],capstones:result.capstones,end:result.end},null,2));
